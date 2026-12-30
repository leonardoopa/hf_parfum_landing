"""Os números do período."""

from typing import Annotated

from fastapi import APIRouter, Depends

from hf.controle.dependencias import obter_servico_resumo
from hf.modelo.servicos.resumo import ServicoResumo
from hf.visao.esquemas.vendas import Dia, ResumoResposta

rotas = APIRouter()


@rotas.get("/resumo")
def resumo(
    servico: Annotated[ServicoResumo, Depends(obter_servico_resumo)],
    de: Dia | None = None,
    ate: Dia | None = None,
) -> ResumoResposta:
    return ResumoResposta.model_validate(servico.resumir(de, ate))
