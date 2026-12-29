"""Pedidos do site no banco."""

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, sessionmaker

from hf.dados.modelos import ItemPedidoDB, PedidoDB
from hf.dados.repositorios.conexao import abrindo
from hf.dominio.pedidos import NovoPedido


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
