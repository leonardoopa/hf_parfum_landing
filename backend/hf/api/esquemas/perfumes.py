"""Formato dos perfumes e preços do painel, conforme docs/contrato-api.md."""

from typing import Annotated, Literal, Self

from pydantic import AfterValidator, BaseModel, Field, StringConstraints

from hf.api.esquemas.catalogo import PerfumeResposta
from hf.api.esquemas.vendas import gravavel
from hf.dominio.catalogo import DadosDoPerfume, Genero, PerfumeNoPainel, Precos

PRECO_MINIMO = 100
PRECO_MAXIMO = 10_000_000

# O padrão é conferido antes de passar para maiúsculas.
Codigo = Annotated[
    str,
    StringConstraints(strip_whitespace=True, to_upper=True, pattern=r"^[Hh][Ff][0-9]{2,4}$"),
]
Referencia = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=60),
    AfterValidator(gravavel),
]
Notas = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=80),
    AfterValidator(gravavel),
]
Preco = Annotated[int, Field(ge=PRECO_MINIMO, le=PRECO_MAXIMO)]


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
    esgotado: list[Literal[100, 30]]
    oculto: bool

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
    perfumes: list[PerfumePainelResposta]

    @classmethod
    def de(cls, precos: Precos, itens: list[PerfumeNoPainel]) -> Self:
        perfumes = [PerfumePainelResposta.do_painel(item) for item in itens]
        return cls(precos=precos, perfumes=perfumes)
