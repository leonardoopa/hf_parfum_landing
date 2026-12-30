"""Os números do painel em um período. Só entra o que o dono confirmou ou lançou."""

from dataclasses import dataclass

from hf.modelo.dominio.pedidos import Tipo
from hf.modelo.dominio.vendas import Canal

MAIS_VENDIDOS_MOSTRADOS = 10


@dataclass(frozen=True)
class MaisVendido:
    codigo: str
    ref: str
    unidades: int


@dataclass(frozen=True)
class TotalPorCanal:
    canal: Canal
    vendas: int
    total: int


@dataclass(frozen=True)
class TotalPorTipo:
    tipo: Tipo
    vendas: int
    unidades: int
    total: int


@dataclass(frozen=True)
class Resumo:
    total: int
    vendas: int
    unidades: int
    aguardando: int  # todos os pedidos em aberto, sem período
    mais_vendidos: tuple[MaisVendido, ...]
    por_canal: tuple[TotalPorCanal, ...]
    por_tipo: tuple[TotalPorTipo, ...]
