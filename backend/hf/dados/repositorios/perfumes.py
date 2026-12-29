"""Leitura de perfumes e preços no banco."""

from typing import cast

from sqlalchemy import func, select
from sqlalchemy.orm import Session, sessionmaker

from hf.dados.modelos import PerfumeDB, PrecoDB
from hf.dados.repositorios.conexao import abrindo
from hf.dominio.catalogo import Genero, Perfume, Precos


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


def refs_de(sessao: Session) -> dict[str, str]:
    """Nome atual de cada perfume, para mostrar itens de pedidos e vendas."""
    consulta = select(PerfumeDB.codigo, PerfumeDB.ref)
    return {codigo: ref for codigo, ref in sessao.execute(consulta)}


class RepositorioPerfumesSQL:
    def __init__(self, sessoes: sessionmaker[Session]) -> None:
        self._sessoes = sessoes

    def listar(self) -> list[Perfume]:
        # Pelo tamanho antes, para HF100 vir depois de HF99.
        consulta = select(PerfumeDB).order_by(func.length(PerfumeDB.codigo), PerfumeDB.codigo)
        with abrindo(self._sessoes) as sessao:
            return [_para_dominio(linha) for linha in sessao.scalars(consulta)]

    def precos(self) -> Precos:
        with abrindo(self._sessoes) as sessao:
            return {preco.ml: preco.centavos for preco in sessao.scalars(select(PrecoDB))}
