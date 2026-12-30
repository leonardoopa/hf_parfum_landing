"""Dias civis de São Paulo."""

from calendar import monthrange
from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, date, datetime
from zoneinfo import ZoneInfo

from hf.modelo.dominio.erros import ErroDeNegocio

FUSO = ZoneInfo("America/Sao_Paulo")
Relogio = Callable[[], datetime]


def agora() -> datetime:
    return datetime.now(UTC)


@dataclass(frozen=True)
class Periodo:
    """De um dia a outro, os dois incluídos."""

    de: date
    ate: date

    def __post_init__(self) -> None:
        if self.de > self.ate:
            raise ErroDeNegocio("A data inicial vem depois da final.", campo="de")


def hoje(agora: datetime) -> date:
    return agora.astimezone(FUSO).date()


def mes_de(dia: date) -> Periodo:
    ultimo = monthrange(dia.year, dia.month)[1]
    return Periodo(dia.replace(day=1), dia.replace(day=ultimo))


def periodo_entre(de: date | None, ate: date | None) -> Periodo | None:
    """Sem nenhuma ponta não há período. Com uma só, a outra fica aberta."""
    if de is None and ate is None:
        return None
    return Periodo(de or date.min, ate or date.max)
