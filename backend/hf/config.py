"""Configuração lida do ambiente."""

import re
from ipaddress import IPv4Network, IPv6Network, ip_network
from pathlib import Path
from typing import Self
from urllib.parse import urlsplit

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

TAMANHO_MINIMO_DA_CHAVE = 32
ENDERECOS_DA_PROPRIA_MAQUINA = ("localhost", "127.0.0.1")
NUMERO_DO_WHATSAPP = re.compile(r"[0-9]{10,15}")
# Esquema, nome e porta. Só a barra final é tolerada; caminho, consulta e espaço, não.
SO_A_ORIGEM = re.compile(r"https?://[^/?#@\s]+/?")


def _endereco_publico_valido(endereco: str) -> bool:
    """Só a origem. Sem https, só na própria máquina."""
    if not SO_A_ORIGEM.fullmatch(endereco):
        return False
    try:
        partes = urlsplit(endereco)
        _ = partes.port  # acusa porta que não é número
    except ValueError:
        return False
    if partes.scheme == "https":
        return bool(partes.hostname)
    return partes.scheme == "http" and partes.hostname in ENDERECOS_DA_PROPRIA_MAQUINA


def _ler_redes(lista: str) -> tuple[IPv4Network | IPv6Network, ...]:
    itens = (item.strip() for item in lista.split(","))
    return tuple(ip_network(item, strict=False) for item in itens if item)


class Configuracao(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="HF_", hide_input_in_errors=True)

    producao: bool = False
    banco: str = "sqlite:///dados/hf.db"
    dados: Path = Path("dados")
    whatsapp: str = ""
    chave: str = ""
    originais: bool = True
    url_publica: str = "http://localhost:8000"
    proxies_confiaveis: str = ""
    frontend: Path | None = None

    @property
    def pasta_das_fotos(self) -> Path:
        return self.dados / "fotos"

    @property
    def pasta_das_copias(self) -> Path:
        return self.dados / "copias"

    @property
    def redes_confiaveis(self) -> tuple[IPv4Network | IPv6Network, ...]:
        return _ler_redes(self.proxies_confiaveis)

    @field_validator("proxies_confiaveis")
    @classmethod
    def _conferir_proxies(cls, lista: str) -> str:
        _ler_redes(lista)
        return lista

    @model_validator(mode="after")
    def _exigir_em_producao(self) -> Self:
        if not self.producao:
            return self
        if not NUMERO_DO_WHATSAPP.fullmatch(self.whatsapp):
            raise ValueError("Em produção, HF_WHATSAPP precisa de 10 a 15 dígitos, sem mais nada.")
        if len(self.chave.strip()) < TAMANHO_MINIMO_DA_CHAVE:
            raise ValueError(f"Em produção, HF_CHAVE precisa de {TAMANHO_MINIMO_DA_CHAVE} letras.")
        # O padrão aponta para a própria máquina: em produção o endereço tem de ser dito.
        informada = "url_publica" in self.model_fields_set
        if not informada or not _endereco_publico_valido(self.url_publica):
            raise ValueError(
                "Em produção, defina HF_URL_PUBLICA com o endereço do site, sem caminho, "
                "como https://loja.com.br. Sem https, só em localhost ou 127.0.0.1."
            )
        return self


def ler_configuracao() -> Configuracao:
    return Configuracao()
