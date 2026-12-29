"""Listas do painel, uma página por vez."""

from collections.abc import Sequence
from dataclasses import dataclass
from typing import Protocol

TAMANHO_DA_PAGINA = 30


class Numerado(Protocol):
    @property
    def id(self) -> int: ...


@dataclass(frozen=True)
class Pagina[T: Numerado]:
    itens: tuple[T, ...]
    proximo: int | None


def paginar[T: Numerado](lidos: Sequence[T]) -> Pagina[T]:
    """Recebe um a mais que a página: se ele veio, há próxima."""
    itens = tuple(lidos[:TAMANHO_DA_PAGINA])
    proximo = itens[-1].id if len(lidos) > TAMANHO_DA_PAGINA else None
    return Pagina(itens, proximo)
