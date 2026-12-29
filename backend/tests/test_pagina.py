import json
import re
from collections.abc import Iterator
from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from hf.app import criar_app
from hf.config import Configuracao
from hf.dados.modelos import PerfumeDB

INDEX_DO_FRONTEND = Path(__file__).parents[2] / "frontend" / "index.html"
URL_PUBLICA = "https://loja.exemplo"
UM_ANO = "public, max-age=31536000, immutable"


@pytest.fixture
def dist(tmp_path: Path) -> Path:
    pasta = tmp_path / "dist"
    (pasta / "assets").mkdir(parents=True)
    (pasta / "index.html").write_text(INDEX_DO_FRONTEND.read_text("utf-8"), "utf-8")
    (pasta / "painel.html").write_text("<!doctype html><title>Painel HF Parfum</title>", "utf-8")
    (pasta / "assets" / "app-abc123.js").write_text("export {}", "utf-8")
    (pasta / "compartilhar.jpg").write_bytes(b"jpg")
    return pasta


@pytest.fixture
def config_com_dist(config: Configuracao, dist: Path) -> Configuracao:
    return config.model_copy(update={"frontend": dist, "url_publica": f"{URL_PUBLICA}/"})


@pytest.fixture
def cliente_com_dist(config_com_dist: Configuracao) -> Iterator[TestClient]:
    with TestClient(criar_app(config_com_dist)) as cliente:
        yield cliente


def dados_de(html: str) -> dict[str, Any]:
    achado = re.search(r'<script id="dados" type="application/json">(.*?)</script>', html, re.S)
    assert achado
    dados: dict[str, Any] = json.loads(achado[1])
    return dados


def titulos_de(html: str) -> list[str]:
    return re.findall(r"<title>(.*?)</title>", html)


def meta(html: str, propriedade: str) -> str:
    achado = re.search(rf'<meta property="{propriedade}" content="([^"]*)"', html)
    assert achado
    return achado[1]


def test_dados_embutidos(cliente_com_dist: TestClient) -> None:
    dados = dados_de(cliente_com_dist.get("/").text)

    assert dados == cliente_com_dist.get("/api/catalogo").json()
    assert len(dados["perfumes"]) == 52


def test_dados_nao_quebram_o_html(cliente_com_dist: TestClient) -> None:
    ataque = "</script><script>alert(1)</script><!--metadados--> & \\1"
    with cliente_com_dist.app.state.sessoes() as sessao:  # type: ignore[attr-defined]
        assert isinstance(sessao, Session)
        perfume = sessao.get(PerfumeDB, "HF05")
        assert perfume
        perfume.ref = ataque
        sessao.commit()

    html = cliente_com_dist.get("/").text

    assert "<script>alert(1)" not in html
    refs = {p["codigo"]: p["ref"] for p in dados_de(html)["perfumes"]}
    assert refs["HF05"] == ataque


@pytest.mark.parametrize(
    ("rota", "titulo"),
    [
        ("/", "HF Parfum, perfumes inspirados nos importados"),
        ("/atacado", "Atacado HF Parfum, a partir de 10 unidades"),
        ("/atacado/", "Atacado HF Parfum, a partir de 10 unidades"),
    ],
)
def test_metadados_por_rota(cliente_com_dist: TestClient, rota: str, titulo: str) -> None:
    resposta = cliente_com_dist.get(rota, follow_redirects=False)
    html = resposta.text

    assert resposta.status_code == 200
    assert titulos_de(html) == [titulo]
    assert meta(html, "og:title") == titulo
    assert meta(html, "og:image") == f"{URL_PUBLICA}/compartilhar.jpg"
    assert meta(html, "og:locale") == "pt_BR"
    assert meta(html, "og:url") == URL_PUBLICA + rota.rstrip("/") + ("/" if rota == "/" else "")
    assert '<meta name="description"' in html
    cabeca = html.split("</head>")[0]
    assert "R$" not in cabeca


def test_cache(cliente_com_dist: TestClient) -> None:
    for rota in ("/", "/atacado", "/painel"):
        assert cliente_com_dist.get(rota).headers["cache-control"] == "no-cache"
    assert cliente_com_dist.get("/assets/app-abc123.js").headers["cache-control"] == UM_ANO
    imagem = cliente_com_dist.get("/compartilhar.jpg")
    assert (imagem.content, imagem.headers["cache-control"]) == (b"jpg", "public, max-age=86400")


def test_head_responde(cliente_com_dist: TestClient) -> None:
    assert cliente_com_dist.head("/").status_code == 200
    assert cliente_com_dist.head("/compartilhar.jpg").status_code == 200


@pytest.mark.parametrize("rota", ["/painel", "/painel/", "/painel/pedidos/12"])
def test_painel_fora_dos_buscadores(cliente_com_dist: TestClient, rota: str) -> None:
    resposta = cliente_com_dist.get(rota, follow_redirects=False)

    assert resposta.status_code == 200
    assert "Painel HF Parfum" in resposta.text
    assert resposta.headers["x-robots-tag"] == "noindex"
    assert "Disallow: /painel" in cliente_com_dist.get("/robots.txt").text


@pytest.mark.parametrize("rota", ["/", "/painel", "/api/catalogo", "/nao-existe", "/api/nada"])
def test_cabecalhos(cliente_com_dist: TestClient, rota: str) -> None:
    cabecalhos = cliente_com_dist.get(rota).headers
    politica = dict(
        parte.strip().split(" ", 1) for parte in cabecalhos["content-security-policy"].split(";")
    )

    assert politica["default-src"] == "'self'"
    assert politica["script-src"] == "'self'"
    assert politica["style-src"] == "'self'"
    assert politica["img-src"] == "'self' data: blob:"
    assert politica["connect-src"] == "'self'"
    assert politica["frame-ancestors"] == "'none'"
    assert cabecalhos["x-content-type-options"] == "nosniff"
    assert cabecalhos["referrer-policy"] == "strict-origin-when-cross-origin"


def test_rota_desconhecida(cliente_com_dist: TestClient) -> None:
    for rota in ("/nao-existe", "/assets/nada.js", "/index.html"):
        resposta = cliente_com_dist.get(rota)
        assert resposta.status_code == 404
        assert resposta.headers["content-type"].startswith("text/html")

    api = cliente_com_dist.get("/api/nada")
    assert api.status_code == 404
    assert api.json() == {"erro": "Não encontramos o que você procura.", "campo": None}


def test_sem_frontend_nao_ha_pagina(cliente: TestClient) -> None:
    assert cliente.get("/").status_code == 404
    assert cliente.get("/docs").status_code == 200
    assert "content-security-policy" not in cliente.get("/docs").headers


def test_producao_fecha_a_documentacao(config: Configuracao) -> None:
    producao = config.model_copy(update={"producao": True, "chave": "x" * 32})
    with TestClient(criar_app(producao)) as cliente:
        for rota in ("/docs", "/redoc", "/openapi.json"):
            resposta = cliente.get(rota)
            assert resposta.status_code == 404
            assert "content-security-policy" in resposta.headers


def test_index_sem_marcadores_impede_a_partida(config_com_dist: Configuracao, dist: Path) -> None:
    (dist / "index.html").write_text("<html></html>", "utf-8")

    with pytest.raises(RuntimeError, match="marcador"):
        criar_app(config_com_dist)
