"""Os números do período."""

from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends

from hf.api.esquemas.vendas import ResumoResposta
from hf.dependencias import obter_servico_resumo
from hf.servicos.resumo import ServicoResumo

rotas = APIRouter()


@rotas.get("/resumo")
def resumo(
    servico: Annotated[ServicoResumo, Depends(obter_servico_resumo)],
    de: date | None = None,
    ate: date | None = None,
) -> ResumoResposta:
    return ResumoResposta.model_validate(servico.resumir(de, ate))
