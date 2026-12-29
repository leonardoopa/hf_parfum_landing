"""Fotos geradas na hora para os testes."""

from io import BytesIO
from typing import Any

from PIL import Image

ORIENTACAO = 0x0112
GPS = 0x8825
GIRADA_90_GRAUS = 6


def imagem(
    formato: str = "PNG",
    tamanho: tuple[int, int] = (40, 60),
    modo: str = "RGB",
    cor: Any = "red",
    **opcoes: Any,
) -> bytes:
    saida = BytesIO()
    Image.new(modo, tamanho, cor).save(saida, formato, **opcoes)
    return saida.getvalue()


def animada(formato: str) -> bytes:
    quadros = [Image.new("RGB", (20, 20), cor) for cor in ("red", "blue")]
    saida = BytesIO()
    quadros[0].save(saida, formato, save_all=True, append_images=quadros[1:])
    return saida.getvalue()


def foto_de_celular() -> bytes:
    """JPEG deitado, com a orientação e a posição do GPS no EXIF."""
    exif = Image.Exif()
    exif[ORIENTACAO] = GIRADA_90_GRAUS
    exif.get_ifd(GPS)[1] = "S"
    return imagem("JPEG", (60, 40), exif=exif)


def abrir(conteudo: bytes) -> Image.Image:
    return Image.open(BytesIO(conteudo))
