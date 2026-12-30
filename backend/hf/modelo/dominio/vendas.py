"""Regras da venda que o dono confirma ou lança."""

from dataclasses import dataclass, replace
from datetime import date
from typing import Literal

from hf.modelo.dominio.erros import ErroDeNegocio
from hf.modelo.dominio.pedidos import Item, ItemComRef, Tipo, juntar_itens

Canal = Literal["site", "whatsapp", "instagram", "feira"]

CANAL_DO_SITE: Canal = "site"
VALOR_MAXIMO = 100_000_000
# Antes disso, o ano foi digitado errado.
PRIMEIRO_DIA_DE_VENDA = date(2020, 1, 1)
OBSERVACAO_MAXIMA = 500


@dataclass(frozen=True)
class DadosDaVenda:
    """O que de fato saiu."""

    itens: tuple[Item, ...]
    valor: int
    data: date
    tipo: Tipo
    observacao: str


@dataclass(frozen=True)
class Venda:
    id: int
    pedido_codigo: str | None
    canal: Canal
    tipo: Tipo
    valor: int
    data: date
    observacao: str
    itens: tuple[ItemComRef, ...]


@dataclass(frozen=True)
class CursorDeVendas:
    """Posição na lista, que vai pela data e, no mesmo dia, pelo id."""

    data: date
    id: int


def cursor_de(venda: Venda) -> CursorDeVendas:
    return CursorDeVendas(venda.data, venda.id)


def conferir(dados: DadosDaVenda, hoje: date) -> DadosDaVenda:
    """Devolve a venda pronta para guardar, com os itens iguais somados."""
    if dados.data > hoje:
        raise ErroDeNegocio("A data da venda não pode ser no futuro.", campo="data")
    if dados.data < PRIMEIRO_DIA_DE_VENDA:
        raise ErroDeNegocio("Confira o ano da data.", campo="data")
    return replace(dados, itens=juntar_itens(dados.itens))


def canal_apos_edicao(atual: Canal, pedido: Canal) -> Canal:
    """Venda vinda do site continua do site, e nenhuma outra passa a ser."""
    if atual == CANAL_DO_SITE:
        return CANAL_DO_SITE
    if pedido == CANAL_DO_SITE:
        raise ErroDeNegocio("Escolha WhatsApp, Instagram ou feira.", campo="canal")
    return pedido
