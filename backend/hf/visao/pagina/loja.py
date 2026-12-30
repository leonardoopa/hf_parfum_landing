"""Páginas da loja: o HTML do Vite já com o catálogo e os dados de compartilhamento."""

import re
from pathlib import Path

from hf.visao.esquemas.catalogo import CatalogoResposta
from hf.visao.pagina.anuncio import Anuncio, metadados
from hf.visao.pagina.casca import ajustar_a_rota, preencher

MARCA_DOS_METADADOS = "<!--metadados-->"
MARCA_DOS_DADOS = "<!--dados-->"
TITULO_DO_MODELO = re.compile(r"[ \t]*<title>.*?</title>\n?", re.DOTALL)
ESCAPES_DO_JSON = str.maketrans({"<": "\\u003c", ">": "\\u003e", "&": "\\u0026"})


def ler_modelo(arquivo: Path) -> str:
    modelo = arquivo.read_text(encoding="utf-8")
    for marca in (MARCA_DOS_METADADOS, MARCA_DOS_DADOS):
        if marca not in modelo:
            raise RuntimeError(f"{arquivo.name} sem o marcador {marca}.")
    return modelo


def _embutir(pagina: str, catalogo: CatalogoResposta) -> str:
    """Sem `<`, `>` e `&` no texto, nenhum dado fecha o elemento antes da hora."""
    dados = catalogo.model_dump_json().translate(ESCAPES_DO_JSON)
    bloco = f'<script id="dados" type="application/json">{dados}</script>'
    return pagina.replace(MARCA_DOS_DADOS, bloco)


class PaginaDaLoja:
    """O que não depende do catálogo é preparado uma vez só."""

    def __init__(self, modelo: str, anuncio: Anuncio, url_publica: str) -> None:
        sem_titulo = TITULO_DO_MODELO.sub("", ajustar_a_rota(modelo, anuncio.caminho))
        self._pronta = sem_titulo.replace(MARCA_DOS_METADADOS, metadados(anuncio, url_publica))

    def com(self, catalogo: CatalogoResposta) -> str:
        return _embutir(preencher(self._pronta, catalogo), catalogo)
