"""Tamanho máximo do que cada rota aceita receber."""

import re
from collections.abc import Sequence
from dataclasses import dataclass

from starlette.types import ASGIApp, Message, Receive, Scope, Send

from hf.visao.erros import resposta_de_erro


async def _ler_ate(receive: Receive, maximo: int) -> bytes | None:
    """O corpo inteiro, ou `None` assim que passar do máximo."""
    corpo = bytearray()
    mais = True
    while mais:
        mensagem = await receive()
        if mensagem["type"] != "http.request":
            break
        corpo += mensagem.get("body", b"")
        if len(corpo) > maximo:
            return None
        mais = mensagem.get("more_body", False)
    return bytes(corpo)


def _devolver(corpo: bytes, receive: Receive) -> Receive:
    """Entrega à rota o corpo já lido e depois segue com a conexão."""
    pendentes: list[Message] = [{"type": "http.request", "body": corpo, "more_body": False}]

    async def receber() -> Message:
        return pendentes.pop() if pendentes else await receive()

    return receber


@dataclass(frozen=True)
class RegraDeCorpo:
    """`caminho` é uma expressão que precisa casar com o caminho inteiro."""

    caminho: str
    maximo: int
    erro: str = "O que foi enviado é grande demais."


# Vale a primeira regra que casar.
LIMITES_DE_CORPO = (
    RegraDeCorpo("/api/pedidos", 64 * 1024, "Este pedido é grande demais."),
    # A rota recusa fotos acima de 8 MB; a folga é o envelope do formulário.
    RegraDeCorpo("/api/painel/perfumes/[^/]+/foto", 9 * 1024 * 1024, "Esta foto é grande demais."),
    RegraDeCorpo("/api/painel/.*", 256 * 1024),
)


class LimiteDeCorpo:
    """Conta os bytes lidos, então vale mesmo sem `Content-Length`."""

    def __init__(self, app: ASGIApp, regras: Sequence[RegraDeCorpo]) -> None:
        self._app = app
        self._regras = regras

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        regra = self._regra_para(scope)
        if regra is None:
            await self._app(scope, receive, send)
            return
        corpo = await _ler_ate(receive, regra.maximo)
        if corpo is None:
            recusa = resposta_de_erro(413, regra.erro)
            await recusa(scope, receive, send)
            return
        await self._app(scope, _devolver(corpo, receive), send)

    def _regra_para(self, scope: Scope) -> RegraDeCorpo | None:
        if scope["type"] != "http":
            return None
        return next((r for r in self._regras if re.fullmatch(r.caminho, scope["path"])), None)
