"""Cotas por visitante nas rotas em que insistir faz mal: enviar pedido e acertar a senha."""

from collections.abc import Callable
from dataclasses import dataclass, field
from functools import partial
from typing import Annotated

from fastapi import Depends, Request

from hf.controle.dependencias import Config
from hf.controle.erros import TentativasDemais
from hf.controle.janela import LimitePorJanela
from hf.controle.visitante import endereco_do_visitante

PEDIDOS_POR_JANELA = 60
JANELA_DE_PEDIDOS = 10 * 60
ENTRADAS_ERRADAS_POR_JANELA = 10
JANELA_DE_ENTRADAS = 15 * 60


def _cota_de_pedidos() -> LimitePorJanela:
    return LimitePorJanela(PEDIDOS_POR_JANELA, JANELA_DE_PEDIDOS)


def _cota_de_entradas() -> LimitePorJanela:
    return LimitePorJanela(ENTRADAS_ERRADAS_POR_JANELA, JANELA_DE_ENTRADAS)


@dataclass(frozen=True)
class Cotas:
    """O que cada visitante já gastou. Fica em `app.state.cotas`."""

    pedidos: LimitePorJanela = field(default_factory=_cota_de_pedidos)
    entradas: LimitePorJanela = field(default_factory=_cota_de_entradas)


def limitar_pedidos(request: Request, config: Config) -> None:
    if not request.app.state.cotas.pedidos.registrar(endereco_do_visitante(request, config)):
        raise TentativasDemais(
            "Muitos pedidos em pouco tempo. Espere alguns minutos e tente de novo."
        )


def _limitar_entradas(request: Request, config: Config) -> Callable[[], None]:
    """Conta a tentativa antes de conferir a senha. Devolve como zerar, para quando acertar."""
    cota: LimitePorJanela = request.app.state.cotas.entradas
    visitante = endereco_do_visitante(request, config)
    if not cota.registrar(visitante):
        raise TentativasDemais("Muitas tentativas. Espere 15 minutos e tente de novo.")
    return partial(cota.limpar, visitante)


ZerarTentativas = Annotated[Callable[[], None], Depends(_limitar_entradas)]
