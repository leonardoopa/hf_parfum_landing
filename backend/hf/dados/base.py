"""Conexão com o banco e migrações."""

from collections.abc import Iterator
from contextlib import contextmanager
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from alembic import command
from alembic.config import Config
from sqlalchemy import (
    Connection,
    DateTime,
    Engine,
    create_engine,
    event,
    make_url,
    text,
)
from sqlalchemy.engine import Dialect
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker
from sqlalchemy.types import TypeDecorator

PASTA_MIGRACOES = Path(__file__).parent / "migracoes"
AJUSTES_SQLITE = ("journal_mode=WAL", "foreign_keys=ON", "busy_timeout=5000")


class Base(DeclarativeBase):
    pass


class DataHoraUTC(TypeDecorator[datetime]):
    """O SQLite perde o fuso: grava em UTC e devolve com UTC."""

    impl = DateTime
    cache_ok = True

    def process_bind_param(self, value: datetime | None, dialect: Dialect) -> datetime | None:
        if value is None:
            return None
        if value.tzinfo is None:
            raise ValueError("Data e hora precisam de fuso.")
        return value.astimezone(UTC).replace(tzinfo=None)

    def process_result_value(self, value: datetime | None, dialect: Dialect) -> datetime | None:
        return None if value is None else value.replace(tzinfo=UTC)


def _ajustar_sqlite(conexao: Any, _registro: object) -> None:
    cursor = conexao.cursor()
    for ajuste in AJUSTES_SQLITE:
        cursor.execute(f"PRAGMA {ajuste}")
    cursor.close()


def _criar_pasta_do_banco(url: str) -> None:
    endereco = make_url(url)
    if endereco.get_backend_name() == "sqlite" and endereco.database:
        Path(endereco.database).parent.mkdir(parents=True, exist_ok=True)


def arquivo_sqlite(url: str) -> Path | None:
    """O arquivo do banco, ou `None` se o banco não é um SQLite em disco."""
    endereco = make_url(url)
    if endereco.get_backend_name() != "sqlite" or endereco.database in (None, "", ":memory:"):
        return None
    return Path(endereco.database)


def criar_motor(url: str) -> Engine:
    _criar_pasta_do_banco(url)
    motor = create_engine(url)
    if motor.dialect.name == "sqlite":
        event.listen(motor, "connect", _ajustar_sqlite)
    return motor


def criar_sessoes(url: str) -> sessionmaker[Session]:
    return sessionmaker(criar_motor(url), expire_on_commit=False)


@contextmanager
def conexao_de_migracao(url: str) -> Iterator[Connection]:
    """Uma transação só, sem chaves estrangeiras: reconstruir uma tabela não apaga as filhas.

    Só confirma se, no fim, nenhuma linha tiver ficado órfã.
    """
    motor = criar_motor(url)
    sqlite = motor.dialect.name == "sqlite"
    try:
        with motor.connect() as conexao:
            if sqlite:
                # O PRAGMA não vale dentro de transação, e o driver não abre uma antes de DDL.
                conexao.exec_driver_sql("PRAGMA foreign_keys=OFF")
                conexao.exec_driver_sql("BEGIN")
            yield conexao
            if sqlite and conexao.exec_driver_sql("PRAGMA foreign_key_check").first():
                raise RuntimeError("A migração violou chaves estrangeiras e foi desfeita.")
            conexao.commit()
    finally:
        motor.dispose()


def banco_responde(sessoes: sessionmaker[Session]) -> bool:
    try:
        with sessoes() as sessao:
            sessao.execute(text("SELECT 1"))
    except SQLAlchemyError:
        return False
    return True


def configuracao_alembic(url: str) -> Config:
    config = Config()
    config.set_main_option("script_location", str(PASTA_MIGRACOES))
    config.set_main_option("sqlalchemy.url", url.replace("%", "%%"))
    return config


def migrar(url: str) -> None:
    _criar_pasta_do_banco(url)
    command.upgrade(configuracao_alembic(url), "head")
