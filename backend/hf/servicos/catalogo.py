"""Catálogo que o site público mostra."""

import logging
from typing import Protocol

from hf.dominio.catalogo import Catalogo, Perfume, Precos, vitrine
from hf.dominio.erros import BancoIndisponivel

registro = logging.getLogger(__name__)


class RepositorioPerfumes(Protocol):
    def listar(self) -> list[Perfume]: ...

    def precos(self) -> Precos: ...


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
