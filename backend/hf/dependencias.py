"""Entrega às rotas os casos de uso montados por `criar_app`."""

from typing import Annotated, cast

from fastapi import Depends, Request

from hf.api.limites import LimitePorJanela, endereco_do_visitante
from hf.config import Configuracao
from hf.dados.base import banco_responde
from hf.dominio.erros import BancoIndisponivel, ErroDeNegocio
from hf.servicos.catalogo import ServicoCatalogo
from hf.servicos.pedidos import ServicoPedidos


def obter_config(request: Request) -> Configuracao:
    return cast(Configuracao, request.app.state.config)


def obter_servico_catalogo(request: Request) -> ServicoCatalogo:
    return cast(ServicoCatalogo, request.app.state.servico_catalogo)


def obter_servico_pedidos(request: Request) -> ServicoPedidos:
    return cast(ServicoPedidos, request.app.state.servico_pedidos)


def obter_limite_de_pedidos(request: Request) -> LimitePorJanela:
    return cast(LimitePorJanela, request.app.state.limite_de_pedidos)


def limitar_pedidos(
    request: Request,
    config: Annotated[Configuracao, Depends(obter_config)],
    limite: Annotated[LimitePorJanela, Depends(obter_limite_de_pedidos)],
) -> None:
    if not limite.registrar(endereco_do_visitante(request, config)):
        raise ErroDeNegocio(
            "Muitos pedidos em pouco tempo. Espere alguns minutos e tente de novo.", status=429
        )


def verificar_banco(request: Request) -> None:
    if not banco_responde(request.app.state.sessoes):
        raise BancoIndisponivel
