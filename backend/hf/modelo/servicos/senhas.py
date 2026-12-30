"""Guarda e confere a senha com argon2."""

import secrets
import threading

from argon2 import PasswordHasher
from argon2.exceptions import VerificationError

from hf.modelo.dominio.erros import ErroDeNegocio

SENHA_MINIMA = 10
SENHA_MAXIMA = 200

_SENHAS = PasswordHasher()
# Cada conta do argon2 ocupa 64 MiB.
_VAGAS_DO_ARGON = threading.BoundedSemaphore(2)
# Sem conta, a conferência gasta o mesmo trabalho de uma senha errada.
_HASH_SEM_CONTA = _SENHAS.hash(secrets.token_urlsafe(32))


def _em_bytes(senha: str) -> bytes:
    # O JSON aceita meio par substituto, que o UTF-8 comum recusa com exceção.
    return senha.encode("utf-8", "surrogatepass")


def _legivel(senha: str) -> bool:
    return not any("\ud800" <= letra <= "\udfff" for letra in senha)


def confere(senha_hash: str | None, senha: str) -> bool:
    """Sem hash guardado a resposta é sempre não, no mesmo tempo de uma senha errada."""
    try:
        with _VAGAS_DO_ARGON:
            certa = _SENHAS.verify(senha_hash or _HASH_SEM_CONTA, _em_bytes(senha))
    except VerificationError:
        return False
    return certa and senha_hash is not None


def gerar_hash(senha: str) -> str:
    if not SENHA_MINIMA <= len(senha) <= SENHA_MAXIMA:
        raise ErroDeNegocio(
            f"A senha precisa ter entre {SENHA_MINIMA} e {SENHA_MAXIMA} caracteres.", campo="nova"
        )
    if not _legivel(senha):
        raise ErroDeNegocio("A senha tem um caractere que não dá para ler.", campo="nova")
    with _VAGAS_DO_ARGON:
        return _SENHAS.hash(senha)
