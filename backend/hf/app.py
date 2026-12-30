"""Cria o FastAPI: proteções por fora, rotas por dentro. As peças vêm de `montagem`."""

from functools import partial

from fastapi import FastAPI
from fastapi.middleware.gzip import GZipMiddleware

from hf.config import Configuracao, ler_configuracao
from hf.controle.arquivos import ArquivosImutaveis
from hf.controle.cotas import Cotas
from hf.controle.erros import registrar_erros
from hf.controle.intermediarios.cabecalhos import CabecalhosDeSeguranca
from hf.controle.intermediarios.corpo import LIMITES_DE_CORPO, LimiteDeCorpo
from hf.controle.paginas import registrar_pagina
from hf.controle.painel import painel, portaria
from hf.controle.publico import catalogo, rotas
from hf.modelo.dados.base import arquivo_sqlite
from hf.modelo.dados.copias.agenda import copias_diarias
from hf.montagem import montar_servicos, preparar_banco
from hf.visao.esquemas.catalogo import ENDERECO_DAS_FOTOS

# Do 6 para o 9 o ganho é mínimo e o processador trabalha bem mais.
NIVEL_DE_COMPRESSAO = 6


def _criar_fastapi(config: Configuracao) -> FastAPI:
    # Sem o esquema, o FastAPI também não publica /docs nem /redoc.
    esquema = None if config.producao else "/openapi.json"
    banco, destino = arquivo_sqlite(config.banco), config.pasta_das_copias
    return FastAPI(
        title="HF Parfum", openapi_url=esquema, lifespan=lambda _: copias_diarias(banco, destino)
    )


def _guardar_estado(app: FastAPI, config: Configuracao) -> None:
    sessoes = preparar_banco(config)
    app.state.config = config
    app.state.sessoes = sessoes
    app.state.servicos = montar_servicos(config, sessoes)
    app.state.servicos.catalogo.publico()  # guarda a primeira cópia boa
    app.state.cotas = Cotas()


def _proteger(app: FastAPI, config: Configuracao) -> None:
    app.add_middleware(LimiteDeCorpo, regras=LIMITES_DE_CORPO)
    # Fotos, PNG, JPEG e woff2 já são comprimidos: o Starlette os deixa como estão.
    app.add_middleware(GZipMiddleware, compresslevel=NIVEL_DE_COMPRESSAO)
    # O último acrescentado é o de fora: até a recusa por tamanho sai com os cabeçalhos.
    documentacao = () if config.producao else (app.docs_url or "", app.redoc_url or "")
    app.add_middleware(CabecalhosDeSeguranca, sem_politica=documentacao)


def _publicar(app: FastAPI, config: Configuracao) -> None:
    for grupo in (rotas, portaria, painel):
        app.include_router(grupo)
    if config.originais:
        app.mount(
            ENDERECO_DAS_FOTOS, ArquivosImutaveis(directory=config.pasta_das_fotos), name="fotos"
        )
    if config.frontend:
        ler_catalogo = partial(catalogo, app.state.servicos.catalogo, config)
        registrar_pagina(app, config.frontend, config.url_publica, ler_catalogo)


def criar_app(config: Configuracao) -> FastAPI:
    app = _criar_fastapi(config)
    _guardar_estado(app, config)
    _proteger(app, config)
    registrar_erros(app)
    _publicar(app, config)
    return app


def criar_app_do_ambiente() -> FastAPI:
    """Entrada do servidor: `uvicorn --factory hf.app:criar_app_do_ambiente`."""
    return criar_app(ler_configuracao())
