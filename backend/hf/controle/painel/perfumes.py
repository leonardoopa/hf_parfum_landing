"""Perfumes, fotos e preços do painel."""

from typing import Annotated

from fastapi import APIRouter, Depends, UploadFile

from hf.controle.dependencias import obter_servico_perfumes
from hf.modelo.servicos.fotos import BYTES_MAXIMOS
from hf.modelo.servicos.perfumes import ServicoPerfumes
from hf.visao.esquemas.perfumes import (
    NovosPrecos,
    PerfumeEditado,
    PerfumeNovo,
    PerfumePainelResposta,
    PerfumesDoPainel,
)

rotas = APIRouter()

Servico = Annotated[ServicoPerfumes, Depends(obter_servico_perfumes)]


@rotas.get("/perfumes")
def listar(servico: Servico) -> PerfumesDoPainel:
    return PerfumesDoPainel.de(*servico.listar())


@rotas.post("/perfumes", status_code=201)
def incluir(perfume: PerfumeNovo, servico: Servico) -> PerfumePainelResposta:
    incluido = servico.incluir(perfume.codigo, perfume.para_dominio())
    return PerfumePainelResposta.do_painel(incluido)


@rotas.put("/perfumes/{codigo}")
def alterar(codigo: str, perfume: PerfumeEditado, servico: Servico) -> PerfumePainelResposta:
    return PerfumePainelResposta.do_painel(servico.alterar(codigo, perfume.para_dominio()))


@rotas.delete("/perfumes/{codigo}", status_code=204)
def apagar(codigo: str, servico: Servico) -> None:
    servico.apagar(codigo)


@rotas.put("/perfumes/{codigo}/foto")
def trocar_foto(codigo: str, arquivo: UploadFile, servico: Servico) -> PerfumePainelResposta:
    # Um byte além do limite basta para o caso de uso recusar.
    enviada = arquivo.file.read(BYTES_MAXIMOS + 1)
    return PerfumePainelResposta.do_painel(servico.trocar_foto(codigo, enviada))


@rotas.delete("/perfumes/{codigo}/foto")
def tirar_foto(codigo: str, servico: Servico) -> PerfumePainelResposta:
    return PerfumePainelResposta.do_painel(servico.tirar_foto(codigo))


@rotas.put("/precos")
def mudar_precos(precos: NovosPrecos, servico: Servico) -> dict[int, int]:
    return servico.mudar_precos(precos.para_dominio())
