"""Formato dos pedidos, conforme docs/contrato-api.md."""

from datetime import datetime
from typing import Annotated, Literal, Self
from uuid import UUID

from pydantic import BaseModel, BeforeValidator, ConfigDict, Field

from hf.modelo.dominio.paginas import Pagina
from hf.modelo.dominio.pedidos import (
    ITENS_MAXIMOS,
    LETRAS_DO_CODIGO,
    QTD_MAXIMA,
    TAMANHO_DO_CODIGO,
    EntradaPedido,
    Estado,
    Item,
    PedidoRegistrado,
    Tipo,
)

FORMATO_DO_CODIGO = f"^[{LETRAS_DO_CODIGO}]{{{TAMANHO_DO_CODIGO}}}$"
# Muito acima do maior pedido possível, e ainda cabe no inteiro do banco.
TOTAL_MAXIMO = 10**12


def _inteiro(valor: object) -> object:
    """`true`, "100" e 100.0 passariam como número."""
    if type(valor) is not int:
        raise ValueError("Envie um número inteiro.")
    return valor


Mililitros = Annotated[Literal[100, 30], BeforeValidator(_inteiro)]


class ItemEntrada(BaseModel):
    codigo: str
    ml: Mililitros
    qtd: int = Field(strict=True, ge=1, le=QTD_MAXIMA)


class PedidoEntrada(BaseModel):
    id: UUID
    codigo: str = Field(pattern=FORMATO_DO_CODIGO)
    total: int | None = Field(strict=True, ge=0, le=TOTAL_MAXIMO)
    itens: list[ItemEntrada] = Field(min_length=1, max_length=ITENS_MAXIMOS)

    def para_dominio(self) -> EntradaPedido:
        return EntradaPedido(
            uid=str(self.id),
            codigo=self.codigo,
            total_visto=self.total,
            itens=tuple(Item(item.codigo, item.ml, item.qtd) for item in self.itens),
        )


class PedidoResposta(BaseModel):
    codigo: str


class ItemComRefResposta(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    codigo: str
    ml: int
    qtd: int
    ref: str


class ItemDoPedidoResposta(ItemComRefResposta):
    preco: int


class PedidoDoPainel(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    codigo: str
    tipo: Tipo
    estado: Estado
    total: int | None
    total_visto: int | None
    divergente: bool
    criado_em: datetime
    venda_id: int | None
    itens: list[ItemDoPedidoResposta]


class PaginaDePedidos(BaseModel):
    itens: list[PedidoDoPainel]
    proximo: int | None

    @classmethod
    def de(cls, pagina: Pagina[PedidoRegistrado, int]) -> Self:
        return cls(
            itens=[PedidoDoPainel.model_validate(pedido) for pedido in pagina.itens],
            proximo=pagina.proximo,
        )
