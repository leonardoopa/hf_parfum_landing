"""Formato das vendas e do resumo do painel, conforme docs/contrato-api.md."""

import datetime as dt
import re
from typing import Annotated, Literal, Self
from uuid import UUID

from pydantic import AfterValidator, BaseModel, BeforeValidator, ConfigDict, Field

from hf.api.esquemas.pedidos import ItemComRefResposta, ItemEntrada
from hf.dominio.paginas import Pagina, cursor_invalido
from hf.dominio.pedidos import ITENS_MAXIMOS, Item, Tipo
from hf.dominio.vendas import (
    OBSERVACAO_MAXIMA,
    VALOR_MAXIMO,
    Canal,
    CursorDeVendas,
    DadosDaVenda,
    Venda,
)

FORMATO_DO_DIA = r"[0-9]{4}-[0-9]{2}-[0-9]{2}"
FORMATO_DO_CURSOR = re.compile(rf"({FORMATO_DO_DIA})\.([0-9]{{1,19}})")
ID_MAXIMO = 2**63 - 1


def gravavel(texto: str) -> str:
    """Metade solta de um par UTF-16 passa pelo JSON, mas não entra no banco."""
    texto.encode()
    return texto


Observacao = Annotated[str, Field(max_length=OBSERVACAO_MAXIMA), AfterValidator(gravavel)]


def _dia_por_extenso(valor: object) -> object:
    """Só o texto AAAA-MM-DD: número de segundos ou data com hora não são um dia."""
    if not isinstance(valor, str) or not re.fullmatch(FORMATO_DO_DIA, valor):
        raise ValueError("Use uma data AAAA-MM-DD.")
    return valor


Dia = Annotated[dt.date, BeforeValidator(_dia_por_extenso)]


def ler_cursor(texto: str) -> CursorDeVendas:
    partes = FORMATO_DO_CURSOR.fullmatch(texto)
    if partes is None or not 1 <= int(partes[2]) <= ID_MAXIMO:
        raise cursor_invalido()
    try:
        data = dt.date.fromisoformat(partes[1])
    except ValueError as erro:
        raise cursor_invalido() from erro
    return CursorDeVendas(data, int(partes[2]))


def escrever_cursor(cursor: CursorDeVendas) -> str:
    return f"{cursor.data.isoformat()}.{cursor.id}"


class Fechamento(BaseModel):
    itens: list[ItemEntrada] = Field(min_length=1, max_length=ITENS_MAXIMOS)
    valor: int = Field(strict=True, ge=1, le=VALOR_MAXIMO)
    data: Dia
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
    proximo: str | None

    @classmethod
    def de(cls, pagina: Pagina[Venda, CursorDeVendas]) -> Self:
        return cls(
            itens=[VendaResposta.model_validate(venda) for venda in pagina.itens],
            proximo=None if pagina.proximo is None else escrever_cursor(pagina.proximo),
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
