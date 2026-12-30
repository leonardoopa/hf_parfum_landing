"""Rotas abertas ao visitante e fotos do catálogo."""

import os
from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, Depends
from fastapi.staticfiles import StaticFiles
from starlette.responses import Response
from starlette.types import Scope

from hf.config import Configuracao
from hf.controle.dependencias import (
    limitar_pedidos,
    obter_config,
    obter_servico_catalogo,
    obter_servico_pedidos,
    verificar_banco,
)
from hf.modelo.servicos.catalogo import ServicoCatalogo
from hf.modelo.servicos.pedidos import ServicoPedidos
from hf.visao.esquemas.catalogo import CatalogoResposta
from hf.visao.esquemas.pedidos import PedidoEntrada, PedidoResposta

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


@rotas.post("/api/pedidos", status_code=201, dependencies=[Depends(limitar_pedidos)])
def registrar_pedido(
    entrada: PedidoEntrada,
    resposta: Response,
    servico: Annotated[ServicoPedidos, Depends(obter_servico_pedidos)],
) -> PedidoResposta:
    codigo, criado = servico.registrar(entrada.para_dominio())
    if not criado:
        resposta.status_code = 200
    return PedidoResposta(codigo=codigo)


@rotas.get("/saude", dependencies=[Depends(verificar_banco)])
def saude() -> dict[str, bool]:
    return {"ok": True}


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


def fotos_estaticas(pasta: Path) -> ArquivosImutaveis:
    return ArquivosImutaveis(directory=pasta)
