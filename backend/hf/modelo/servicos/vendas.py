"""Vendas: as confirmadas a partir de um pedido e as lançadas pelo dono."""

from typing import Protocol

from hf.modelo.dominio.erros import ErroDeNegocio, ReferenciaRecusada
from hf.modelo.dominio.paginas import TAMANHO_DA_PAGINA, Pagina, cursor_invalido, paginar
from hf.modelo.dominio.periodo import Periodo, Relogio, agora, hoje
from hf.modelo.dominio.vendas import (
    Canal,
    CursorDeVendas,
    DadosDaVenda,
    Venda,
    canal_apos_edicao,
    conferir,
    cursor_de,
)
from hf.modelo.servicos.catalogo import RepositorioPerfumes, exigir_conhecidos
from hf.modelo.servicos.pedidos import LeitorDePedidos, exigir_pedido


class RepositorioVendas(Protocol):
    def obter(self, venda_id: int) -> Venda | None: ...

    def da_chave(self, chave: str) -> Venda | None: ...

    def listar(
        self,
        periodo: Periodo | None,
        canal: Canal | None,
        antes: CursorDeVendas | None,
        limite: int,
    ) -> list[Venda]: ...

    def existe(self, venda_id: int) -> bool: ...

    def criar(self, dados: DadosDaVenda, canal: Canal, chave: str) -> int | None: ...

    def fechar_pedido(self, pedido_id: int, dados: DadosDaVenda) -> int | None: ...

    def editar(self, venda_id: int, canal: Canal, dados: DadosDaVenda) -> bool: ...

    def excluir(self, venda_id: int) -> None: ...

    def restaurar(self, venda_id: int) -> bool: ...


def _venda_inexistente() -> ErroDeNegocio:
    return ErroDeNegocio("Venda não encontrada.", status=404)


def _item_inexistente() -> ErroDeNegocio:
    return ErroDeNegocio("Um dos perfumes da venda não existe.", campo="itens")


class ServicoVendas:
    def __init__(
        self,
        vendas: RepositorioVendas,
        perfumes: RepositorioPerfumes,
        pedidos: LeitorDePedidos,
        relogio: Relogio = agora,
    ) -> None:
        self._vendas = vendas
        self._perfumes = perfumes
        self._pedidos = pedidos
        self._relogio = relogio

    def listar(
        self, periodo: Periodo | None, canal: Canal | None, antes: CursorDeVendas | None
    ) -> Pagina[Venda, CursorDeVendas]:
        if antes is not None and not self._vendas.existe(antes.id):
            raise cursor_invalido()
        lidos = self._vendas.listar(periodo, canal, antes, TAMANHO_DA_PAGINA + 1)
        return paginar(lidos, cursor_de)

    def lancar(self, dados: DadosDaVenda, canal: Canal, chave: str) -> tuple[Venda, bool]:
        """Devolve a venda da chave e se ela foi criada agora."""
        guardada = self._vendas.da_chave(chave)
        if guardada is not None:
            return guardada, False
        venda_id = self._vendas.criar(self._conferida(dados), canal, chave)
        if venda_id is not None:
            return self._existente(venda_id), True
        # O banco recusou: ou a mesma chave chegou junto, ou um perfume sumiu.
        guardada = self._vendas.da_chave(chave)
        if guardada is None:
            raise _item_inexistente()
        return guardada, False

    def fechar_pedido(self, pedido_id: int, dados: DadosDaVenda) -> Venda:
        conferidos = self._conferida(dados)
        try:
            venda_id = self._vendas.fechar_pedido(pedido_id, conferidos)
        except ReferenciaRecusada as recusa:
            raise _item_inexistente() from recusa
        if venda_id is None:
            exigir_pedido(self._pedidos, pedido_id)
            raise ErroDeNegocio("Este pedido já está vendido.", status=409)
        return self._existente(venda_id)

    def editar(self, venda_id: int, dados: DadosDaVenda, canal: Canal) -> Venda:
        canal = canal_apos_edicao(self._existente(venda_id).canal, canal)
        conferidos = self._conferida(dados)
        try:
            editada = self._vendas.editar(venda_id, canal, conferidos)
        except ReferenciaRecusada as recusa:
            raise _item_inexistente() from recusa
        if not editada:
            raise _venda_inexistente()
        return self._existente(venda_id)

    def excluir(self, venda_id: int) -> None:
        self._existente(venda_id)
        self._vendas.excluir(venda_id)

    def restaurar(self, venda_id: int) -> Venda:
        self._existente(venda_id)
        if not self._vendas.restaurar(venda_id):
            raise ErroDeNegocio("O pedido desta venda já tem outra venda.", status=409)
        return self._existente(venda_id)

    def _existente(self, venda_id: int) -> Venda:
        venda = self._vendas.obter(venda_id)
        if venda is None:
            raise _venda_inexistente()
        return venda

    def _conferida(self, dados: DadosDaVenda) -> DadosDaVenda:
        """Oculto ou esgotado vale: a venda já aconteceu."""
        conferidos = conferir(dados, hoje(self._relogio()))
        exigir_conhecidos(self._perfumes, conferidos.itens, _item_inexistente())
        return conferidos
