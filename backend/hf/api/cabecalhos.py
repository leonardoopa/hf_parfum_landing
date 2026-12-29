"""Cabeçalhos de segurança de todas as respostas."""

from starlette.datastructures import MutableHeaders
from starlette.types import ASGIApp, Message, Receive, Scope, Send

POLITICA_DE_CONTEUDO = "; ".join(
    (
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self'",
        "img-src 'self' data: blob:",
        "connect-src 'self'",
        "font-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'none'",
    )
)


CABECALHOS_FIXOS = {
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
}
# Para as respostas que saem por fora dos intermediários, como a do erro inesperado.
TODOS_OS_CABECALHOS = CABECALHOS_FIXOS | {"Content-Security-Policy": POLITICA_DE_CONTEUDO}


class CabecalhosDeSeguranca:
    """`sem_politica`: caminhos com scripts de fora, como a documentação em desenvolvimento."""

    def __init__(self, app: ASGIApp, sem_politica: tuple[str, ...] = ()) -> None:
        self._app = app
        self._sem_politica = sem_politica

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self._app(scope, receive, send)
            return

        async def enviar(mensagem: Message) -> None:
            if mensagem["type"] == "http.response.start":
                self._acrescentar(MutableHeaders(scope=mensagem), scope["path"])
            await send(mensagem)

        await self._app(scope, receive, enviar)

    def _acrescentar(self, cabecalhos: MutableHeaders, caminho: str) -> None:
        cabecalhos.update(CABECALHOS_FIXOS)
        if caminho not in self._sem_politica:
            cabecalhos["Content-Security-Policy"] = POLITICA_DE_CONTEUDO
