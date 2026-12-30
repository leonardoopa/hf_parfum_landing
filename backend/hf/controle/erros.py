"""Todo erro sai no formato do contrato: {"erro": ..., "campo": ...}."""

from collections.abc import Mapping, Sequence
from typing import Any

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
from hf.visao.esquemas.texto import PARA_A_PESSOA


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
MENSAGENS_HTTP = {
    404: "Não encontramos o que você procura.",
    405: "Ação não permitida neste endereço.",
}
MENSAGEM_GENERICA = "Não foi possível concluir. Tente de novo."
MENSAGEM_BANCO = "Estamos fora do ar por um instante. Tente de novo em alguns minutos."


def _resposta(
    status: int,
    erro: str,
    campo: str | None = None,
    cabecalhos: Mapping[str, str] | None = None,
) -> JSONResponse:
    return JSONResponse({"erro": erro, "campo": campo}, status_code=status, headers=cabecalhos)


def _campo(local: Sequence[Any]) -> str | None:
    nomes = [parte for parte in local[1:] if isinstance(parte, str)]
    return nomes[-1] if nomes else None


def _mensagem_de_validacao(tipo: str) -> str:
    if tipo == "json_invalid":
        return "Não foi possível ler o que foi enviado."
    if tipo == "missing":
        return "Preencha este campo."
    return "Valor inválido."


def _status_de(erro: ErroDeNegocio) -> int:
    return next((status for tipo, status in STATUS.items() if isinstance(erro, tipo)), 422)


async def _de_negocio(_: Request, erro: ErroDeNegocio) -> JSONResponse:
    return _resposta(_status_de(erro), erro.mensagem, erro.campo)


async def _de_validacao(_: Request, erro: RequestValidationError) -> JSONResponse:
    primeiro = erro.errors()[0]
    campo = _campo(primeiro["loc"])
    tipo = primeiro["type"]
    mensagem = primeiro["msg"] if tipo == PARA_A_PESSOA else _mensagem_de_validacao(tipo)
    return _resposta(422, mensagem, campo)


async def responder_erro_http(_: Request, erro: HTTPException) -> JSONResponse:
    mensagem = MENSAGENS_HTTP.get(erro.status_code, MENSAGEM_GENERICA)
    return _resposta(erro.status_code, mensagem, cabecalhos=erro.headers)


async def _sem_banco(_: Request, __: BancoIndisponivel) -> JSONResponse:
    return _resposta(503, MENSAGEM_BANCO)


async def _inesperado(_: Request, __: Exception) -> JSONResponse:
    # O Starlette relança a exceção depois desta resposta, e o servidor registra o traceback.
    return _resposta(500, MENSAGEM_GENERICA, cabecalhos=TODOS_OS_CABECALHOS)


def registrar_erros(app: FastAPI) -> None:
    app.exception_handler(ErroDeNegocio)(_de_negocio)
    app.exception_handler(RequestValidationError)(_de_validacao)
    app.exception_handler(HTTPException)(responder_erro_http)
    app.exception_handler(BancoIndisponivel)(_sem_banco)
    app.exception_handler(Exception)(_inesperado)
