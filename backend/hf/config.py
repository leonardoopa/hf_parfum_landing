"""Configuração lida do ambiente."""

from ipaddress import IPv4Network, IPv6Network, ip_network
from pathlib import Path
from typing import Self

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

TAMANHO_MINIMO_DA_CHAVE = 32


def _ler_redes(lista: str) -> tuple[IPv4Network | IPv6Network, ...]:
    itens = (item.strip() for item in lista.split(","))
    return tuple(ip_network(item, strict=False) for item in itens if item)


class Configuracao(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="HF_")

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
        if not self.whatsapp:
            raise ValueError("Em produção, defina HF_WHATSAPP.")
        if len(self.chave) < TAMANHO_MINIMO_DA_CHAVE:
            raise ValueError(f"Em produção, HF_CHAVE precisa de {TAMANHO_MINIMO_DA_CHAVE} letras.")
        return self


def ler_configuracao() -> Configuracao:
    return Configuracao()
