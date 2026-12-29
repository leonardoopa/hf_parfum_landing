"""Proteção das rotas abertas: tamanho do corpo e repetição por endereço."""

import re
import time
from collections import deque
from collections.abc import Callable, Sequence
from dataclasses import dataclass
from ipaddress import IPv4Address, IPv6Address, ip_address
from threading import Lock

from fastapi import Request
from fastapi.responses import JSONResponse
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from hf.config import Configuracao

Endereco = IPv4Address | IPv6Address


class LimitePorJanela:
    """Até `maximo` registros por chave a cada `segundos`. Fica só na memória."""

    def __init__(
        self, maximo: int, segundos: int, relogio: Callable[[], float] = time.monotonic
    ) -> None:
        self._maximo = maximo
        self._segundos = segundos
        self._relogio = relogio
        self._marcas: dict[str, deque[float]] = {}
        self._proxima_faxina = relogio() + segundos
        self._trava = Lock()

    def __len__(self) -> int:
        return len(self._marcas)

    def registrar(self, chave: str) -> bool:
        """Falso quando a chave já gastou a cota da janela."""
        with self._trava:
            agora = self._relogio()
            corte = agora - self._segundos
            self._apagar_vencidas(agora, corte)
            marcas = self._marcas.setdefault(chave, deque())
            while marcas and marcas[0] <= corte:
                marcas.popleft()
            if len(marcas) >= self._maximo:
                return False
            marcas.append(agora)
            return True

    def limpar(self, chave: str) -> None:
        with self._trava:
            self._marcas.pop(chave, None)

    def _apagar_vencidas(self, agora: float, corte: float) -> None:
        """Uma vez por janela, para a memória não crescer sem fim."""
        if agora < self._proxima_faxina:
            return
        self._marcas = {c: m for c, m in self._marcas.items() if m[-1] > corte}
        self._proxima_faxina = agora + self._segundos


def _ler_endereco(texto: str) -> Endereco | None:
    try:
        endereco = ip_address(texto.strip())
    except ValueError:
        return None
    if isinstance(endereco, IPv6Address) and endereco.ipv4_mapped:
        return endereco.ipv4_mapped
    return endereco


def _confiavel(endereco: Endereco, config: Configuracao) -> bool:
    return any(endereco in rede for rede in config.redes_confiaveis)


def endereco_do_visitante(request: Request, config: Configuracao) -> str:
    """`X-Forwarded-For` só vale quando quem conectou é um proxy confiável.

    A leitura é da direita para a esquerda, porque o começo da lista o visitante escreve.
    """
    par = request.client.host if request.client else ""
    conexao = _ler_endereco(par)
    if conexao is None or not _confiavel(conexao, config):
        return par
    cadeia = ",".join(request.headers.getlist("x-forwarded-for")).split(",")
    for texto in reversed(cadeia):
        endereco = _ler_endereco(texto)
        if endereco is None:
            break
        if not _confiavel(endereco, config):
            return str(endereco)
    return par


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
            recusa = JSONResponse({"erro": regra.erro, "campo": None}, status_code=413)
            await recusa(scope, receive, send)
            return
        await self._app(scope, _devolver(corpo, receive), send)

    def _regra_para(self, scope: Scope) -> RegraDeCorpo | None:
        if scope["type"] != "http":
            return None
        return next((r for r in self._regras if re.fullmatch(r.caminho, scope["path"])), None)
