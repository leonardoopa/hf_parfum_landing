from io import BytesIO
from pathlib import Path
from typing import Any

import pytest
from apoio_fotos import (
    ORIENTACAO,
    abrir,
    animada,
    foto_de_celular,
    imagem,
    perfil_de_outras_cores,
    png_com_exif_curto,
    png_com_texto,
)
from PIL import Image, ImageChops, ImageOps, ImageStat

from hf.modelo.dados.fotos import GuardaDeFotos
from hf.modelo.dominio.erros import ErroDeNegocio, GrandeDemais
from hf.modelo.servicos.fotos import BYTES_MAXIMOS, preparar


def recusa(dados: bytes) -> ErroDeNegocio:
    with pytest.raises(ErroDeNegocio) as erro:
        preparar(dados)
    assert erro.value.campo == "arquivo"
    return erro.value


def test_foto_regravada_sem_exif_e_na_posicao_certa() -> None:
    saida = abrir(preparar(foto_de_celular()))

    assert saida.format == "WEBP"
    assert saida.size == (40, 60)
    assert not saida.getexif()
    assert not {"exif", "icc_profile", "xmp"} & saida.info.keys()


@pytest.mark.parametrize("orientacao", range(1, 9))
def test_cada_orientacao_do_exif(orientacao: int) -> None:
    exif = Image.Exif()
    exif[ORIENTACAO] = orientacao
    original = Image.linear_gradient("L").resize((60, 40))
    original.paste(255, (0, 0, 20, 10))
    saida = BytesIO()
    original.save(saida, "PNG", exif=exif)
    esperado = ImageOps.exif_transpose(abrir(saida.getvalue())).convert("RGB")

    obtido = abrir(preparar(saida.getvalue())).convert("RGB")

    assert obtido.size == esperado.size
    diferenca = ImageStat.Stat(ImageChops.difference(obtido, esperado)).mean
    assert max(diferenca) < 3


@pytest.mark.filterwarnings("ignore:Corrupt EXIF data")
def test_exif_estragado_nao_derruba() -> None:
    exif = b"Exif\x00\x00MM\x00*\x00\x00\x00\x08\x00\x02\x01\x12\x00\x03"

    assert abrir(preparar(imagem("JPEG", exif=exif))).format == "WEBP"


@pytest.mark.parametrize("formato", ["JPEG", "PNG", "WEBP"])
def test_formatos_aceitos(formato: str) -> None:
    assert abrir(preparar(imagem(formato))).format == "WEBP"


def test_jpeg_de_celular_com_segunda_imagem_e_aceito() -> None:
    assert abrir(preparar(animada("MPO"))).size == (20, 20)


@pytest.mark.parametrize(
    ("tamanho", "esperado"),
    [((1440, 720), (720, 360)), ((500, 2000), (180, 720)), ((40, 60), (40, 60))],
)
def test_maior_lado_ate_720_sem_ampliar(
    tamanho: tuple[int, int], esperado: tuple[int, int]
) -> None:
    assert abrir(preparar(imagem(tamanho=tamanho))).size == esperado


@pytest.mark.parametrize("modo", ["RGBA", "LA", "P"])
def test_transparencia_continua(modo: str) -> None:
    saida = BytesIO()
    transparente = Image.new("RGBA", (20, 20), (255, 0, 0, 0)).convert(modo)
    transparente.save(saida, "PNG")

    assert abrir(preparar(saida.getvalue())).convert("RGBA").getpixel((5, 5))[3] == 0


def test_cinza_de_16_bits_nao_estoura_para_branco() -> None:
    saida = abrir(preparar(imagem(modo="I;16", cor=32768)))

    assert saida.convert("L").getpixel((5, 5)) == pytest.approx(128, abs=3)


@pytest.mark.parametrize(
    "dados",
    [
        b"",
        b"isto e um texto",
        b"<svg xmlns='http://www.w3.org/2000/svg'/>",
        imagem("GIF"),
        imagem("BMP"),
        imagem("PNG", (300, 300))[:120],
        imagem("JPEG", (300, 300))[:400],
        imagem("WEBP", (300, 300))[:40],
        animada("PNG"),
        animada("WEBP"),
    ],
    ids=["vazio", "texto", "svg", "gif", "bmp", "png", "jpeg", "webp", "apng", "webp-animado"],
)
def test_arquivo_recusado(dados: bytes) -> None:
    assert type(recusa(dados)) is ErroDeNegocio


