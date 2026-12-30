"""Entrar, sair e trocar a senha."""

from collections.abc import Callable
from typing import Annotated

from fastapi import APIRouter, Depends, Response
from pydantic import BaseModel

from hf.config import Configuracao
from hf.controle.dependencias import limitar_entradas, obter_config, obter_servico_acesso
from hf.controle.painel.protecao import COOKIE_DA_SESSAO, exige_sessao
from hf.modelo.servicos.acesso import DURACAO_DA_SESSAO, ServicoAcesso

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
    zerar_tentativas: Annotated[Callable[[], None], Depends(limitar_entradas)],
    servico: Annotated[ServicoAcesso, Depends(obter_servico_acesso)],
    config: Annotated[Configuracao, Depends(obter_config)],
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
def sair(
    resposta: Response,
    token: Annotated[str, Depends(exige_sessao)],
    servico: Annotated[ServicoAcesso, Depends(obter_servico_acesso)],
    config: Annotated[Configuracao, Depends(obter_config)],
) -> None:
    servico.sair(token)
    resposta.delete_cookie(COOKIE_DA_SESSAO, httponly=True, samesite="lax", secure=config.producao)


@rotas.get("/eu")
def eu() -> dict[str, bool]:
    return {"ok": True}


@rotas.post("/senha", status_code=204)
def trocar_senha(
    troca: TrocaDeSenha,
    token: Annotated[str, Depends(exige_sessao)],
    zerar_tentativas: Annotated[Callable[[], None], Depends(limitar_entradas)],
    servico: Annotated[ServicoAcesso, Depends(obter_servico_acesso)],
) -> None:
    servico.trocar_senha(token, troca.atual, troca.nova)
    zerar_tentativas()
