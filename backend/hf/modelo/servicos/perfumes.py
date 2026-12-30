"""Perfumes, preços e fotos, como o dono os administra."""

import logging
from dataclasses import replace
from typing import Protocol

from hf.modelo.dominio.catalogo import DadosDoPerfume, PerfumeNoPainel, Precos
from hf.modelo.dominio.erros import ErroDeNegocio
from hf.modelo.servicos.fotos import preparar

registro = logging.getLogger(__name__)

FOTOS_DESLIGADAS = "As fotos dos originais estão desligadas neste site."


class RepositorioPainelPerfumes(Protocol):
    def precos(self) -> Precos: ...

    def guardar_precos(self, precos: Precos) -> None: ...

    def listar_com_uso(self) -> list[PerfumeNoPainel]: ...

    def um(self, codigo: str) -> PerfumeNoPainel: ...

    def incluir(self, codigo: str, dados: DadosDoPerfume) -> None: ...

    def alterar(self, codigo: str, dados: DadosDoPerfume) -> None: ...

    def apagar(self, codigo: str) -> str | None: ...

    def trocar_foto(self, codigo: str, nome: str | None) -> str | None: ...


class Fotos(Protocol):
    def salvar(self, codigo: str, webp: bytes) -> str: ...

    def apagar(self, nome: str) -> None: ...


class ServicoPerfumes:
    def __init__(self, repo: RepositorioPainelPerfumes, fotos: Fotos, originais: bool) -> None:
        self._repo = repo
        self._fotos = fotos
        self._originais = originais

    def listar(self) -> tuple[Precos, list[PerfumeNoPainel]]:
        perfumes = [self._como_o_dono_ve(p) for p in self._repo.listar_com_uso()]
        return self._repo.precos(), perfumes

    def mudar_precos(self, precos: Precos) -> Precos:
        self._repo.guardar_precos(precos)
        return precos

    def incluir(self, codigo: str, dados: DadosDoPerfume) -> PerfumeNoPainel:
        self._repo.incluir(codigo, dados)
        return self._um(codigo)

    def alterar(self, codigo: str, dados: DadosDoPerfume) -> PerfumeNoPainel:
        self._repo.alterar(codigo, dados)
        return self._um(codigo)

    def apagar(self, codigo: str) -> None:
        self._descartar(self._repo.apagar(codigo))

    def trocar_foto(self, codigo: str, enviada: bytes) -> PerfumeNoPainel:
        if not self._originais:
            raise ErroDeNegocio(FOTOS_DESLIGADAS, status=409)
        self._repo.um(codigo)  # perfume que não existe não gasta o trabalho com a foto
        self._apontar_para(codigo, self._fotos.salvar(codigo, preparar(enviada)))
        return self._um(codigo)

    def tirar_foto(self, codigo: str) -> PerfumeNoPainel:
        self._descartar(self._repo.trocar_foto(codigo, None))
        return self._um(codigo)

    def _apontar_para(self, codigo: str, nova: str) -> None:
        """O arquivo novo já existe. O antigo só sai depois que o banco mudou."""
        try:
            anterior = self._repo.trocar_foto(codigo, nova)
        except Exception:
            self._descartar(nova)
            raise
        self._descartar(anterior)

    def _descartar(self, nome: str | None) -> None:
        if nome is None:
            return
        try:
            self._fotos.apagar(nome)
        except OSError:
            # O banco já mudou: um arquivo sobrando não é motivo para recusar.
            registro.warning("Não foi possível apagar a foto %s.", nome, exc_info=True)

    def _um(self, codigo: str) -> PerfumeNoPainel:
        return self._como_o_dono_ve(self._repo.um(codigo))

    def _como_o_dono_ve(self, item: PerfumeNoPainel) -> PerfumeNoPainel:
        if self._originais:
            return item
        return replace(item, perfume=replace(item.perfume, foto=None))
