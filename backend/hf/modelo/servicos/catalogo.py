"""Catálogo que o site público mostra."""

import logging
from collections.abc import Sequence
from typing import Protocol

from hf.modelo.dominio.catalogo import Catalogo, Perfume, Precos, vitrine
from hf.modelo.dominio.erros import BancoIndisponivel, ErroDeNegocio
from hf.modelo.dominio.pedidos import Item

registro = logging.getLogger(__name__)


class RepositorioPerfumes(Protocol):
    def listar(self) -> list[Perfume]: ...

    def precos(self) -> Precos: ...


def exigir_conhecidos(
    perfumes: RepositorioPerfumes, itens: Sequence[Item], falha: ErroDeNegocio
) -> None:
    """Levanta `falha` se algum item é de um perfume que não está no catálogo."""
    existentes = {perfume.codigo for perfume in perfumes.listar()}
    if any(item.codigo not in existentes for item in itens):
        raise falha


class ServicoCatalogo:
    def __init__(self, repo: RepositorioPerfumes, originais: bool = True) -> None:
        self._repo = repo
        self._originais = originais
        self._ultima_copia: Catalogo | None = None

    def publico(self) -> Catalogo:
        try:
            self._ultima_copia = self._ler()
        except BancoIndisponivel:
            if self._ultima_copia is None:
                raise
            registro.warning("Banco indisponível; usando a última cópia do catálogo.")
        return self._ultima_copia

    def _ler(self) -> Catalogo:
        catalogo = Catalogo(self._repo.precos(), tuple(self._repo.listar()))
        return vitrine(catalogo, com_fotos=self._originais)
