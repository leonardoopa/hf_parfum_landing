"""Resumo de um período."""

from datetime import date
from typing import Protocol

from hf.modelo.dominio.periodo import Periodo, Relogio, agora, hoje, mes_de, periodo_entre
from hf.modelo.dominio.resumo import MAIS_VENDIDOS_MOSTRADOS, Resumo


class RepositorioResumo(Protocol):
    def resumir(self, periodo: Periodo, limite_de_mais_vendidos: int) -> Resumo: ...


class ServicoResumo:
    def __init__(self, repo: RepositorioResumo, relogio: Relogio = agora) -> None:
        self._repo = repo
        self._relogio = relogio

    def resumir(self, de: date | None, ate: date | None) -> Resumo:
        """Sem datas, vale o mês corrente em São Paulo."""
        periodo = periodo_entre(de, ate) or mes_de(hoje(self._relogio()))
        return self._repo.resumir(periodo, MAIS_VENDIDOS_MOSTRADOS)