def test_arquivo_acima_de_8_mb() -> None:
    assert isinstance(recusa(bytes(BYTES_MAXIMOS + 1)), GrandeDemais)


def test_imagem_de_60_megapixels_e_recusada_sem_decodificar() -> None:
    erro = recusa(imagem(modo="1", tamanho=(10_000, 6_000), cor=0))

    assert type(erro) is ErroDeNegocio
    assert "megapixels" in erro.mensagem


def test_guarda_salva_com_nome_novo_e_apaga(tmp_path: Path) -> None:
    guarda = GuardaDeFotos(tmp_path)

    primeiro = guarda.salvar("HF05", b"um")
    segundo = guarda.salvar("HF05", b"um")

    assert primeiro != segundo
    assert primeiro.startswith("HF05-") and primeiro.endswith(".webp")
    assert (tmp_path / primeiro).read_bytes() == b"um"

    guarda.apagar(primeiro)
    guarda.apagar(primeiro)

    assert [arquivo.name for arquivo in tmp_path.iterdir()] == [segundo]


@pytest.mark.parametrize("dados", [png_com_exif_curto(), png_com_texto("transparency")])
def test_png_que_quebra_o_pillow_e_recusado(dados: bytes) -> None:
    assert type(recusa(dados)) is ErroDeNegocio


@pytest.mark.parametrize("chave", ["exif", "icc_profile", "xmp", "Raw profile type exif", "dpi"])
def test_texto_de_png_com_nome_reservado_nao_derruba(chave: str) -> None:
    try:
        preparar(png_com_texto(chave))
    except ErroDeNegocio as erro:
        assert type(erro) is ErroDeNegocio


def com_perfil(perfil: bytes, modo: str = "RGB", cor: Any = (200, 100, 50)) -> bytes:
    return imagem("PNG", (20, 20), modo, cor, icc_profile=perfil)


def test_cores_de_outro_perfil_viram_srgb() -> None:
    saida = abrir(preparar(com_perfil(perfil_de_outras_cores())))

    assert "icc_profile" not in saida.info
    vermelho, verde, azul = saida.convert("RGB").getpixel((5, 5))  # type: ignore[misc]
    # O perfil troca vermelho por azul.
    assert azul > vermelho and verde == pytest.approx(100, abs=8)


def test_perfil_nao_apaga_a_transparencia() -> None:
    dados = com_perfil(perfil_de_outras_cores(), "RGBA", (200, 100, 50, 0))

    assert abrir(preparar(dados)).convert("RGBA").getpixel((5, 5))[3] == 0  # type: ignore[index]


@pytest.mark.parametrize(
    "perfil", [b"nao e um perfil", perfil_de_outras_cores()[:200]], ids=["lixo", "cortado"]
)
def test_perfil_estragado_mantem_as_cores(perfil: bytes) -> None:
    saida = abrir(preparar(com_perfil(perfil)))

    assert saida.convert("RGB").getpixel((5, 5))[0] > 180  # type: ignore[index]


@pytest.mark.parametrize("formato", ["JPEG", "PNG"])
@pytest.mark.parametrize("modo", ["RGB", "L"])
def test_foto_grande_reduzida_e_girada(formato: str, modo: str) -> None:
    exif = Image.Exif()
    exif[ORIENTACAO] = 6

    saida = preparar(imagem(formato, (4000, 3000), modo, 128, exif=exif))

    assert abrir(saida).size == (540, 720)


def test_falha_ao_gravar_nao_deixa_arquivo_pela_metade(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    def gravar_metade(destino: Path, conteudo: bytes) -> int:
        with destino.open("wb") as arquivo:
            arquivo.write(conteudo[:1])
        raise OSError("disco cheio")

    monkeypatch.setattr(Path, "write_bytes", gravar_metade)

    with pytest.raises(OSError, match="disco cheio"):
        GuardaDeFotos(tmp_path).salvar("HF05", b"um")

    assert not list(tmp_path.iterdir())
