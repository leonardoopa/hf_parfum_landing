"""Formato de `GET /api/catalogo`, conforme docs/contrato-api.md."""

from typing import Self

from pydantic import BaseModel

from hf.modelo.dominio.catalogo import MINIMO_ATACADO, PRECOS_DO_ATACADO, Catalogo, Genero, Perfume

ENDERECO_DAS_FOTOS = "/fotos"


class PerfumeResposta(BaseModel):
    codigo: str
    ref: str
    notas: str
    genero: Genero
    esgotado: list[int]
    foto: str | None

    @classmethod
    def de(cls, perfume: Perfume) -> Self:
        return cls(
            codigo=perfume.codigo,
            ref=perfume.ref,
            notas=perfume.notas,
            genero=perfume.genero,
            esgotado=sorted(perfume.esgotado),
            foto=f"{ENDERECO_DAS_FOTOS}/{perfume.foto}" if perfume.foto else None,
        )


class CatalogoResposta(BaseModel):
    whatsapp: str
    minimo_atacado: int
    originais: bool
    precos: dict[int, int]
    precos_atacado: dict[int, int]
    perfumes: list[PerfumeResposta]

    @classmethod
    def de(cls, catalogo: Catalogo, *, whatsapp: str, originais: bool) -> Self:
        return cls(
            whatsapp=whatsapp,
            minimo_atacado=MINIMO_ATACADO,
            originais=originais,
            precos=catalogo.precos,
            precos_atacado=PRECOS_DO_ATACADO,
            perfumes=[PerfumeResposta.de(perfume) for perfume in catalogo.perfumes],
        )
