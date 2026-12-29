"""Regras do pedido feito pelo site."""

from collections.abc import Sequence
from dataclasses import dataclass, replace
from typing import Literal

from hf.dominio.catalogo import MINIMO_ATACADO, Precos
from hf.dominio.erros import ErroDeNegocio

Tipo = Literal["varejo", "atacado"]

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


def somar_iguais(itens: Sequence[Item]) -> list[Item]:
    somados: dict[tuple[str, int], Item] = {}
    for item in itens:
        chave = (item.codigo, item.ml)
        anterior = somados.get(chave)
        somados[chave] = replace(item, qtd=item.qtd + (anterior.qtd if anterior else 0))
    return list(somados.values())


def tipo_de(itens: Sequence[Item]) -> Tipo:
    return "atacado" if sum(item.qtd for item in itens) >= MINIMO_ATACADO else "varejo"


def total_varejo(itens: Sequence[Item], precos: Precos) -> int:
    return sum(precos[item.ml] * item.qtd for item in itens)


def montar_pedido(entrada: EntradaPedido, precos: Precos) -> NovoPedido:
    """O total é calculado aqui. No atacado o preço é combinado na conversa."""
    itens = somar_iguais(entrada.itens)
    if any(item.qtd > QTD_MAXIMA for item in itens):
        raise ErroDeNegocio(f"Cada item pode ter até {QTD_MAXIMA} unidades.", campo="qtd")
    tipo = tipo_de(itens)
    return NovoPedido(
        uid=entrada.uid,
        codigo=entrada.codigo,
        tipo=tipo,
        total=total_varejo(itens, precos) if tipo == "varejo" else None,
        total_visto=entrada.total_visto,
        itens=tuple(itens),
        precos=precos,
    )
