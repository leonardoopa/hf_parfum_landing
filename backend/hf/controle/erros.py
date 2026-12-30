"""Que código HTTP sai para cada falha. A frase e o formato ficam em `visao.erros`."""

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

from hf.controle.intermediarios.cabecalhos import TODOS_OS_CABECALHOS
from hf.modelo.dominio.erros import (
    BancoIndisponivel,
    Conflito,
    CredencialRecusada,
    ErroDeNegocio,
    GrandeDemais,
    NaoEncontrado,
)
from hf.visao.erros import (
    MENSAGEM_BANCO,
    MENSAGEM_GENERICA,
    MENSAGENS_HTTP,
    resposta_de_erro,
    resposta_de_validacao,
)


class OrigemRecusada(ErroDeNegocio):
    """Quem pediu não é uma página deste site."""


class TentativasDemais(ErroDeNegocio):
    """O visitante passou da cota."""


# Uma recusa nova entra aqui, e nada mais muda. A que não está na lista sai com 422.
STATUS: dict[type[ErroDeNegocio], int] = {
    CredencialRecusada: 401,
    OrigemRecusada: 403,
    NaoEncontrado: 404,
    Conflito: 409,
    GrandeDemais: 413,
    TentativasDemais: 429,
}


def _status_de(erro: ErroDeNegocio) -> int:
    return next((status for tipo, status in STATUS.items() if isinstance(erro, tipo)), 422)


async def _de_negocio(_: Request, erro: ErroDeNegocio) -> JSONResponse:
    return resposta_de_erro(_status_de(erro), erro.mensagem, erro.campo)


async def _de_validacao(_: Request, erro: RequestValidationError) -> JSONResponse:
    return resposta_de_validacao(erro.errors())


async def responder_erro_http(_: Request, erro: HTTPException) -> JSONResponse:
    mensagem = MENSAGENS_HTTP.get(erro.status_code, MENSAGEM_GENERICA)
    return resposta_de_erro(erro.status_code, mensagem, cabecalhos=erro.headers)


async def _sem_banco(_: Request, __: BancoIndisponivel) -> JSONResponse:
    return resposta_de_erro(503, MENSAGEM_BANCO)


async def _inesperado(_: Request, __: Exception) -> JSONResponse:
    # O Starlette relança a exceção depois desta resposta, e o servidor registra o traceback.
    return resposta_de_erro(500, MENSAGEM_GENERICA, cabecalhos=TODOS_OS_CABECALHOS)


def registrar_erros(app: FastAPI) -> None:
    app.exception_handler(ErroDeNegocio)(_de_negocio)
    app.exception_handler(RequestValidationError)(_de_validacao)
    app.exception_handler(HTTPException)(responder_erro_http)
    app.exception_handler(BancoIndisponivel)(_sem_banco)
    app.exception_handler(Exception)(_inesperado)
