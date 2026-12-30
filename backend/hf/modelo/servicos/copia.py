"""Cópia de segurança do banco SQLite e volta a partir dela."""

import asyncio
import logging
import os
import re
import shutil
import sqlite3
from collections.abc import AsyncIterator, Callable
from contextlib import asynccontextmanager, closing, suppress
from datetime import UTC, datetime, timedelta
from pathlib import Path

from hf.modelo.dominio.erros import ErroDeNegocio
from hf.modelo.dominio.periodo import Relogio
from hf.modelo.dominio.periodo import agora as agora_atual

PREFIXO = "hf"
PREFIXO_ANTES_DE_RESTAURAR = "antes-da-restauracao"
COPIAS_GUARDADAS = 30
VALIDADE = timedelta(hours=24)
INTERVALO_DE_CONFERENCIA = 60 * 60
FORMATO_DA_DATA = "%Y%m%d-%H%M%S"
NOME_DE_COPIA = re.compile(rf"{PREFIXO}-(\d{{8}}-\d{{6}})\.db")

registro = logging.getLogger(__name__)


def _abrir(banco: Path, modo: str) -> sqlite3.Connection:
    """Nunca cria o arquivo: copiar um banco que não existe tem de falhar."""
    return sqlite3.connect(f"{banco.resolve().as_uri()}?mode={modo}", uri=True)


def _gravar(banco: Path, arquivo: Path) -> None:
    """O arquivo só aparece com o nome final depois de completo, e sem WAL ao lado."""
    parcial = arquivo.with_name(f"{arquivo.name}.parcial")
    try:
        with closing(_abrir(banco, "rw")) as origem, closing(sqlite3.connect(parcial)) as destino:
            origem.backup(destino)
            destino.execute("PRAGMA journal_mode=DELETE")
        os.replace(parcial, arquivo)
    finally:
        parcial.unlink(missing_ok=True)


def copiar(banco: Path, destino: Path, agora: datetime, prefixo: str = PREFIXO) -> Path:
    destino.mkdir(parents=True, exist_ok=True)
    arquivo = destino / f"{prefixo}-{agora.astimezone(UTC):{FORMATO_DA_DATA}}.db"
    _gravar(banco, arquivo)
    return arquivo


def _copias(destino: Path) -> list[tuple[datetime, Path]]:
    """Da mais antiga para a mais nova, pela data que está no nome."""
    achadas = []
    for arquivo in destino.glob(f"{PREFIXO}-*.db"):
        if nome := NOME_DE_COPIA.fullmatch(arquivo.name):
            momento = datetime.strptime(nome[1], FORMATO_DA_DATA).replace(tzinfo=UTC)
            achadas.append((momento, arquivo))
    return sorted(achadas)


def limpar(destino: Path, manter: int = COPIAS_GUARDADAS) -> None:
    copias = _copias(destino)
    for _, arquivo in copias[: max(len(copias) - manter, 0)]:
        arquivo.unlink(missing_ok=True)


def copiar_se_preciso(banco: Path, destino: Path, agora: datetime) -> Path | None:
    if any(timedelta(0) <= agora - momento < VALIDADE for momento, _ in _copias(destino)):
        return None
    arquivo = copiar(banco, destino, agora)
    limpar(destino)
    return arquivo


def _integra(arquivo: Path) -> bool:
    """Um arquivo vazio passa na conferência do SQLite, então também exige as migrações."""
    try:
        with closing(_abrir(arquivo, "ro")) as conexao:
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
        with closing(_abrir(banco, "rw")) as conexao:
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


def _tentar_copiar(banco: Path, destino: Path, relogio: Relogio) -> None:
    try:
        copiar_se_preciso(banco, destino, relogio())
    except Exception:  # a cópia nunca pode derrubar o site
        registro.exception("Não foi possível copiar o banco.")


async def _repetir(tentar: Callable[[], None], intervalo: float) -> None:
    while True:
        await asyncio.sleep(intervalo)
        await asyncio.to_thread(tentar)


@asynccontextmanager
async def copias_diarias(
    banco: Path | None,
    destino: Path,
    relogio: Relogio = agora_atual,
    intervalo: float = INTERVALO_DE_CONFERENCIA,
) -> AsyncIterator[None]:
    """Enquanto o site está no ar, garante uma cópia a cada 24 horas."""
    if banco is None:
        registro.warning("O banco não é SQLite: as cópias automáticas estão desligadas.")
        yield
        return

    def tentar() -> None:
        _tentar_copiar(banco, destino, relogio)

    await asyncio.to_thread(tentar)
    tarefa = asyncio.create_task(_repetir(tentar, intervalo))
    try:
        yield
    finally:
        tarefa.cancel()
        with suppress(asyncio.CancelledError):
            await tarefa
