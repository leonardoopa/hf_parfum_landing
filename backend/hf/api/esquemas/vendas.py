"""Formato das vendas e do resumo do painel, conforme docs/contrato-api.md."""

import datetime as dt
from typing import Annotated, Literal, Self
from uuid import UUID

from pydantic import AfterValidator, BaseModel, ConfigDict, Field

from hf.api.esquemas.pedidos import ItemComRefResposta, ItemEntrada
from hf.dominio.paginas import Pagina
from hf.dominio.pedidos import ITENS_MAXIMOS, Item, Tipo
from hf.dominio.vendas import OBSERVACAO_MAXIMA, VALOR_MAXIMO, Canal, DadosDaVenda, Venda


def _gravavel(texto: str) -> str:
    """Metade solta de um par UTF-16 passa pelo JSON, mas não entra no banco."""
    texto.encode()
    return texto


Observacao = Annotated[str, Field(max_length=OBSERVACAO_MAXIMA), AfterValidator(_gravavel)]


class Fechamento(BaseModel):
    itens: list[ItemEntrada] = Field(min_length=1, max_length=ITENS_MAXIMOS)
    valor: int = Field(ge=1, le=VALOR_MAXIMO)
    data: dt.date
    tipo: Tipo
    observacao: Observacao

    def para_dominio(self) -> DadosDaVenda:
        return DadosDaVenda(
            itens=tuple(Item(item.codigo, item.ml, item.qtd) for item in self.itens),
            valor=self.valor,
            data=self.data,
            tipo=self.tipo,
            observacao=self.observacao,
        )


class NovaVenda(Fechamento):
    canal: Literal["whatsapp", "instagram", "feira"]
    chave: UUID


class VendaEditada(Fechamento):
    # "site" é aceito para devolver sem mudança uma venda que veio do site.
    canal: Canal


class VendaResposta(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    pedido_codigo: str | None
    canal: Canal
    tipo: Tipo
    valor: int
    data: dt.date
    observacao: str
    itens: list[ItemComRefResposta]


class PaginaDeVendas(BaseModel):
    itens: list[VendaResposta]
    proximo: int | None

    @classmethod
    def de(cls, pagina: Pagina[Venda]) -> Self:
        return cls(
            itens=[VendaResposta.model_validate(venda) for venda in pagina.itens],
            proximo=pagina.proximo,
        )


class _DoDominio(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class MaisVendidoResposta(_DoDominio):
    codigo: str
    ref: str
    unidades: int


class TotalPorCanalResposta(_DoDominio):
    canal: Canal
    vendas: int
    total: int


class TotalPorTipoResposta(_DoDominio):
    tipo: Tipo
    vendas: int
    unidades: int
    total: int


class ResumoResposta(_DoDominio):
    total: int
    vendas: int
    unidades: int
    aguardando: int
    mais_vendidos: list[MaisVendidoResposta]
    por_canal: list[TotalPorCanalResposta]
    por_tipo: list[TotalPorTipoResposta]
