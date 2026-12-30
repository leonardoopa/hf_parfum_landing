"""Sessão do banco para os repositórios, já com o erro traduzido."""

from collections.abc import Iterator
from contextlib import contextmanager

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, sessionmaker

from hf.modelo.dominio.erros import BancoIndisponivel


@contextmanager
def abrindo(sessoes: sessionmaker[Session]) -> Iterator[Session]:
    try:
        with sessoes() as sessao:
            yield sessao
    except SQLAlchemyError as erro:
        raise BancoIndisponivel from erro
