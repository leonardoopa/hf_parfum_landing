"""Pedidos do site no banco."""

from collections.abc import Sequence
from typing import cast

from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload, sessionmaker

from hf.modelo.dados.repositorios.conexao import abrindo
from hf.modelo.dados.repositorios.perfumes import refs_de
from hf.modelo.dados.tabelas import ItemPedidoDB, PedidoDB, VendaDB
from hf.modelo.dominio.pedidos import Estado, ItemDoPedido, NovoPedido, PedidoRegistrado, Tipo
from hf.modelo.dominio.periodo import agora


def _para_linha(pedido: NovoPedido) -> PedidoDB:
    return PedidoDB(
        uid=pedido.uid,
        codigo=pedido.codigo,
        tipo=pedido.tipo,
        total=pedido.total,
        total_visto=pedido.total_visto,
        itens=[
            ItemPedidoDB(
                perfume_codigo=item.codigo,
                ml=item.ml,
                qtd=item.qtd,
                preco=pedido.precos[item.ml],
            )
            for item in pedido.itens
        ],
    )


class RepositorioPedidosSQL:
    def __init__(self, sessoes: sessionmaker[Session]) -> None:
        self._sessoes = sessoes

    def codigo_de(self, uid: str) -> str | None:
        with abrindo(self._sessoes) as sessao:
            return sessao.scalar(select(PedidoDB.codigo).where(PedidoDB.uid == uid))

    def gravar(self, pedido: NovoPedido) -> bool:
        """Falso quando o banco recusa: `uid` já gravado ou perfume que não existe mais."""
        with abrindo(self._sessoes) as sessao:
            sessao.add(_para_linha(pedido))
            try:
                sessao.commit()
            except IntegrityError:
                return False
        return True


def marcar(
    sessao: Session, pedido_id: int, estado: Estado, *, exceto_vendido: bool = False
) -> bool:
    """Falso quando nenhum pedido mudou. Não confirma a transação."""
    mudanca = update(PedidoDB).where(PedidoDB.id == pedido_id).values(estado=estado)
    if exceto_vendido:
        mudanca = mudanca.where(PedidoDB.estado != "vendido")
    return sessao.scalar(mudanca.returning(PedidoDB.id)) is not None


def _vendas_ativas(sessao: Session, pedidos: Sequence[int]) -> dict[int, int]:
    consulta = select(VendaDB.pedido_id, VendaDB.id).where(
        VendaDB.pedido_id.in_(pedidos), VendaDB.excluida_em.is_(None)
    )
    return {cast(int, pedido_id): venda_id for pedido_id, venda_id in sessao.execute(consulta)}


def _para_dominio(linha: PedidoDB, refs: dict[str, str], venda_id: int | None) -> PedidoRegistrado:
    return PedidoRegistrado(
        id=linha.id,
        codigo=linha.codigo,
        tipo=cast(Tipo, linha.tipo),
        estado=cast(Estado, linha.estado),
        total=linha.total,
        total_visto=linha.total_visto,
        criado_em=linha.criado_em,
        venda_id=venda_id,
        itens=tuple(
            ItemDoPedido(
                item.perfume_codigo, item.ml, item.qtd, refs[item.perfume_codigo], item.preco
            )
            for item in sorted(linha.itens, key=lambda item: item.id)
        ),
    )


def _montar(sessao: Session, linhas: Sequence[PedidoDB]) -> list[PedidoRegistrado]:
    refs = refs_de(sessao)
    vendas = _vendas_ativas(sessao, [linha.id for linha in linhas])
    return [_para_dominio(linha, refs, vendas.get(linha.id)) for linha in linhas]


class RepositorioPainelPedidosSQL:
    def __init__(self, sessoes: sessionmaker[Session]) -> None:
        self._sessoes = sessoes

    def listar(
        self, estado: Estado | None, busca: str, antes: int | None, limite: int
    ) -> list[PedidoRegistrado]:
        consulta = select(PedidoDB).options(selectinload(PedidoDB.itens))
        if estado is not None:
            consulta = consulta.where(PedidoDB.estado == estado)
        if busca:
            consulta = consulta.where(PedidoDB.codigo.startswith(busca.upper(), autoescape=True))
        if antes is not None:
            consulta = consulta.where(PedidoDB.id < antes)
        with abrindo(self._sessoes) as sessao:
            linhas = sessao.scalars(consulta.order_by(PedidoDB.id.desc()).limit(limite))
            return _montar(sessao, linhas.all())

    def existe(self, pedido_id: int) -> bool:
        with abrindo(self._sessoes) as sessao:
            return sessao.scalar(select(PedidoDB.id).where(PedidoDB.id == pedido_id)) is not None

    def obter(self, pedido_id: int) -> PedidoRegistrado | None:
        with abrindo(self._sessoes) as sessao:
            linha = sessao.get(PedidoDB, pedido_id)
            return None if linha is None else _montar(sessao, [linha])[0]

    def marcar_nao_fechou(self, pedido_id: int) -> bool:
        """Falso quando o pedido está vendido ou não existe."""
        with abrindo(self._sessoes) as sessao:
            mudou = marcar(sessao, pedido_id, "nao_fechou", exceto_vendido=True)
            sessao.commit()
            return mudou

    def reabrir(self, pedido_id: int) -> None:
        """Volta a aguardar e tira do resumo a venda ligada, tudo de uma vez."""
        venda_do_pedido = update(VendaDB).where(
            VendaDB.pedido_id == pedido_id, VendaDB.excluida_em.is_(None)
        )
        with abrindo(self._sessoes) as sessao:
            marcar(sessao, pedido_id, "aguardando")
            sessao.execute(venda_do_pedido.values(excluida_em=agora()))
            sessao.commit()
