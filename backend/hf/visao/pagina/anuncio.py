"""O que aparece quando o endereço de uma página é compartilhado."""

from dataclasses import dataclass
from html import escape

from hf.modelo.dominio.catalogo import MINIMO_ATACADO


@dataclass(frozen=True)
class Anuncio:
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


def metadados(anuncio: Anuncio, url_publica: str) -> str:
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
