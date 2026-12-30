"""Regras do pedido feito pelo site."""

from collections.abc import Sequence
from dataclasses import dataclass, replace
from datetime import datetime
from typing import Literal

from hf.dominio.catalogo import MINIMO_ATACADO, PRECOS_DO_ATACADO, Precos
from hf.dominio.erros import ErroDeNegocio

Tipo = Literal["varejo", "atacado"]
Estado = Literal["aguardando", "vendido", "nao_fechou"]

QTD_MAXIMA = 999
ITENS_MAXIMOS = 200
LETRAS_DO_CODIGO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
TAMANHO_DO_CODIGO = 4


@dataclass(frozen=True)
class Item:
    codigo: str
    ml: int
    qtd: int


@dataclass(frozen=True)
class EntradaPedido:
    """O que o navegador do visitante enviou."""

    uid: str
    codigo: str
    total_visto: int | None
    itens: tuple[Item, ...]


@dataclass(frozen=True)
class NovoPedido:
    """Pedido conferido, pronto para guardar."""

    uid: str
    codigo: str
    tipo: Tipo
    total: int | None
    total_visto: int | None
    itens: tuple[Item, ...]
    precos: Precos


@dataclass(frozen=True)
class ItemComRef(Item):
    """Item lido do banco, com o nome atual do perfume."""

    ref: str


@dataclass(frozen=True)
class ItemDoPedido(ItemComRef):
    preco: int


@dataclass(frozen=True)
class PedidoRegistrado:
    """Pedido como o painel o vê."""

    id: int
    codigo: str
    tipo: Tipo
    estado: Estado
    total: int | None
    total_visto: int | None
    criado_em: datetime
    venda_id: int | None
    itens: tuple[ItemDoPedido, ...]

    @property
    def divergente(self) -> bool:
        return self.total != self.total_visto


def somar_iguais(itens: Sequence[Item]) -> list[Item]:
    somados: dict[tuple[str, int], Item] = {}
    for item in itens:
        chave = (item.codigo, item.ml)
        anterior = somados.get(chave)
        somados[chave] = replace(item, qtd=item.qtd + (anterior.qtd if anterior else 0))
    return list(somados.values())


def juntar_itens(itens: Sequence[Item]) -> tuple[Item, ...]:
    """Soma os iguais e recusa o que passar do limite por item."""
    somados = somar_iguais(itens)
    if any(item.qtd > QTD_MAXIMA for item in somados):
        raise ErroDeNegocio(f"Cada item pode ter até {QTD_MAXIMA} unidades.", campo="qtd")
    return tuple(somados)


def tipo_de(itens: Sequence[Item]) -> Tipo:
    return "atacado" if sum(item.qtd for item in itens) >= MINIMO_ATACADO else "varejo"


def total_de(itens: Sequence[Item], tabela: Precos) -> int | None:
    """Nulo quando algum tamanho está fora da tabela: o valor dele é combinado na conversa."""
    if any(item.ml not in tabela for item in itens):
        return None
    return sum(tabela[item.ml] * item.qtd for item in itens)


def montar_pedido(entrada: EntradaPedido, precos: Precos) -> NovoPedido:
    """O total é calculado aqui, pela tabela do tipo do pedido."""
    itens = juntar_itens(entrada.itens)
    tipo = tipo_de(itens)
    return NovoPedido(
        uid=entrada.uid,
        codigo=entrada.codigo,
        tipo=tipo,
        total=total_de(itens, PRECOS_DO_ATACADO if tipo == "atacado" else precos),
        total_visto=entrada.total_visto,
        itens=itens,
        precos=precos,
    )
