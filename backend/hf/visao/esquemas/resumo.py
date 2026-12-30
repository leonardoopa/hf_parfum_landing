"""Formato do resumo do painel, conforme docs/contrato-api.md."""

from pydantic import BaseModel, ConfigDict

from hf.modelo.dominio.pedidos import Tipo
from hf.modelo.dominio.vendas import Canal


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
