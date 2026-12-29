"""Entrega às rotas os casos de uso montados por `criar_app`."""

from typing import cast

from fastapi import Request

from hf.config import Configuracao
from hf.dados.base import banco_responde
from hf.dominio.erros import BancoIndisponivel
from hf.servicos.catalogo import ServicoCatalogo


def obter_config(request: Request) -> Configuracao:
    return cast(Configuracao, request.app.state.config)


def obter_servico_catalogo(request: Request) -> ServicoCatalogo:
    return cast(ServicoCatalogo, request.app.state.servico_catalogo)


def verificar_banco(request: Request) -> None:
    if not banco_responde(request.app.state.sessoes):
        raise BancoIndisponivel
