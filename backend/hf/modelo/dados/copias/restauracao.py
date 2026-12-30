"""Volta do banco a partir de uma cópia, com o servidor parado."""

import os
import shutil
import sqlite3
from contextlib import closing
from datetime import UTC, datetime
from pathlib import Path

from hf.modelo.dados.copias.copia import FORMATO_DA_DATA, abrir, copiar
from hf.modelo.dominio.erros import ErroDeNegocio
from hf.modelo.dominio.periodo import agora as agora_atual

PREFIXO_ANTES_DE_RESTAURAR = "antes-da-restauracao"


def _integra(arquivo: Path) -> bool:
    """Um arquivo vazio passa na conferência do SQLite, então também exige as migrações."""
    try:
        with closing(abrir(arquivo, "ro")) as conexao:
            resultado = conexao.execute("PRAGMA integrity_check").fetchall()
            conexao.execute("SELECT version_num FROM alembic_version")
    except sqlite3.DatabaseError:
        return False
    return resultado == [("ok",)]


def _exigir_banco_livre(banco: Path) -> None:
    """Sair do WAL pede o banco só para si: com o site no ar, o SQLite responde que está ocupado.

    Qualquer outro erro é de banco estragado, que precisa poder ser restaurado.
    """
    try:
        with closing(abrir(banco, "rw")) as conexao:
            conexao.execute("PRAGMA journal_mode=DELETE")
    except sqlite3.DatabaseError as erro:
        if erro.sqlite_errorcode & 0xFF == sqlite3.SQLITE_BUSY:
            raise ErroDeNegocio(
                "O banco está em uso. Pare o site antes de restaurar "
                "(docker compose stop) e tente de novo. Nada foi mudado."
            ) from erro


def _substituir(banco: Path, copia: Path) -> None:
    parcial = banco.with_name(f"{banco.name}.parcial")
    try:
        shutil.copyfile(copia, parcial)
        for sufixo in ("-wal", "-shm"):
            Path(f"{banco}{sufixo}").unlink(missing_ok=True)
        os.replace(parcial, banco)
    finally:
        parcial.unlink(missing_ok=True)


def _guardar_atual(banco: Path, agora: datetime) -> Path:
    try:
        return copiar(banco, banco.parent, agora, PREFIXO_ANTES_DE_RESTAURAR)
    except sqlite3.DatabaseError:
        # Banco estragado não passa pela cópia do SQLite: guarda o arquivo como está.
        momento = f"{agora.astimezone(UTC):{FORMATO_DA_DATA}}"
        guardado = banco.with_name(f"{PREFIXO_ANTES_DE_RESTAURAR}-{momento}.db")
        shutil.copyfile(banco, guardado)
        return guardado


def restaurar(copia: Path, banco: Path, agora: datetime | None = None) -> Path | None:
    """Com o servidor parado. Devolve onde o banco que estava em uso ficou guardado."""
    if copia.exists():
        copia.open("rb").close()  # falta de permissão é erro de arquivo, não cópia estragada
    if not _integra(copia):
        raise ErroDeNegocio("Este arquivo não é uma cópia íntegra do banco. Nada foi mudado.")
    if banco.exists():
        _exigir_banco_livre(banco)
    guardado = _guardar_atual(banco, agora or agora_atual()) if banco.exists() else None
    _substituir(banco, copia)
    return guardado
