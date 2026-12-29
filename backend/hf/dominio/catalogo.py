"""Perfumes, tamanhos e preços."""

from dataclasses import dataclass, replace
from typing import Literal

Genero = Literal["m", "f"]
Precos = dict[int, int]

TAMANHOS = (100, 30)
PRECOS_INICIAIS: Precos = {100: 12000, 30: 5000}
MINIMO_ATACADO = 10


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
