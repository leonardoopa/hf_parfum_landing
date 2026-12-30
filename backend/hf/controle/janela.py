"""Quantas vezes a mesma chave pode agir em um intervalo."""

import time
from collections import deque
from collections.abc import Callable
from threading import Lock


class LimitePorJanela:
    """Até `maximo` registros por chave a cada `segundos`. Fica só na memória."""

    def __init__(
        self, maximo: int, segundos: int, relogio: Callable[[], float] = time.monotonic
    ) -> None:
        self._maximo = maximo
        self._segundos = segundos
        self._relogio = relogio
        self._marcas: dict[str, deque[float]] = {}
        self._proxima_faxina = relogio() + segundos
        self._trava = Lock()

    def __len__(self) -> int:
        return len(self._marcas)

    def registrar(self, chave: str) -> bool:
        """Falso quando a chave já gastou a cota da janela."""
        with self._trava:
            agora = self._relogio()
            corte = agora - self._segundos
            self._apagar_vencidas(agora, corte)
            marcas = self._marcas.setdefault(chave, deque())
            while marcas and marcas[0] <= corte:
                marcas.popleft()
            if len(marcas) >= self._maximo:
                return False
            marcas.append(agora)
            return True

    def limpar(self, chave: str) -> None:
        with self._trava:
            self._marcas.pop(chave, None)

    def _apagar_vencidas(self, agora: float, corte: float) -> None:
        """Uma vez por janela, para a memória não crescer sem fim."""
        if agora < self._proxima_faxina:
            return
        self._marcas = {c: m for c, m in self._marcas.items() if m[-1] > corte}
        self._proxima_faxina = agora + self._segundos
