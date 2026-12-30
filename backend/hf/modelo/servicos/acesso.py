"""Entrada do dono e sessões do painel."""

import hashlib
import hmac
import secrets
from datetime import datetime, timedelta
from typing import Protocol

from hf.modelo.dominio.erros import CredencialRecusada, ErroDeNegocio
from hf.modelo.dominio.periodo import Relogio, agora
from hf.modelo.servicos.senhas import confere, gerar_hash

DURACAO_DA_SESSAO = timedelta(days=30)


class RepositorioContas(Protocol):
    def senha_hash(self) -> str | None: ...

    def gravar_senha(self, senha_hash: str) -> None: ...

    def trocar_senha(self, senha_verificada: str, senha_hash: str, manter: str) -> bool: ...

    def criar_sessao(
        self, token_hash: str, senha_verificada: str, criada_em: datetime, expira_em: datetime
    ) -> bool: ...

    def expiracao_de(self, token_hash: str) -> datetime | None: ...

    def apagar_sessao(self, token_hash: str) -> None: ...

    def apagar_vencidas(self, agora: datetime) -> None: ...


def _senha_errada() -> CredencialRecusada:
    return CredencialRecusada("Senha errada.", campo="senha")


def _atual_nao_confere() -> ErroDeNegocio:
    return ErroDeNegocio("A senha atual não confere.", campo="atual")


class ServicoAcesso:
    def __init__(self, contas: RepositorioContas, chave: str, relogio: Relogio = agora) -> None:
        self._contas = contas
        self._chave = chave.encode()
        self._relogio = relogio

    def definir_senha(self, senha: str) -> None:
        """Cria a conta ou troca a senha, e encerra todas as sessões."""
        self._contas.gravar_senha(gerar_hash(senha))

    def entrar(self, senha: str) -> str:
        """Devolve o token da sessão nova. O banco só guarda o HMAC dele."""
        verificada = self._hash_que_confere(senha)
        if verificada is None:
            raise _senha_errada()
        agora = self._relogio()
        self._contas.apagar_vencidas(agora)
        token = secrets.token_urlsafe(32)
        expira_em = agora + DURACAO_DA_SESSAO
        if not self._contas.criar_sessao(self._resumo(token), verificada, agora, expira_em):
            raise _senha_errada()
        return token

    def conferir(self, token: str) -> bool:
        expira_em = self._contas.expiracao_de(self._resumo(token))
        return expira_em is not None and self._relogio() < expira_em

    def sair(self, token: str) -> None:
        self._contas.apagar_sessao(self._resumo(token))

    def trocar_senha(self, token: str, atual: str, nova: str) -> None:
        """A sessão que pediu a troca continua; as outras caem."""
        verificada = self._hash_que_confere(atual)
        if verificada is None:
            raise _atual_nao_confere()
        if not self._contas.trocar_senha(verificada, gerar_hash(nova), self._resumo(token)):
            raise _atual_nao_confere()

    def _hash_que_confere(self, senha: str) -> str | None:
        guardado = self._contas.senha_hash()
        return guardado if confere(guardado, senha) else None

    def _resumo(self, token: str) -> str:
        return hmac.new(self._chave, token.encode(), hashlib.sha256).hexdigest()
