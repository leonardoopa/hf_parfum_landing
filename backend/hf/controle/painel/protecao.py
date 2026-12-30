"""O que todo pedido ao painel precisa mostrar: sessão e, nas escritas, a origem do site."""

from typing import Annotated
from urllib.parse import urlsplit

from fastapi import Depends, Request
from fastapi.security import APIKeyCookie

from hf.config import Configuracao
from hf.controle.dependencias import obter_config, obter_servico_acesso
from hf.controle.erros import OrigemRecusada
from hf.modelo.dominio.erros import CredencialRecusada
from hf.modelo.servicos.acesso import ServicoAcesso

COOKIE_DA_SESSAO = "hf_sessao"
METODOS_DE_LEITURA = {"GET", "HEAD", "OPTIONS"}
PORTAS_PADRAO = {"http": 80, "https": 443}
ENDERECOS_DA_PROPRIA_MAQUINA = {"localhost", "127.0.0.1"}

cookie_da_sessao = APIKeyCookie(name=COOKIE_DA_SESSAO, auto_error=False)

Origem = tuple[str, str, int | None]


def _origem(endereco: str) -> Origem | None:
    """`None` sem esquema ou sem servidor: não é origem e não combina com nada."""
    try:
        partes = urlsplit(endereco)
        porta = partes.port or PORTAS_PADRAO.get(partes.scheme)
    except ValueError:
        return None
    if not partes.scheme or not partes.hostname:
        return None
    return partes.scheme, partes.hostname, porta


def _origem_aceita(recebida: str, config: Configuracao) -> bool:
    origem = _origem(recebida)
    if origem is None:
        return False
    if origem == _origem(config.url_publica):
        return True
    # Em desenvolvimento o Vite repassa a API de outra porta.
    esquema, nome, _ = origem
    return not config.producao and esquema == "http" and nome in ENDERECOS_DA_PROPRIA_MAQUINA


def exige_origem(request: Request, config: Annotated[Configuracao, Depends(obter_config)]) -> None:
    if request.method in METODOS_DE_LEITURA:
        return
    if not _origem_aceita(request.headers.get("origin", ""), config):
        raise OrigemRecusada("Este endereço não pode fazer mudanças no painel.")


def exige_sessao(
    servico: Annotated[ServicoAcesso, Depends(obter_servico_acesso)],
    token: Annotated[str | None, Depends(cookie_da_sessao)],
) -> str:
    """Devolve o token da sessão que vale."""
    if token is None or not servico.conferir(token):
        raise CredencialRecusada("Entre com a senha para continuar.")
    return token
