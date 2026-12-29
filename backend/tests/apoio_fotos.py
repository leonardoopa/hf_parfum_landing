"""Fotos geradas na hora para os testes."""

from io import BytesIO
from typing import Any

from PIL import Image, ImageCms
from PIL.PngImagePlugin import PngInfo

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


def png_com_exif_curto() -> bytes:
    return imagem("PNG", exif=b"II*\0")


def png_com_texto(chave: str) -> bytes:
    textos = PngInfo()
    textos.add_text(chave, "1")
    return imagem("PNG", pnginfo=textos)


def perfil_de_outras_cores() -> bytes:
    """sRGB com as colunas do vermelho e do azul trocadas."""
    perfil = bytearray(ImageCms.ImageCmsProfile(ImageCms.createProfile("sRGB")).tobytes())
    total = int.from_bytes(perfil[128:132])
    entradas = {bytes(perfil[i : i + 4]): i for i in range(132, 132 + 12 * total, 12)}
    vermelho, azul = entradas[b"rXYZ"] + 4, entradas[b"bXYZ"] + 4
    perfil[vermelho : vermelho + 8], perfil[azul : azul + 8] = (
        perfil[azul : azul + 8],
        perfil[vermelho : vermelho + 8],
    )
    return bytes(perfil)
