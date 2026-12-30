"""Páginas do site em produção: o HTML do Vite já com o catálogo e os dados de compartilhamento."""

import re
from collections.abc import Callable
from dataclasses import dataclass
from html import escape
from pathlib import Path

from fastapi import APIRouter, FastAPI, Request
from fastapi.responses import FileResponse, HTMLResponse, PlainTextResponse, Response
from starlette.exceptions import HTTPException

from hf.api.casca import ajustar_a_rota, preencher
from hf.api.erros import responder_erro_http
from hf.api.esquemas.catalogo import CatalogoResposta
from hf.api.publico import ArquivosImutaveis
from hf.dominio.catalogo import MINIMO_ATACADO

MARCA_DOS_METADADOS = "<!--metadados-->"
MARCA_DOS_DADOS = "<!--dados-->"
TITULO_DO_MODELO = re.compile(r"[ \t]*<title>.*?</title>\n?", re.DOTALL)
SEM_GUARDAR = {"Cache-Control": "no-cache"}
CACHE_DE_UM_DIA = {"Cache-Control": "public, max-age=86400"}
ESCAPES_DO_JSON = str.maketrans({"<": "\\u003c", ">": "\\u003e", "&": "\\u0026"})
ROBOTS = "User-agent: *\nDisallow: /painel\nDisallow: /api/painel\n"
NAO_ENCONTRADA = """<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="dark" />
    <title>Página não encontrada, HF Parfum</title>
  </head>
  <body>
    <h1>Página não encontrada</h1>
    <p><a href="/">Ver os perfumes da HF Parfum</a></p>
  </body>
</html>
"""


@dataclass(frozen=True)
class Anuncio:
    """O que aparece quando o endereço é compartilhado."""

    caminho: str
    titulo: str
    descricao: str


CLIENTE = Anuncio(
    "/",
    "HF Parfum, perfumes inspirados nos importados",
    "Perfumes de 30 e 100 mL inspirados nos importados. Monte o pedido e envie pelo WhatsApp.",
)
ATACADO = Anuncio(
    "/atacado",
    f"Seja um revendedor HF Parfum, a partir de {MINIMO_ATACADO} unidades",
    f"A partir de {MINIMO_ATACADO} unidades, somando qualquer perfume e tamanho, preço agressivo "
    "para revender. Envie o pedido pelo WhatsApp.",
)


def _metadados(anuncio: Anuncio, url_publica: str) -> str:
    base = url_publica.rstrip("/")
    propriedades = {
        "og:type": "website",
        "og:site_name": "HF Parfum",
        "og:locale": "pt_BR",
        "og:title": anuncio.titulo,
        "og:description": anuncio.descricao,
        "og:url": base + anuncio.caminho,
        "og:image": f"{base}/compartilhar.jpg",
        "og:image:width": "1200",
        "og:image:height": "630",
    }
    linhas = [
        f"<title>{escape(anuncio.titulo)}</title>",
        f'<meta name="description" content="{escape(anuncio.descricao)}" />',
        *(f'<meta property="{p}" content="{escape(v)}" />' for p, v in propriedades.items()),
    ]
    return "\n    ".join(linhas)


def _preparar(modelo: str, anuncio: Anuncio, url_publica: str) -> str:
    sem_titulo = TITULO_DO_MODELO.sub("", ajustar_a_rota(modelo, anuncio.caminho))
    return sem_titulo.replace(MARCA_DOS_METADADOS, _metadados(anuncio, url_publica))


def _embutir(pagina: str, catalogo: CatalogoResposta) -> str:
    """Sem `<`, `>` e `&` no texto, nenhum dado fecha o elemento antes da hora."""
    dados = catalogo.model_dump_json().translate(ESCAPES_DO_JSON)
    bloco = f'<script id="dados" type="application/json">{dados}</script>'
    return pagina.replace(MARCA_DOS_DADOS, bloco)


def _ler_modelo(frontend: Path) -> str:
    modelo = (frontend / "index.html").read_text(encoding="utf-8")
    for marca in (MARCA_DOS_METADADOS, MARCA_DOS_DADOS):
        if marca not in modelo:
            raise RuntimeError(f"index.html sem o marcador {marca}.")
    return modelo


def _rotas_da_loja(
    rotas: APIRouter,
    modelo: str,
    url_publica: str,
    ler_catalogo: Callable[[], CatalogoResposta],
) -> None:
    def registrar(anuncio: Anuncio, *caminhos: str) -> None:
        pagina = _preparar(modelo, anuncio, url_publica)

        def entregar() -> HTMLResponse:
            catalogo = ler_catalogo()
            html = _embutir(preencher(pagina, catalogo), catalogo)
            return HTMLResponse(html, headers=SEM_GUARDAR)

        for caminho in caminhos:
            rotas.add_api_route(caminho, entregar, methods=["GET", "HEAD"])

    registrar(CLIENTE, "/")
    # A barra final é rota própria: o redirecionamento automático perderia o https do proxy.
    registrar(ATACADO, "/atacado", "/atacado/")


def _rotas_do_painel(rotas: APIRouter, painel: str) -> None:
    def entregar() -> HTMLResponse:
        return HTMLResponse(painel, headers=SEM_GUARDAR | {"X-Robots-Tag": "noindex"})

    for caminho in ("/painel", "/painel/{resto:path}"):
        rotas.add_api_route(caminho, entregar, methods=["GET", "HEAD"])


def _rota_de_arquivo(rotas: APIRouter, arquivo: Path) -> None:
    def entregar() -> FileResponse:
        return FileResponse(arquivo, headers=CACHE_DE_UM_DIA)

    rotas.add_api_route(f"/{arquivo.name}", entregar, methods=["GET", "HEAD"])


def _robots() -> PlainTextResponse:
    return PlainTextResponse(ROBOTS)


async def _nao_encontrada(request: Request, erro: Exception) -> Response:
    assert isinstance(erro, HTTPException)
    caminho = request.url.path
    da_api = caminho == "/api" or caminho.startswith("/api/")
    if da_api or request.method not in ("GET", "HEAD"):
        return await responder_erro_http(request, erro)
    return HTMLResponse(NAO_ENCONTRADA, status_code=404, headers=SEM_GUARDAR)


def registrar_pagina(
    app: FastAPI,
    frontend: Path,
    url_publica: str,
    ler_catalogo: Callable[[], CatalogoResposta],
) -> None:
    rotas = APIRouter(include_in_schema=False)
    _rotas_da_loja(rotas, _ler_modelo(frontend), url_publica, ler_catalogo)
    _rotas_do_painel(rotas, (frontend / "painel.html").read_text(encoding="utf-8"))
    rotas.add_api_route("/robots.txt", _robots, methods=["GET", "HEAD"])
    for arquivo in frontend.iterdir():
        if arquivo.is_file() and arquivo.suffix != ".html":
            _rota_de_arquivo(rotas, arquivo)
    app.include_router(rotas)
    app.mount("/assets", ArquivosImutaveis(directory=frontend / "assets"), name="assets")
    app.exception_handler(404)(_nao_encontrada)
