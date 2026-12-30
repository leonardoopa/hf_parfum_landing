"""De que endereço veio o pedido, mesmo atrás de um proxy."""

from ipaddress import IPv4Address, IPv6Address, ip_address

from fastapi import Request

from hf.config import Configuracao

Endereco = IPv4Address | IPv6Address


def _ler_endereco(texto: str) -> Endereco | None:
    try:
        endereco = ip_address(texto.strip())
    except ValueError:
        return None
    if isinstance(endereco, IPv6Address) and endereco.ipv4_mapped:
        return endereco.ipv4_mapped
    return endereco


def _confiavel(endereco: Endereco, config: Configuracao) -> bool:
    return any(endereco in rede for rede in config.redes_confiaveis)


def endereco_do_visitante(request: Request, config: Configuracao) -> str:
    """`X-Forwarded-For` só vale quando quem conectou é um proxy confiável.

    A leitura é da direita para a esquerda, porque o começo da lista o visitante escreve.
    """
    par = request.client.host if request.client else ""
    conexao = _ler_endereco(par)
    if conexao is None or not _confiavel(conexao, config):
        return par
    cadeia = ",".join(request.headers.getlist("x-forwarded-for")).split(",")
    for texto in reversed(cadeia):
        endereco = _ler_endereco(texto)
        if endereco is None:
            break
        if not _confiavel(endereco, config):
            return str(endereco)
    return par
