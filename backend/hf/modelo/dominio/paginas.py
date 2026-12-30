"""Listas do painel, uma página por vez."""

from collections.abc import Callable, Sequence
from dataclasses import dataclass

from hf.modelo.dominio.erros import ErroDeNegocio

TAMANHO_DA_PAGINA = 30


@dataclass(frozen=True)
class Pagina[T, C]:
    itens: tuple[T, ...]
    proximo: C | None  # onde a próxima página começa


def cursor_invalido() -> ErroDeNegocio:
    return ErroDeNegocio("Não foi possível continuar a lista. Recarregue a página.", campo="antes")


def paginar[T, C](lidos: Sequence[T], cursor_de: Callable[[T], C]) -> Pagina[T, C]:
    """Recebe um a mais que a página: se ele veio, há próxima."""
    itens = tuple(lidos[:TAMANHO_DA_PAGINA])
    proximo = cursor_de(itens[-1]) if len(lidos) > TAMANHO_DA_PAGINA else None
    return Pagina(itens, proximo)
