"""Formato de `POST /api/pedidos`, conforme docs/contrato-api.md."""

from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field

from hf.dominio.pedidos import (
    ITENS_MAXIMOS,
    LETRAS_DO_CODIGO,
    QTD_MAXIMA,
    TAMANHO_DO_CODIGO,
    EntradaPedido,
    Item,
)

FORMATO_DO_CODIGO = f"^[{LETRAS_DO_CODIGO}]{{{TAMANHO_DO_CODIGO}}}$"
# Muito acima do maior pedido possível, e ainda cabe no inteiro do banco.
TOTAL_MAXIMO = 10**12


class ItemEntrada(BaseModel):
    codigo: str
    ml: Literal[100, 30]
    qtd: int = Field(ge=1, le=QTD_MAXIMA)


class PedidoEntrada(BaseModel):
    id: UUID
    codigo: str = Field(pattern=FORMATO_DO_CODIGO)
    total: int | None = Field(ge=0, le=TOTAL_MAXIMO)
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
