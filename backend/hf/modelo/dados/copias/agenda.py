"""Cópia automática enquanto o site está no ar."""

import asyncio
import logging
from collections.abc import AsyncIterator, Callable
from contextlib import asynccontextmanager, suppress
from pathlib import Path

from hf.modelo.dados.copias.copia import copiar_se_preciso
from hf.modelo.dominio.periodo import Relogio, agora

INTERVALO_DE_CONFERENCIA = 60 * 60

registro = logging.getLogger(__name__)


def _tentar_copiar(banco: Path, destino: Path, relogio: Relogio) -> None:
    try:
        copiar_se_preciso(banco, destino, relogio())
    except Exception:  # a cópia nunca pode derrubar o site
        registro.exception("Não foi possível copiar o banco.")


async def _repetir(tentar: Callable[[], None], intervalo: float) -> None:
    while True:
        await asyncio.sleep(intervalo)
        await asyncio.to_thread(tentar)


@asynccontextmanager
async def copias_diarias(
    banco: Path | None,
    destino: Path,
    relogio: Relogio = agora,
    intervalo: float = INTERVALO_DE_CONFERENCIA,
) -> AsyncIterator[None]:
    """Enquanto o site está no ar, garante uma cópia a cada 24 horas."""
    if banco is None:
        registro.warning("O banco não é SQLite: as cópias automáticas estão desligadas.")
        yield
        return

    def tentar() -> None:
        _tentar_copiar(banco, destino, relogio)

    await asyncio.to_thread(tentar)
    tarefa = asyncio.create_task(_repetir(tentar, intervalo))
    try:
        yield
    finally:
        tarefa.cancel()
        with suppress(asyncio.CancelledError):
            await tarefa
