"""Os números do período."""

from fastapi import APIRouter

from hf.controle.dependencias import Resumo
from hf.visao.esquemas.resumo import ResumoResposta
from hf.visao.esquemas.vendas import Dia

rotas = APIRouter()


@rotas.get("/resumo")
def resumo(servico: Resumo, de: Dia | None = None, ate: Dia | None = None) -> ResumoResposta:
    return ResumoResposta.model_validate(servico.resumir(de, ate))
