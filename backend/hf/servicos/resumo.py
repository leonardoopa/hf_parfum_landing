"""Resumo de um período."""

from collections.abc import Callable
from datetime import UTC, date, datetime
from typing import Protocol

from hf.dominio.periodo import Periodo, hoje, mes_de, periodo_entre
from hf.dominio.resumo import MAIS_VENDIDOS_MOSTRADOS, Resumo


class RepositorioResumo(Protocol):
    def resumir(self, periodo: Periodo, limite_de_mais_vendidos: int) -> Resumo: ...


def _agora() -> datetime:
    return datetime.now(UTC)


class ServicoResumo:
    def __init__(self, repo: RepositorioResumo, relogio: Callable[[], datetime] = _agora) -> None:
        self._repo = repo
        self._relogio = relogio

    def resumir(self, de: date | None, ate: date | None) -> Resumo:
        """Sem datas, vale o mês corrente em São Paulo."""
        periodo = periodo_entre(de, ate) or mes_de(hoje(self._relogio()))
        return self._repo.resumir(periodo, MAIS_VENDIDOS_MOSTRADOS)
