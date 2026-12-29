"""Senha do dono e sessões do painel."""

import hashlib
import hmac
import secrets
import threading
from collections.abc import Callable
from datetime import UTC, datetime, timedelta
from typing import Protocol

from argon2 import PasswordHasher
from argon2.exceptions import VerificationError

from hf.dominio.erros import ErroDeNegocio

DURACAO_DA_SESSAO = timedelta(days=30)
SENHA_MINIMA = 10
SENHA_MAXIMA = 200

_SENHAS = PasswordHasher()
# Cada conta do argon2 ocupa 64 MiB.
_VAGAS_DO_ARGON = threading.BoundedSemaphore(2)
# Sem conta, a conferência gasta o mesmo trabalho de uma senha errada.
_HASH_SEM_CONTA = _SENHAS.hash(secrets.token_urlsafe(32))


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


def _agora() -> datetime:
    return datetime.now(UTC)


def _em_bytes(senha: str) -> bytes:
    # O JSON aceita meio par substituto, que o UTF-8 comum recusa com exceção.
    return senha.encode("utf-8", "surrogatepass")


def _legivel(senha: str) -> bool:
    return not any("\ud800" <= letra <= "\udfff" for letra in senha)


def _confere(senha_hash: str, senha: str) -> bool:
    try:
        with _VAGAS_DO_ARGON:
            return _SENHAS.verify(senha_hash, _em_bytes(senha))
    except VerificationError:
        return False


def _gerar_hash(senha: str) -> str:
    if not SENHA_MINIMA <= len(senha) <= SENHA_MAXIMA:
        raise ErroDeNegocio(
            f"A senha precisa ter entre {SENHA_MINIMA} e {SENHA_MAXIMA} caracteres.", campo="nova"
        )
    if not _legivel(senha):
        raise ErroDeNegocio("A senha tem um caractere que não dá para ler.", campo="nova")
    with _VAGAS_DO_ARGON:
        return _SENHAS.hash(senha)


def _senha_errada() -> ErroDeNegocio:
    return ErroDeNegocio("Senha errada.", campo="senha", status=401)


def _atual_nao_confere() -> ErroDeNegocio:
    return ErroDeNegocio("A senha atual não confere.", campo="atual")


class ServicoAcesso:
    def __init__(
        self, contas: RepositorioContas, chave: str, relogio: Callable[[], datetime] = _agora
    ) -> None:
        self._contas = contas
        self._chave = chave.encode()
        self._relogio = relogio

    def definir_senha(self, senha: str) -> None:
        """Cria a conta ou troca a senha, e encerra todas as sessões."""
        self._contas.gravar_senha(_gerar_hash(senha))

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
        if not self._contas.trocar_senha(verificada, _gerar_hash(nova), self._resumo(token)):
            raise _atual_nao_confere()

    def _hash_que_confere(self, senha: str) -> str | None:
        guardado = self._contas.senha_hash()
        confere = _confere(guardado or _HASH_SEM_CONTA, senha)
        return guardado if confere else None

    def _resumo(self, token: str) -> str:
        return hmac.new(self._chave, token.encode(), hashlib.sha256).hexdigest()
