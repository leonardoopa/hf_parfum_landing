"""Somas do resumo, feitas pelo banco sobre as vendas que valem."""

from typing import cast

from sqlalchemy import ColumnElement, and_, func, select
from sqlalchemy.orm import Session, sessionmaker

from hf.modelo.dados.repositorios.conexao import abrindo
from hf.modelo.dados.tabelas import ItemVendaDB, PedidoDB, PerfumeDB, VendaDB
from hf.modelo.dominio.pedidos import Tipo
from hf.modelo.dominio.periodo import Periodo
from hf.modelo.dominio.resumo import MaisVendido, Resumo, TotalPorCanal, TotalPorTipo
from hf.modelo.dominio.vendas import Canal


def _valem(periodo: Periodo) -> ColumnElement[bool]:
    return and_(VendaDB.excluida_em.is_(None), VendaDB.data.between(periodo.de, periodo.ate))


def _fixar_instante(sessao: Session) -> None:
    """Todas as somas leem o banco como ele estava na primeira delas."""
    if sessao.get_bind().dialect.name == "sqlite":
        # O driver só abre transação antes de escrever; sem isto, cada soma leria um momento.
        sessao.connection().exec_driver_sql("BEGIN")
    else:
        sessao.connection(execution_options={"isolation_level": "REPEATABLE READ"})


def _aguardando(sessao: Session) -> int:
    consulta = select(func.count()).select_from(PedidoDB).where(PedidoDB.estado == "aguardando")
    return sessao.execute(consulta).scalar_one()


def _mais_vendidos(sessao: Session, periodo: Periodo, limite: int) -> tuple[MaisVendido, ...]:
    unidades = func.sum(ItemVendaDB.qtd)
    consulta = (
        select(PerfumeDB.codigo, PerfumeDB.ref, unidades)
        .join_from(ItemVendaDB, VendaDB, ItemVendaDB.venda_id == VendaDB.id)
        .join(PerfumeDB, ItemVendaDB.perfume_codigo == PerfumeDB.codigo)
        .where(_valem(periodo))
        .group_by(PerfumeDB.codigo, PerfumeDB.ref)
        .order_by(unidades.desc(), PerfumeDB.codigo)
        .limit(limite)
    )
    return tuple(MaisVendido(*linha) for linha in sessao.execute(consulta))


def _por_canal(sessao: Session, periodo: Periodo) -> tuple[TotalPorCanal, ...]:
    total = func.sum(VendaDB.valor)
    consulta = (
        select(VendaDB.canal, func.count(), total)
        .where(_valem(periodo))
        .group_by(VendaDB.canal)
        .order_by(total.desc(), VendaDB.canal)
    )
    return tuple(
        TotalPorCanal(cast(Canal, canal), vendas, soma)
        for canal, vendas, soma in sessao.execute(consulta)
    )


def _por_tipo(sessao: Session, periodo: Periodo) -> tuple[TotalPorTipo, ...]:
    # Soma os itens por venda antes de juntar, para o valor da venda não se repetir.
    por_venda = (
        select(ItemVendaDB.venda_id, func.sum(ItemVendaDB.qtd).label("unidades"))
        .group_by(ItemVendaDB.venda_id)
        .subquery()
    )
    total = func.sum(VendaDB.valor)
    consulta = (
        select(VendaDB.tipo, func.count(), func.sum(por_venda.c.unidades), total)
        .join(por_venda, por_venda.c.venda_id == VendaDB.id)
        .where(_valem(periodo))
        .group_by(VendaDB.tipo)
        .order_by(total.desc(), VendaDB.tipo)
    )
    return tuple(
        TotalPorTipo(cast(Tipo, tipo), vendas, unidades, soma)
        for tipo, vendas, unidades, soma in sessao.execute(consulta)
    )


class RepositorioResumoSQL:
    def __init__(self, sessoes: sessionmaker[Session]) -> None:
        self._sessoes = sessoes

    def resumir(self, periodo: Periodo, limite_de_mais_vendidos: int) -> Resumo:
        totais = select(func.count(), func.coalesce(func.sum(VendaDB.valor), 0)).where(
            _valem(periodo)
        )
        unidades = (
            select(func.coalesce(func.sum(ItemVendaDB.qtd), 0))
            .join_from(ItemVendaDB, VendaDB, ItemVendaDB.venda_id == VendaDB.id)
            .where(_valem(periodo))
        )
        with abrindo(self._sessoes) as sessao:
            _fixar_instante(sessao)
            vendas, total = sessao.execute(totais).one()
            return Resumo(
                total=total,
                vendas=vendas,
                unidades=sessao.execute(unidades).scalar_one(),
                aguardando=_aguardando(sessao),
                mais_vendidos=_mais_vendidos(sessao, periodo, limite_de_mais_vendidos),
                por_canal=_por_canal(sessao, periodo),
                por_tipo=_por_tipo(sessao, periodo),
            )
