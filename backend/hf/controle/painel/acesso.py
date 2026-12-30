"""Entrar, sair e trocar a senha."""

from fastapi import APIRouter, Response
from pydantic import BaseModel

from hf.controle.cotas import ZerarTentativas
from hf.controle.dependencias import Acesso, Config
from hf.controle.painel.protecao import COOKIE_DA_SESSAO, Sessao
from hf.modelo.servicos.acesso import DURACAO_DA_SESSAO

# `porta` é a única parte do painel aberta a quem não tem sessão.
porta = APIRouter()
rotas = APIRouter()


class Entrada(BaseModel):
    senha: str


class TrocaDeSenha(BaseModel):
    atual: str
    nova: str


@porta.post("/entrar", status_code=204)
def entrar(
    entrada: Entrada,
    resposta: Response,
    zerar_tentativas: ZerarTentativas,
    servico: Acesso,
    config: Config,
) -> None:
    token = servico.entrar(entrada.senha)
    zerar_tentativas()
    resposta.set_cookie(
        COOKIE_DA_SESSAO,
        token,
        max_age=int(DURACAO_DA_SESSAO.total_seconds()),
        httponly=True,
        samesite="lax",
        secure=config.producao,
    )


@rotas.post("/sair", status_code=204)
def sair(resposta: Response, token: Sessao, servico: Acesso, config: Config) -> None:
    servico.sair(token)
    resposta.delete_cookie(COOKIE_DA_SESSAO, httponly=True, samesite="lax", secure=config.producao)


@rotas.get("/eu")
def eu() -> dict[str, bool]:
    return {"ok": True}


@rotas.post("/senha", status_code=204)
def trocar_senha(
    troca: TrocaDeSenha, token: Sessao, zerar_tentativas: ZerarTentativas, servico: Acesso
) -> None:
    servico.trocar_senha(token, troca.atual, troca.nova)
    zerar_tentativas()
