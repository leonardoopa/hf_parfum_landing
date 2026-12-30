"""Fotos enviadas pelo dono: conferir, regravar e guardar."""

import secrets
import struct
from io import BytesIO
from pathlib import Path

from PIL import ExifTags, Image, ImageCms

from hf.modelo.dominio.erros import ErroDeNegocio

BYTES_MAXIMOS = 8 * 1024 * 1024
MEGAPIXELS_MAXIMOS = 40
LADO_MAXIMO = 720
QUALIDADE = 86
FORMATOS = ("JPEG", "PNG", "WEBP")
CAMPO = "arquivo"
NAO_E_FOTO = "Envie uma foto em JPEG, PNG ou WebP."
ANIMADA = "Imagens animadas não servem. Envie uma foto em JPEG, PNG ou WebP."
FOTO_PESADA = "Esta foto é grande demais. O máximo é 8 MB."
FOTO_ENORME = f"Esta foto tem pontos demais. O máximo é {MEGAPIXELS_MAXIMOS} megapixels."

# Como endireitar cada valor da orientação do EXIF.
TRANSPOSICOES: dict[object, Image.Transpose] = {
    2: Image.Transpose.FLIP_LEFT_RIGHT,
    3: Image.Transpose.ROTATE_180,
    4: Image.Transpose.FLIP_TOP_BOTTOM,
    5: Image.Transpose.TRANSPOSE,
    6: Image.Transpose.ROTATE_270,
    7: Image.Transpose.TRANSVERSE,
    8: Image.Transpose.ROTATE_90,
}

# O que o Pillow levanta diante de um arquivo estragado.
# `struct.error` vem de EXIF cortado; `TypeError`, de texto de PNG com nome que ele reserva.
FALHAS_DE_LEITURA = (OSError, ValueError, SyntaxError, EOFError, TypeError, struct.error)


def _recusa(mensagem: str, status: int = 422) -> ErroDeNegocio:
    return ErroDeNegocio(mensagem, campo=CAMPO, status=status)


def _abrir(dados: bytes) -> Image.Image:
    """Lê só o cabeçalho: o formato vale pelo conteúdo, e o tamanho é conferido aqui."""
    imagem = Image.open(BytesIO(dados), formats=FORMATOS)
    if imagem.width * imagem.height > MEGAPIXELS_MAXIMOS * 1_000_000:
        raise _recusa(FOTO_ENORME)
    # JPEG de celular pode trazer uma segunda imagem (MPO), e não é animação.
    if imagem.format != "MPO" and getattr(imagem, "is_animated", False):
        raise _recusa(ANIMADA)
    return imagem


def _em_rgb(imagem: Image.Image) -> Image.Image:
    """Só converte o que precisa: cada cópia em tamanho cheio pesa."""
    if imagem.mode.startswith("I"):
        # Cinza de 16 bits: sem reduzir a escala, a conversão corta tudo para branco.
        imagem = imagem.convert("I").point(lambda ponto: ponto * (1 / 256)).convert("L")
    modo = "RGBA" if imagem.has_transparency_data else "RGB"
    return imagem if imagem.mode == modo else imagem.convert(modo)


def _em_srgb(imagem: Image.Image, perfil: object) -> Image.Image:
    """Sem perfil, o navegador supõe sRGB. Perfil que não serve deixa as cores como estão."""
    if not isinstance(perfil, bytes):
        return imagem
    try:
        origem = ImageCms.ImageCmsProfile(BytesIO(perfil))
        destino = ImageCms.createProfile("sRGB")
        convertida = ImageCms.profileToProfile(imagem, origem, destino, outputMode=imagem.mode)
    except (ImageCms.PyCMSError, OSError):
        return imagem
    return convertida or imagem


def _reduzir(imagem: Image.Image) -> Image.Image:
    # O JPEG já pode ser decodificado menor. Nos outros formatos não faz nada.
    imagem.draft(None, (2 * LADO_MAXIMO, 2 * LADO_MAXIMO))
    reduzida = _em_rgb(imagem)
    reduzida.thumbnail((LADO_MAXIMO, LADO_MAXIMO), Image.Resampling.LANCZOS)
    reduzida.load()
    return reduzida


def _regravar(imagem: Image.Image) -> bytes:
    # A orientação é aplicada sem `ImageOps.exif_transpose`, que regrava o EXIF e falha
    # quando ele está estragado. E só depois de reduzir, para não girar a foto inteira.
    orientacao = imagem.getexif().get(ExifTags.Base.Orientation)
    pronta = _em_srgb(_reduzir(imagem), imagem.info.get("icc_profile"))
    transposicao = TRANSPOSICOES.get(orientacao)
    if transposicao is not None:  # o espelhamento vale zero
        pronta = pronta.transpose(transposicao)
    pronta.info.clear()  # sem EXIF, perfil de cor ou XMP
    saida = BytesIO()
    pronta.save(saida, "WEBP", quality=QUALIDADE)
    return saida.getvalue()


def preparar(dados: bytes) -> bytes:
    """A foto em WebP, com até 720 px de lado e sem metadados."""
    if len(dados) > BYTES_MAXIMOS:
        raise _recusa(FOTO_PESADA, status=413)
    try:
        with _abrir(dados) as imagem:
            return _regravar(imagem)
    except Image.DecompressionBombError as erro:
        raise _recusa(FOTO_ENORME) from erro
    except FALHAS_DE_LEITURA as erro:
        raise _recusa(NAO_E_FOTO) from erro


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
