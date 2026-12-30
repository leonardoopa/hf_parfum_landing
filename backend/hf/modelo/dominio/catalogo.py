"""Perfumes, tamanhos e preços."""

from dataclasses import dataclass, replace
from typing import Literal

from hf.modelo.dominio.erros import Conflito, NaoEncontrado

Genero = Literal["m", "f"]
Precos = dict[int, int]

TAMANHOS = (100, 30)
PRECOS_INICIAIS: Precos = {100: 12990, 30: 4990}
MINIMO_ATACADO = 10
PRECOS_DO_ATACADO: Precos = {100: 5990, 30: 3490}


@dataclass(frozen=True)
class Perfume:
    codigo: str
    ref: str
    notas: str
    genero: Genero
    esgotado: frozenset[int] = frozenset()
    oculto: bool = False
    foto: str | None = None


@dataclass(frozen=True)
class DadosDoPerfume:
    """O que o dono escreve sobre um perfume."""

    ref: str
    notas: str
    genero: Genero
    esgotado: frozenset[int] = frozenset()
    oculto: bool = False


@dataclass(frozen=True)
class PerfumeNoPainel:
    perfume: Perfume
    usado: bool  # tem pedido ou venda, então não pode ser apagado


class PerfumeInexistente(NaoEncontrado):
    def __init__(self) -> None:
        super().__init__("Este perfume não existe mais.")


class CodigoRepetido(Conflito):
    def __init__(self) -> None:
        super().__init__("Já existe um perfume com este código.", campo="codigo")


class PerfumeEmUso(Conflito):
    def __init__(self) -> None:
        super().__init__(
            "Este perfume tem pedido ou venda e não pode ser apagado. Você pode ocultá-lo."
        )


@dataclass(frozen=True)
class Catalogo:
    precos: Precos
    perfumes: tuple[Perfume, ...]


def vitrine(catalogo: Catalogo, *, com_fotos: bool) -> Catalogo:
    """O que o visitante pode ver."""
    visiveis = (p for p in catalogo.perfumes if not p.oculto)
    return replace(
        catalogo,
        perfumes=tuple(p if com_fotos else replace(p, foto=None) for p in visiveis),
    )
