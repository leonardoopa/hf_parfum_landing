"""Entrega às rotas os casos de uso montados por `criar_app`."""

import secrets
from collections.abc import Callable
from functools import partial
from typing import Annotated, cast

from fastapi import Depends, Request
from sqlalchemy.orm import Session, sessionmaker

from hf.config import Configuracao
from hf.controle.erros import TentativasDemais
from hf.controle.limites import LimitePorJanela, endereco_do_visitante
from hf.modelo.dados.base import banco_responde
from hf.modelo.dados.repositorios.contas import RepositorioContasSQL
from hf.modelo.dados.repositorios.perfumes import RepositorioPainelPerfumesSQL
from hf.modelo.dominio.erros import BancoIndisponivel
from hf.modelo.servicos.acesso import ServicoAcesso
from hf.modelo.servicos.catalogo import ServicoCatalogo
from hf.modelo.servicos.fotos import GuardaDeFotos
from hf.modelo.servicos.pedidos import ServicoPainelPedidos, ServicoPedidos
from hf.modelo.servicos.perfumes import ServicoPerfumes
from hf.modelo.servicos.resumo import ServicoResumo
from hf.modelo.servicos.vendas import ServicoVendas


def montar_servico_acesso(config: Configuracao, sessoes: sessionmaker[Session]) -> ServicoAcesso:
    # Sem HF_CHAVE (só fora de produção) a chave vale até o servidor reiniciar.
    chave = config.chave or secrets.token_urlsafe(32)
    return ServicoAcesso(RepositorioContasSQL(sessoes), chave)


def montar_servico_perfumes(
    config: Configuracao, sessoes: sessionmaker[Session]
) -> ServicoPerfumes:
    fotos = GuardaDeFotos(config.dados / "fotos")
    return ServicoPerfumes(RepositorioPainelPerfumesSQL(sessoes), fotos, config.originais)


def obter_config(request: Request) -> Configuracao:
    return cast(Configuracao, request.app.state.config)


def obter_servico_catalogo(request: Request) -> ServicoCatalogo:
    return cast(ServicoCatalogo, request.app.state.servico_catalogo)


def obter_servico_pedidos(request: Request) -> ServicoPedidos:
    return cast(ServicoPedidos, request.app.state.servico_pedidos)


def obter_servico_painel_pedidos(request: Request) -> ServicoPainelPedidos:
    return cast(ServicoPainelPedidos, request.app.state.servico_painel_pedidos)


def obter_servico_vendas(request: Request) -> ServicoVendas:
    return cast(ServicoVendas, request.app.state.servico_vendas)


def obter_servico_resumo(request: Request) -> ServicoResumo:
    return cast(ServicoResumo, request.app.state.servico_resumo)


def obter_servico_perfumes(request: Request) -> ServicoPerfumes:
    return cast(ServicoPerfumes, request.app.state.servico_perfumes)


def obter_limite_de_pedidos(request: Request) -> LimitePorJanela:
    return cast(LimitePorJanela, request.app.state.limite_de_pedidos)


def limitar_pedidos(
    request: Request,
    config: Annotated[Configuracao, Depends(obter_config)],
    limite: Annotated[LimitePorJanela, Depends(obter_limite_de_pedidos)],
) -> None:
    if not limite.registrar(endereco_do_visitante(request, config)):
        raise TentativasDemais(
            "Muitos pedidos em pouco tempo. Espere alguns minutos e tente de novo."
        )


def obter_servico_acesso(request: Request) -> ServicoAcesso:
    return cast(ServicoAcesso, request.app.state.servico_acesso)


def obter_limite_de_entradas(request: Request) -> LimitePorJanela:
    return cast(LimitePorJanela, request.app.state.limite_de_entradas)


def limitar_entradas(
    request: Request,
    config: Annotated[Configuracao, Depends(obter_config)],
    limite: Annotated[LimitePorJanela, Depends(obter_limite_de_entradas)],
) -> Callable[[], None]:
    """Conta a tentativa antes de conferir a senha. Devolve como zerar, para quando acertar."""
    visitante = endereco_do_visitante(request, config)
    if not limite.registrar(visitante):
        raise TentativasDemais("Muitas tentativas. Espere 15 minutos e tente de novo.")
    return partial(limite.limpar, visitante)


def verificar_banco(request: Request) -> None:
    if not banco_responde(request.app.state.sessoes):
        raise BancoIndisponivel
