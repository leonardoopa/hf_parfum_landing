"""Cópia de segurança do banco SQLite."""

import os
import re
import sqlite3
from contextlib import closing
from datetime import UTC, datetime, timedelta
from pathlib import Path

PREFIXO = "hf"
COPIAS_GUARDADAS = 30
VALIDADE = timedelta(hours=24)
FORMATO_DA_DATA = "%Y%m%d-%H%M%S"
NOME_DE_COPIA = re.compile(rf"{PREFIXO}-(\d{{8}}-\d{{6}})\.db")


def abrir(banco: Path, modo: str) -> sqlite3.Connection:
    """Nunca cria o arquivo: copiar um banco que não existe tem de falhar."""
    return sqlite3.connect(f"{banco.resolve().as_uri()}?mode={modo}", uri=True)


def _gravar(banco: Path, arquivo: Path) -> None:
    """O arquivo só aparece com o nome final depois de completo, e sem WAL ao lado."""
    parcial = arquivo.with_name(f"{arquivo.name}.parcial")
    try:
        with closing(abrir(banco, "rw")) as origem, closing(sqlite3.connect(parcial)) as destino:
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
