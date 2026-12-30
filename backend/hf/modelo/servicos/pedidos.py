"""Pedidos: o registro feito pelo visitante e o acompanhamento no painel."""

from collections.abc import Sequence
from typing import Protocol

from hf.modelo.dominio.erros import ErroDeNegocio
from hf.modelo.dominio.paginas import TAMANHO_DA_PAGINA, Pagina, cursor_invalido, paginar
from hf.modelo.dominio.pedidos import (
    EntradaPedido,
    Estado,
    Item,
    NovoPedido,
    PedidoRegistrado,
    montar_pedido,
)
from hf.modelo.servicos.catalogo import RepositorioPerfumes, exigir_conhecidos


class RepositorioPedidos(Protocol):
    def codigo_de(self, uid: str) -> str | None: ...

    def gravar(self, pedido: NovoPedido) -> bool: ...


class LeitorDePedidos(Protocol):
    def obter(self, pedido_id: int) -> PedidoRegistrado | None: ...


class RepositorioPainelPedidos(LeitorDePedidos, Protocol):
    def listar(
        self, estado: Estado | None, busca: str, antes: int | None, limite: int
    ) -> list[PedidoRegistrado]: ...

    def existe(self, pedido_id: int) -> bool: ...

    def marcar_nao_fechou(self, pedido_id: int) -> bool: ...

    def reabrir(self, pedido_id: int) -> None: ...


def exigir_pedido(pedidos: LeitorDePedidos, pedido_id: int) -> PedidoRegistrado:
    pedido = pedidos.obter(pedido_id)
    if pedido is None:
        raise ErroDeNegocio("Pedido não encontrado.", status=404)
    return pedido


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
        exigir_conhecidos(self._perfumes, itens, _item_inexistente())

    def _gravado_por_outro(self, uid: str) -> str:
        """Depois de uma recusa do banco: ou o mesmo `uid` chegou junto, ou o perfume sumiu."""
        guardado = self._pedidos.codigo_de(uid)
        if guardado is None:
            raise _item_inexistente()
        return guardado


class ServicoPainelPedidos:
    def __init__(self, pedidos: RepositorioPainelPedidos) -> None:
        self._pedidos = pedidos

    def listar(
        self, estado: Estado | None, busca: str, antes: int | None
    ) -> Pagina[PedidoRegistrado, int]:
        if antes is not None and not self._pedidos.existe(antes):
            raise cursor_invalido()
        lidos = self._pedidos.listar(estado, busca, antes, TAMANHO_DA_PAGINA + 1)
        return paginar(lidos, lambda pedido: pedido.id)

    def nao_fechou(self, pedido_id: int) -> PedidoRegistrado:
        mudou = self._pedidos.marcar_nao_fechou(pedido_id)
        pedido = exigir_pedido(self._pedidos, pedido_id)
        if not mudou:
            raise ErroDeNegocio("Este pedido já está vendido. Reabra antes.", status=409)
        return pedido

    def reabrir(self, pedido_id: int) -> PedidoRegistrado:
        self._pedidos.reabrir(pedido_id)
        return exigir_pedido(self._pedidos, pedido_id)
