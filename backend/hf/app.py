"""Monta o FastAPI. Regras ficam em `dominio` e `servicos`."""

from fastapi import FastAPI
from fastapi.middleware.gzip import GZipMiddleware
from sqlalchemy.orm import Session, sessionmaker

from hf.config import Configuracao, ler_configuracao
from hf.controle.dependencias import montar_servico_acesso, montar_servico_perfumes
from hf.controle.erros import registrar_erros
from hf.controle.intermediarios.cabecalhos import CabecalhosDeSeguranca
from hf.controle.limites import LIMITES_DE_CORPO, LimiteDeCorpo, LimitePorJanela
from hf.controle.paginas import registrar_pagina
from hf.controle.painel import painel, portaria
from hf.controle.publico import catalogo, fotos_estaticas, rotas
from hf.modelo.dados.base import arquivo_sqlite, criar_sessoes, migrar
from hf.modelo.dados.repositorios.pedidos import RepositorioPainelPedidosSQL, RepositorioPedidosSQL
from hf.modelo.dados.repositorios.perfumes import RepositorioPerfumesSQL
from hf.modelo.dados.repositorios.resumo import RepositorioResumoSQL
from hf.modelo.dados.repositorios.vendas import RepositorioVendasSQL
from hf.modelo.dados.semente import semear
from hf.modelo.servicos.catalogo import ServicoCatalogo
from hf.modelo.servicos.copia import copias_diarias
from hf.modelo.servicos.pedidos import ServicoPainelPedidos, ServicoPedidos
from hf.modelo.servicos.resumo import ServicoResumo
from hf.modelo.servicos.vendas import ServicoVendas
from hf.visao.esquemas.catalogo import ENDERECO_DAS_FOTOS

PEDIDOS_POR_JANELA = 60
JANELA_DE_PEDIDOS = 10 * 60
ENTRADAS_ERRADAS_POR_JANELA = 10
JANELA_DE_ENTRADAS = 15 * 60
# Do 6 para o 9 o ganho é mínimo e o processador trabalha bem mais.
NIVEL_DE_COMPRESSAO = 6


def _preparar_banco(config: Configuracao) -> sessionmaker[Session]:
    migrar(config.banco)
    sessoes = criar_sessoes(config.banco)
    with sessoes() as sessao:
        semear(sessao, config.dados / "fotos")
    return sessoes


def _criar_fastapi(config: Configuracao) -> FastAPI:
    # Sem o esquema, o FastAPI também não publica /docs nem /redoc.
    esquema = None if config.producao else "/openapi.json"
    banco, destino = arquivo_sqlite(config.banco), config.dados / "copias"
    return FastAPI(
        title="HF Parfum", openapi_url=esquema, lifespan=lambda _: copias_diarias(banco, destino)
    )


def criar_app(config: Configuracao) -> FastAPI:
    sessoes = _preparar_banco(config)
    app = _criar_fastapi(config)
    app.state.config = config
    app.state.sessoes = sessoes
    perfumes = RepositorioPerfumesSQL(sessoes)
    app.state.servico_catalogo = ServicoCatalogo(perfumes, config.originais)
    app.state.servico_catalogo.publico()  # guarda a primeira cópia boa
    app.state.servico_pedidos = ServicoPedidos(RepositorioPedidosSQL(sessoes), perfumes)
    painel_de_pedidos = RepositorioPainelPedidosSQL(sessoes)
    app.state.servico_painel_pedidos = ServicoPainelPedidos(painel_de_pedidos)
    vendas = RepositorioVendasSQL(sessoes)
    app.state.servico_vendas = ServicoVendas(vendas, perfumes, painel_de_pedidos)
    app.state.servico_resumo = ServicoResumo(RepositorioResumoSQL(sessoes))
    app.state.servico_perfumes = montar_servico_perfumes(config, sessoes)
    app.state.limite_de_pedidos = LimitePorJanela(PEDIDOS_POR_JANELA, JANELA_DE_PEDIDOS)
    app.state.servico_acesso = montar_servico_acesso(config, sessoes)
    app.state.limite_de_entradas = LimitePorJanela(ENTRADAS_ERRADAS_POR_JANELA, JANELA_DE_ENTRADAS)
    app.add_middleware(LimiteDeCorpo, regras=LIMITES_DE_CORPO)
    # Fotos, PNG, JPEG e woff2 já são comprimidos: o Starlette os deixa como estão.
    app.add_middleware(GZipMiddleware, compresslevel=NIVEL_DE_COMPRESSAO)
    # O último acrescentado é o de fora: até a recusa por tamanho sai com os cabeçalhos.
    documentacao = () if config.producao else (app.docs_url or "", app.redoc_url or "")
    app.add_middleware(CabecalhosDeSeguranca, sem_politica=documentacao)
    registrar_erros(app)
    app.include_router(rotas)
    app.include_router(portaria)
    app.include_router(painel)
    if config.originais:
        app.mount(ENDERECO_DAS_FOTOS, fotos_estaticas(config.dados / "fotos"), name="fotos")
    if config.frontend:
        servico = app.state.servico_catalogo
        registrar_pagina(
            app, config.frontend, config.url_publica, lambda: catalogo(servico, config)
        )
    return app


def criar_app_do_ambiente() -> FastAPI:
    """Entrada do servidor: `uvicorn --factory hf.app:criar_app_do_ambiente`."""
    return criar_app(ler_configuracao())
