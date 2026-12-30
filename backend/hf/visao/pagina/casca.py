"""O que o index.html mostra antes de o React montar, ajustado à rota e ao catálogo."""

import re

from hf.visao.esquemas.catalogo import CatalogoResposta

# A abertura é só do varejo: tem preço de varejo e chama para o catálogo.
ABERTURA = re.compile(r"[ \t]*<!--abertura-->.*?<!--/abertura-->\n?", re.DOTALL)
ABA = re.compile(r"<a\b[^>]*\bdata-rota=[^>]*>")
PAGINA_ATUAL = re.compile(r'\s+aria-current="page"')
VALOR = re.compile(
    r'(<span\b[^>]*\bdata-(?:total\b|preco="(?P<ml>\d+)")[^>]*>).*?(</span\s*>)', re.DOTALL
)


def reais(centavos: int) -> str:
    """Como `reais` em frontend/src/dominio/dinheiro.ts: sem casas quando os centavos são zero."""
    inteiros, resto = divmod(centavos, 100)
    valor = f"{inteiros:,}".replace(",", ".")
    return f"R$ {valor},{resto:02}" if resto else f"R$ {valor}"


def _marcar_aba(pagina: str, rota: str) -> str:
    def ajustar(achado: re.Match[str]) -> str:
        aba = PAGINA_ATUAL.sub("", achado[0])
        atual = f'data-rota="{rota}"' in aba
        return f'{aba[:-1]} aria-current="page">' if atual else aba

    return ABA.sub(ajustar, pagina)


def ajustar_a_rota(modelo: str, rota: str) -> str:
    if rota == "/":
        return modelo
    return _marcar_aba(ABERTURA.sub("", modelo), rota)


def preencher(pagina: str, catalogo: CatalogoResposta) -> str:
    """Total de perfumes e preços de varejo, onde o HTML marcar."""

    def valor(achado: re.Match[str]) -> str:
        ml = achado["ml"]
        texto = reais(catalogo.precos[int(ml)]) if ml else str(len(catalogo.perfumes))
        return f"{achado[1]}{texto}{achado[3]}"

    return VALOR.sub(valor, pagina)
