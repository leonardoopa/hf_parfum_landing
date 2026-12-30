"""Rotas que entregam HTML e os arquivos soltos do site, em produção."""

from collections.abc import Awaitable, Callable
from pathlib import Path

from fastapi import APIRouter, FastAPI, Request
from fastapi.responses import FileResponse, HTMLResponse, PlainTextResponse, Response
from starlette.exceptions import HTTPException

from hf.controle.arquivos import ArquivosImutaveis
from hf.controle.erros import responder_erro_http
from hf.visao.esquemas.catalogo import CatalogoResposta
from hf.visao.pagina.anuncio import ATACADO, CLIENTE
from hf.visao.pagina.loja import PaginaDaLoja, ler_modelo

SEM_GUARDAR = {"Cache-Control": "no-cache"}
CACHE_DE_UM_DIA = {"Cache-Control": "public, max-age=86400"}
LEITURA = ["GET", "HEAD"]
ROBOTS = "User-agent: *\nDisallow: /painel\nDisallow: /api/painel\n"

LerCatalogo = Callable[[], CatalogoResposta]


def _rotas_da_loja(
    rotas: APIRouter, modelo: str, url_publica: str, ler_catalogo: LerCatalogo
) -> None:
    def registrar(pagina: PaginaDaLoja, *caminhos: str) -> None:
        def entregar() -> HTMLResponse:
            return HTMLResponse(pagina.com(ler_catalogo()), headers=SEM_GUARDAR)

        for caminho in caminhos:
            rotas.add_api_route(caminho, entregar, methods=LEITURA)

    registrar(PaginaDaLoja(modelo, CLIENTE, url_publica), "/")
    # A barra final é rota própria: o redirecionamento automático perderia o https do proxy.
    registrar(PaginaDaLoja(modelo, ATACADO, url_publica), "/atacado", "/atacado/")


def _rotas_do_painel(rotas: APIRouter, painel: str) -> None:
    def entregar() -> HTMLResponse:
        return HTMLResponse(painel, headers=SEM_GUARDAR | {"X-Robots-Tag": "noindex"})

    for caminho in ("/painel", "/painel/{resto:path}"):
        rotas.add_api_route(caminho, entregar, methods=LEITURA)


def _rota_de_arquivo(rotas: APIRouter, arquivo: Path) -> None:
    def entregar() -> FileResponse:
        return FileResponse(arquivo, headers=CACHE_DE_UM_DIA)

    rotas.add_api_route(f"/{arquivo.name}", entregar, methods=LEITURA)


def _robots() -> PlainTextResponse:
    return PlainTextResponse(ROBOTS)


def _responder_404(pagina: str) -> Callable[[Request, Exception], Awaitable[Response]]:
    async def responder(request: Request, erro: Exception) -> Response:
        assert isinstance(erro, HTTPException)
        caminho = request.url.path
        da_api = caminho == "/api" or caminho.startswith("/api/")
        if da_api or request.method not in ("GET", "HEAD"):
            return await responder_erro_http(request, erro)
        return HTMLResponse(pagina, status_code=404, headers=SEM_GUARDAR)

    return responder


def registrar_pagina(
    app: FastAPI, frontend: Path, url_publica: str, ler_catalogo: LerCatalogo
) -> None:
    rotas = APIRouter(include_in_schema=False)
    _rotas_da_loja(rotas, ler_modelo(frontend / "index.html"), url_publica, ler_catalogo)
    _rotas_do_painel(rotas, (frontend / "painel.html").read_text(encoding="utf-8"))
    rotas.add_api_route("/robots.txt", _robots, methods=LEITURA)
    for arquivo in frontend.iterdir():
        if arquivo.is_file() and arquivo.suffix != ".html":
            _rota_de_arquivo(rotas, arquivo)
    app.include_router(rotas)
    app.mount("/assets", ArquivosImutaveis(directory=frontend / "assets"), name="assets")
    nao_encontrada = (frontend / "nao-encontrada.html").read_text(encoding="utf-8")
    app.exception_handler(404)(_responder_404(nao_encontrada))
