"""Pasta das fotos no disco."""

import secrets
from pathlib import Path


class GuardaDeFotos:
    def __init__(self, pasta: Path) -> None:
        self._pasta = pasta

    def salvar(self, codigo: str, webp: bytes) -> str:
        """Cada gravação tem um nome novo, então apagar a anterior nunca apaga esta."""
        nome = f"{codigo}-{secrets.token_hex(4)}.webp"
        destino = self._pasta / nome
        try:
            destino.write_bytes(webp)
        except OSError:
            destino.unlink(missing_ok=True)
            raise
        return nome

    def apagar(self, nome: str) -> None:
        (self._pasta / nome).unlink(missing_ok=True)
