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
from hf.modelo.dados.tabelas import PerfumeDB, PrecoDB
from hf.visao.pagina.casca import reais

FRONTEND = Path(__file__).parents[2] / "frontend"
URL_PUBLICA = "https://loja.exemplo"
UM_ANO = "public, max-age=31536000, immutable"


@pytest.fixture
def dist(tmp_path: Path) -> Path:
    pasta = tmp_path / "dist"
    (pasta / "assets").mkdir(parents=True)
    for pagina in ("index.html", "nao-encontrada.html"):
        (pasta / pagina).write_text((FRONTEND / pagina).read_text("utf-8"), "utf-8")
    (pasta / "painel.html").write_text("<!doctype html><title>Painel HF Parfum</title>", "utf-8")
    (pasta / "assets" / "app-abc123.js").write_text("export {}\n" * 200, "utf-8")
    (pasta / "assets" / "foto-abc123.webp").write_bytes(b"RIFF" * 500)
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
        ("/atacado", "Seja um revendedor HF Parfum, a partir de 10 unidades"),
        ("/atacado/", "Seja um revendedor HF Parfum, a partir de 10 unidades"),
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


def test_atacado_convida_a_revender_sem_valor(cliente_com_dist: TestClient) -> None:
    descricao = meta(cliente_com_dist.get("/atacado").text, "og:description")

    assert "preço agressivo" in descricao
    assert "R$" not in descricao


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
    for rota in ("/nao-existe", "/assets/nada.js", "/index.html", "/nao-encontrada.html"):
        resposta = cliente_com_dist.get(rota)
        assert resposta.status_code == 404
        assert 'rel="stylesheet"' in resposta.text
        assert '<a class="botao botao-principal" href="/">' in resposta.text
        assert resposta.headers["content-type"].startswith("text/html")

    api = cliente_com_dist.get("/api/nada")
    assert api.status_code == 404
    assert api.json() == {"erro": "Não encontramos o que você procura.", "campo": None}


def abas(html: str) -> dict[str, bool]:
    achadas = re.findall(r'<a\b[^>]*\bdata-rota="([^"]+)"([^>]*)>', html)
    return {rota: 'aria-current="page"' in resto for rota, resto in achadas}


def valores(html: str, marca: str) -> set[str]:
    return set(re.findall(rf"<span\b[^>]*\b{marca}[^>]*>(.*?)</span", html, re.S))


def test_casca_do_varejo(cliente_com_dist: TestClient) -> None:
    html = cliente_com_dist.get("/").text

    assert '<section class="abertura">' in html
    assert abas(html) == {"/": True, "/atacado": False}


@pytest.mark.parametrize("rota", ["/atacado", "/atacado/"])
def test_casca_do_atacado_nao_mostra_o_varejo(cliente_com_dist: TestClient, rota: str) -> None:
    html = cliente_com_dist.get(rota).text
    visivel = html.split('<script id="dados"')[0]

    assert "abertura" not in visivel.split("<body>")[1]
    assert "R$" not in visivel
    assert abas(html) == {"/": False, "/atacado": True}
    assert html.count('aria-current="page"') == 1


def test_casca_acompanha_o_catalogo(cliente_com_dist: TestClient) -> None:
    with cliente_com_dist.app.state.sessoes() as sessao:  # type: ignore[attr-defined]
        sessao.get(PrecoDB, 100).centavos = 123450
        sessao.get(PrecoDB, 30).centavos = 5500
        sessao.get(PerfumeDB, "HF05").oculto = True
        sessao.commit()

    html = cliente_com_dist.get("/").text

    assert valores(html, 'data-preco="100"') == {"R$ 1.234,50"}
    assert valores(html, 'data-preco="30"') == {"R$ 55"}
    assert valores(html, "data-total") == {"51"}


@pytest.mark.parametrize(
    ("centavos", "texto"),
    [(12000, "R$ 120"), (5050, "R$ 50,50"), (5, "R$ 0,05"), (100000000, "R$ 1.000.000")],
)
def test_reais(centavos: int, texto: str) -> None:
    assert reais(centavos) == texto


@pytest.mark.parametrize("rota", ["/", "/assets/app-abc123.js", "/api/catalogo"])
def test_texto_sai_comprimido(cliente_com_dist: TestClient, rota: str) -> None:
    resposta = cliente_com_dist.get(rota, headers={"accept-encoding": "gzip"})
    sem = cliente_com_dist.get(rota, headers={"accept-encoding": "identity"})

    assert resposta.headers["content-encoding"] == "gzip"
    assert "Accept-Encoding" in resposta.headers["vary"]
    assert resposta.content == sem.content
    assert "content-encoding" not in sem.headers


def test_imagem_nao_e_comprimida_de_novo(cliente_com_dist: TestClient) -> None:
    pedido = {"accept-encoding": "gzip"}
    foto = cliente_com_dist.get("/api/catalogo").json()["perfumes"][4]["foto"]

    for rota in (foto, "/assets/foto-abc123.webp"):
        resposta = cliente_com_dist.get(rota, headers=pedido)
        assert resposta.status_code == 200
        assert "content-encoding" not in resposta.headers


def test_comprimido_mantem_o_cache(cliente_com_dist: TestClient) -> None:
    pedido = {"accept-encoding": "gzip"}
    primeira = cliente_com_dist.get("/assets/app-abc123.js", headers=pedido)

    de_novo = cliente_com_dist.get(
        "/assets/app-abc123.js", headers=pedido | {"if-none-match": primeira.headers["etag"]}
    )

    assert primeira.headers["cache-control"] == UM_ANO
    assert (de_novo.status_code, de_novo.content) == (304, b"")


def test_erro_inesperado_sai_com_os_cabecalhos(config: Configuracao) -> None:
    app = criar_app(config)

    def quebrar() -> None:
        raise RuntimeError("quebrou")

    app.add_api_route("/quebrar", quebrar)
    with TestClient(app, raise_server_exceptions=False) as cliente:
        resposta = cliente.get("/quebrar")

    assert resposta.status_code == 500
    assert resposta.headers["x-content-type-options"] == "nosniff"
    assert resposta.headers["referrer-policy"] == "strict-origin-when-cross-origin"
    assert "frame-ancestors 'none'" in resposta.headers["content-security-policy"]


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
