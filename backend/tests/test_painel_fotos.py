import pytest
from apoio_fotos import abrir, animada, imagem, png_com_exif_curto, png_com_texto
from apoio_perfumes import ROTA, enviar, no_painel, no_site, pasta_de_fotos
from fastapi import FastAPI
from fastapi.testclient import TestClient

from hf.app import criar_app
from hf.config import Configuracao
from hf.modelo.dominio.erros import BancoIndisponivel
from hf.modelo.servicos.fotos import BYTES_MAXIMOS

DESLIGADAS = "As fotos dos originais estão desligadas neste site."


def test_foto_trocada_muda_endereco(
    dono: TestClient, cliente: TestClient, config: Configuracao
) -> None:
    antiga = no_painel(dono, "HF05")["foto"]

    resposta = enviar(dono, imagem(tamanho=(1440, 1440)), nome="../../minha foto.png")

    assert resposta.status_code == 200
    nova = resposta.json()["foto"]
    assert nova != antiga
    assert nova == no_site(cliente, "HF05")["foto"]  # type: ignore[index]
    assert pasta_de_fotos(config, "HF05") == [nova.removeprefix("/fotos/")]
    assert abrir(cliente.get(nova).content).size == (720, 720)


def test_tirar_foto(dono: TestClient, cliente: TestClient, config: Configuracao) -> None:
    resposta = dono.delete(f"{ROTA}/HF05/foto")

    assert (resposta.status_code, resposta.json()["foto"]) == (200, None)
    assert no_site(cliente, "HF05")["foto"] is None  # type: ignore[index]
    assert pasta_de_fotos(config, "HF05") == []
    assert dono.delete(f"{ROTA}/HF05/foto").status_code == 200


@pytest.mark.parametrize(
    ("nome", "conteudo"),
    [
        ("texto.jpg", b"isto e um texto"),
        ("truncado.png", imagem(tamanho=(300, 300))[:120]),
        ("imagem.gif", imagem("GIF")),
        ("imagem.svg", b"<svg xmlns='http://www.w3.org/2000/svg'/>"),
        ("animada.webp", animada("WEBP")),
        ("exif-curto.png", png_com_exif_curto()),
        ("texto-transparency.png", png_com_texto("transparency")),
    ],
)
def test_foto_recusada(dono: TestClient, config: Configuracao, nome: str, conteudo: bytes) -> None:
    antes = pasta_de_fotos(config, "HF05")

    resposta = enviar(dono, conteudo, nome=nome)

    assert resposta.status_code == 422
    assert resposta.json()["campo"] == "arquivo"
    assert "JPEG, PNG ou WebP" in resposta.json()["erro"]
    assert pasta_de_fotos(config, "HF05") == antes


def test_foto_grande(dono: TestClient) -> None:
    assert enviar(dono, bytes(BYTES_MAXIMOS + 1)).status_code == 413
    enorme = imagem(modo="1", tamanho=(10_000, 6_000), cor=0)
    assert enviar(dono, enorme).status_code == 422


def test_foto_sem_arquivo_ou_de_perfume_que_nao_existe(
    dono: TestClient, config: Configuracao
) -> None:
    assert dono.put(f"{ROTA}/HF05/foto").json()["campo"] == "arquivo"
    assert enviar(dono, imagem(), "HF999").status_code == 404
    assert pasta_de_fotos(config, "HF999") == []


def test_falha_ao_gravar_o_banco_mantem_a_foto(
    app: FastAPI, dono: TestClient, config: Configuracao, monkeypatch: pytest.MonkeyPatch
) -> None:
    antes = pasta_de_fotos(config, "HF05")

    def falhar(*_: object) -> None:
        raise BancoIndisponivel

    repo = app.state.servicos.perfumes._repo
    monkeypatch.setattr(repo, "trocar_foto", falhar)

    assert enviar(dono, imagem()).status_code == 503
    assert pasta_de_fotos(config, "HF05") == antes


def test_com_originais_desligados(config: Configuracao, conta: str) -> None:
    desligada = config.model_copy(update={"originais": False})
    with TestClient(criar_app(desligada), headers={"origin": config.url_publica}) as dono:
        assert dono.post("/api/painel/entrar", json={"senha": conta}).status_code == 204

        assert no_painel(dono, "HF05")["foto"] is None
        resposta = enviar(dono, imagem())

    assert (resposta.status_code, resposta.json()["erro"]) == (409, DESLIGADAS)
