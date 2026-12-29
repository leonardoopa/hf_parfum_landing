"""Registro do pedido que o visitante leva para o WhatsApp."""

from collections.abc import Sequence
from typing import Protocol

from hf.dominio.erros import ErroDeNegocio
from hf.dominio.pedidos import EntradaPedido, Item, NovoPedido, montar_pedido
from hf.servicos.catalogo import RepositorioPerfumes


class RepositorioPedidos(Protocol):
    def codigo_de(self, uid: str) -> str | None: ...

    def gravar(self, pedido: NovoPedido) -> bool: ...


def _item_inexistente() -> ErroDeNegocio:
    return ErroDeNegocio("Um dos perfumes do pedido não existe mais.", campo="itens")


class ServicoPedidos:
    def __init__(self, pedidos: RepositorioPedidos, perfumes: RepositorioPerfumes) -> None:
        self._pedidos = pedidos
        self._perfumes = perfumes

    def registrar(self, entrada: EntradaPedido) -> tuple[str, bool]:
        """Devolve o código guardado e se o pedido foi criado agora."""
        guardado = self._pedidos.codigo_de(entrada.uid)
        if guardado is not None:
            return guardado, False
        self._exigir_perfumes(entrada.itens)
        pedido = montar_pedido(entrada, self._perfumes.precos())
        if self._pedidos.gravar(pedido):
            return pedido.codigo, True
        return self._gravado_por_outro(entrada.uid), False

    def _exigir_perfumes(self, itens: Sequence[Item]) -> None:
        """Oculto ou esgotado vale: o visitante podia estar com a página antiga."""
        existentes = {perfume.codigo for perfume in self._perfumes.listar()}
        if any(item.codigo not in existentes for item in itens):
            raise _item_inexistente()

    def _gravado_por_outro(self, uid: str) -> str:
        """Depois de uma recusa do banco: ou o mesmo `uid` chegou junto, ou o perfume sumiu."""
        guardado = self._pedidos.codigo_de(uid)
        if guardado is None:
            raise _item_inexistente()
        return guardado
