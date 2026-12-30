"""Arquivos cujo nome muda junto com o conteúdo."""

import os

from fastapi.staticfiles import StaticFiles
from starlette.responses import Response
from starlette.types import Scope

CACHE_DE_UM_ANO = "public, max-age=31536000, immutable"


class ArquivosImutaveis(StaticFiles):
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
