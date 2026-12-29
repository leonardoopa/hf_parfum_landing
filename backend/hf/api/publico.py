"""Rotas abertas ao visitante e fotos do catálogo."""

import os
from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, Depends
from fastapi.staticfiles import StaticFiles
from starlette.responses import Response
from starlette.types import Scope

from hf.api.esquemas.catalogo import CatalogoResposta
from hf.config import Configuracao
from hf.dependencias import obter_config, obter_servico_catalogo, verificar_banco
from hf.servicos.catalogo import ServicoCatalogo

CACHE_DE_UM_ANO = "public, max-age=31536000, immutable"

rotas = APIRouter()


@rotas.get("/api/catalogo")
def catalogo(
    servico: Annotated[ServicoCatalogo, Depends(obter_servico_catalogo)],
    config: Annotated[Configuracao, Depends(obter_config)],
) -> CatalogoResposta:
    return CatalogoResposta.de(
        servico.publico(), whatsapp=config.whatsapp, originais=config.originais
    )


@rotas.get("/saude", dependencies=[Depends(verificar_banco)])
def saude() -> dict[str, bool]:
    return {"ok": True}


class FotosImutaveis(StaticFiles):
    """O nome do arquivo muda junto com o conteúdo, então o cache pode ser longo."""

    def file_response(
        self,
        full_path: str | os.PathLike[str],
        stat_result: os.stat_result,
        scope: Scope,
        status_code: int = 200,
    ) -> Response:
        resposta = super().file_response(full_path, stat_result, scope, status_code)
        resposta.headers["Cache-Control"] = CACHE_DE_UM_ANO
        return resposta


def fotos_estaticas(pasta: Path) -> FotosImutaveis:
    return FotosImutaveis(directory=pasta)
