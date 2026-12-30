"""Formato dos perfumes e preços do painel, conforme docs/contrato-api.md."""

from typing import Annotated, Self

from pydantic import AfterValidator, BaseModel, BeforeValidator, Field, StringConstraints

from hf.modelo.dominio.catalogo import (
    PRECOS_DO_ATACADO,
    DadosDoPerfume,
    Genero,
    PerfumeNoPainel,
    Precos,
)
from hf.visao.esquemas.catalogo import PerfumeResposta
from hf.visao.esquemas.pedidos import Mililitros
from hf.visao.esquemas.texto import gravavel, recusa, so_visiveis

PRECO_MINIMO = 100
PRECO_MAXIMO = 10_000_000
PRECO_RECUSADO = "O preço vai de R$ 1 a R$ 100.000, em centavos inteiros."
REFERENCIA_MAXIMA = 60
NOTAS_MAXIMAS = 80

# O padrão é conferido antes de passar para maiúsculas.
Codigo = Annotated[
    str,
    StringConstraints(strip_whitespace=True, to_upper=True, pattern=r"^[Hh][Ff][0-9]{2,4}$"),
]


def _texto_curto(maximo: int, mensagem: str) -> object:
    def conferir(texto: str) -> str:
        if not 1 <= len(texto) <= maximo:
            raise recusa(mensagem)
        return texto

    return AfterValidator(conferir)


Referencia = Annotated[
    str,
    StringConstraints(strip_whitespace=True),
    AfterValidator(gravavel),
    AfterValidator(so_visiveis),
    _texto_curto(REFERENCIA_MAXIMA, f"A referência tem de 1 a {REFERENCIA_MAXIMA} caracteres."),
]
Notas = Annotated[
    str,
    StringConstraints(strip_whitespace=True),
    AfterValidator(gravavel),
    AfterValidator(so_visiveis),
    _texto_curto(NOTAS_MAXIMAS, f"As características têm de 1 a {NOTAS_MAXIMAS} caracteres."),
]


def _preco(valor: object) -> object:
    """`true`, "100" e 100.0 passariam como número."""
    if type(valor) is not int or not PRECO_MINIMO <= valor <= PRECO_MAXIMO:
        raise recusa(PRECO_RECUSADO)
    return valor


Preco = Annotated[int, BeforeValidator(_preco)]


class PerfumeNovo(BaseModel):
    codigo: Codigo
    ref: Referencia
    notas: Notas
    genero: Genero

    def para_dominio(self) -> DadosDoPerfume:
        return DadosDoPerfume(ref=self.ref, notas=self.notas, genero=self.genero)


class PerfumeEditado(BaseModel):
    ref: Referencia
    notas: Notas
    genero: Genero
    esgotado: list[Mililitros]
    oculto: bool = Field(strict=True)

    def para_dominio(self) -> DadosDoPerfume:
        return DadosDoPerfume(
            ref=self.ref,
            notas=self.notas,
            genero=self.genero,
            esgotado=frozenset(self.esgotado),
            oculto=self.oculto,
        )


class NovosPrecos(BaseModel):
    ml_100: Preco = Field(alias="100")
    ml_30: Preco = Field(alias="30")

    def para_dominio(self) -> Precos:
        return {100: self.ml_100, 30: self.ml_30}


class PerfumePainelResposta(PerfumeResposta):
    oculto: bool
    usado: bool

    @classmethod
    def do_painel(cls, item: PerfumeNoPainel) -> Self:
        publico = PerfumeResposta.de(item.perfume).model_dump()
        return cls(**publico, oculto=item.perfume.oculto, usado=item.usado)


class PerfumesDoPainel(BaseModel):
    precos: dict[int, int]
    precos_atacado: dict[int, int]
    perfumes: list[PerfumePainelResposta]

    @classmethod
    def de(cls, precos: Precos, itens: list[PerfumeNoPainel]) -> Self:
        perfumes = [PerfumePainelResposta.do_painel(item) for item in itens]
        return cls(precos=precos, precos_atacado=PRECOS_DO_ATACADO, perfumes=perfumes)
