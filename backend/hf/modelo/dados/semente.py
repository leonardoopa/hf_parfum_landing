"""Catálogo inicial, carregado só em banco novo."""

import hashlib
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from hf.modelo.dados.tabelas import PerfumeDB, PrecoDB
from hf.modelo.dominio.catalogo import PRECOS_INICIAIS

PASTA_SEMENTE = Path(__file__).parents[3] / "seed"


def _copiar_foto(codigo: str, semente: Path, pasta_fotos: Path) -> str | None:
    original = semente / "originais" / f"{codigo}.webp"
    if not original.is_file():
        return None
    conteudo = original.read_bytes()
    nome = f"{codigo}-{hashlib.sha256(conteudo).hexdigest()[:8]}.webp"
    (pasta_fotos / nome).write_bytes(conteudo)
    return nome


def _ler_perfumes(semente: Path, pasta_fotos: Path) -> list[PerfumeDB]:
    linhas = (semente / "catalogo.txt").read_text(encoding="utf-8").splitlines()
    perfumes = []
    for linha in linhas:
        codigo, genero, ref, notas = linha.split("|")
        foto = _copiar_foto(codigo, semente, pasta_fotos)
        perfumes.append(PerfumeDB(codigo=codigo, genero=genero, ref=ref, notas=notas, foto=foto))
    return perfumes


def semear(sessao: Session, pasta_fotos: Path, semente: Path = PASTA_SEMENTE) -> None:
    """Sem preços, o banco é novo. Depois disso, o dono é quem manda no catálogo."""
    pasta_fotos.mkdir(parents=True, exist_ok=True)
    if sessao.scalars(select(PrecoDB).limit(1)).first() is not None:
        return
    sessao.add_all(PrecoDB(ml=ml, centavos=valor) for ml, valor in PRECOS_INICIAIS.items())
    sessao.add_all(_ler_perfumes(semente, pasta_fotos))
    sessao.commit()
