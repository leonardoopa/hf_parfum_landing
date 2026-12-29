"""Monta o FastAPI. Regras ficam em `dominio` e `servicos`."""

from fastapi import FastAPI
from sqlalchemy.orm import Session, sessionmaker

from hf.api.erros import registrar_erros
from hf.api.esquemas.catalogo import ENDERECO_DAS_FOTOS
from hf.api.limites import LimiteDeCorpo, LimitePorJanela
from hf.api.painel import painel, portaria
from hf.api.publico import fotos_estaticas, rotas
from hf.config import Configuracao, ler_configuracao
from hf.dados.base import criar_sessoes, migrar
from hf.dados.repositorios.pedidos import RepositorioPainelPedidosSQL, RepositorioPedidosSQL
from hf.dados.repositorios.perfumes import RepositorioPerfumesSQL
from hf.dados.semente import semear
from hf.dependencias import montar_servico_acesso
from hf.servicos.catalogo import ServicoCatalogo
from hf.servicos.pedidos import ServicoPainelPedidos, ServicoPedidos

CORPO_MAXIMO_DO_PEDIDO = 64 * 1024
PEDIDOS_POR_JANELA = 60
JANELA_DE_PEDIDOS = 10 * 60
ENTRADAS_ERRADAS_POR_JANELA = 10
JANELA_DE_ENTRADAS = 15 * 60


def _preparar_banco(config: Configuracao) -> sessionmaker[Session]:
    migrar(config.banco)
    sessoes = criar_sessoes(config.banco)
    with sessoes() as sessao:
        semear(sessao, config.dados / "fotos")
    return sessoes


def criar_app(config: Configuracao) -> FastAPI:
    sessoes = _preparar_banco(config)
    app = FastAPI(title="HF Parfum")
    app.state.config = config
    app.state.sessoes = sessoes
    perfumes = RepositorioPerfumesSQL(sessoes)
    app.state.servico_catalogo = ServicoCatalogo(perfumes, config.originais)
    app.state.servico_catalogo.publico()  # guarda a primeira cópia boa
    app.state.servico_pedidos = ServicoPedidos(RepositorioPedidosSQL(sessoes), perfumes)
    painel_de_pedidos = RepositorioPainelPedidosSQL(sessoes)
    app.state.servico_painel_pedidos = ServicoPainelPedidos(painel_de_pedidos)
    app.state.limite_de_pedidos = LimitePorJanela(PEDIDOS_POR_JANELA, JANELA_DE_PEDIDOS)
    app.state.servico_acesso = montar_servico_acesso(config, sessoes)
    app.state.limite_de_entradas = LimitePorJanela(ENTRADAS_ERRADAS_POR_JANELA, JANELA_DE_ENTRADAS)
    app.add_middleware(LimiteDeCorpo, caminho="/api/pedidos", maximo=CORPO_MAXIMO_DO_PEDIDO)
    registrar_erros(app)
    app.include_router(rotas)
    app.include_router(portaria)
    app.include_router(painel)
    if config.originais:
        app.mount(ENDERECO_DAS_FOTOS, fotos_estaticas(config.dados / "fotos"), name="fotos")
    return app


def criar_app_do_ambiente() -> FastAPI:
    """Entrada do servidor: `uvicorn --factory hf.app:criar_app_do_ambiente`."""
    return criar_app(ler_configuracao())
