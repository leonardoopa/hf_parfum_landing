"""Regras dos textos que as pessoas escrevem, e recusas que explicam o motivo."""

import unicodedata

from pydantic_core import PydanticCustomError

# Marca as recusas cuja frase pode ir para a tela como está.
PARA_A_PESSOA = "para_a_pessoa"
INVISIVEIS = ("Cc", "Cf")  # controle e formatação, no Unicode
QUEBRAS_DE_LINHA = "\r\n"
SEM_INVISIVEIS = "Tire os caracteres invisíveis deste texto."


def recusa(mensagem: str) -> PydanticCustomError:
    return PydanticCustomError(PARA_A_PESSOA, mensagem)


def gravavel(texto: str) -> str:
    """Metade solta de um par UTF-16 passa pelo JSON, mas não entra no banco."""
    texto.encode()
    return texto


def _recusar_invisiveis(texto: str, permitidos: str = "") -> str:
    if any(c not in permitidos and unicodedata.category(c) in INVISIVEIS for c in texto):
        raise recusa(SEM_INVISIVEIS)
    return texto


def so_visiveis(texto: str) -> str:
    return _recusar_invisiveis(texto)


def visiveis_em_linhas(texto: str) -> str:
    return _recusar_invisiveis(texto, QUEBRAS_DE_LINHA)
