"""Leitura de perfumes e preços no banco."""

from collections.abc import Iterator
from contextlib import contextmanager
from typing import cast

from sqlalchemy import func, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, sessionmaker

from hf.dados.modelos import PerfumeDB, PrecoDB
from hf.dominio.catalogo import Genero, Perfume, Precos
from hf.dominio.erros import BancoIndisponivel


def _para_dominio(linha: PerfumeDB) -> Perfume:
    return Perfume(
        codigo=linha.codigo,
        ref=linha.ref,
        notas=linha.notas,
        genero=cast(Genero, linha.genero),
        esgotado=frozenset(linha.esgotado),
        oculto=linha.oculto,
        foto=linha.foto,
    )


class RepositorioPerfumesSQL:
    def __init__(self, sessoes: sessionmaker[Session]) -> None:
        self._sessoes = sessoes

    def listar(self) -> list[Perfume]:
        # Pelo tamanho antes, para HF100 vir depois de HF99.
        consulta = select(PerfumeDB).order_by(func.length(PerfumeDB.codigo), PerfumeDB.codigo)
        with self._lendo() as sessao:
            return [_para_dominio(linha) for linha in sessao.scalars(consulta)]

    def precos(self) -> Precos:
        with self._lendo() as sessao:
            return {preco.ml: preco.centavos for preco in sessao.scalars(select(PrecoDB))}

    @contextmanager
    def _lendo(self) -> Iterator[Session]:
        try:
            with self._sessoes() as sessao:
                yield sessao
        except SQLAlchemyError as erro:
            raise BancoIndisponivel from erro
