"""O modelo não conhece quem o usa. Cada camada só importa o que está nesta tabela."""

import ast
from collections.abc import Iterator
from pathlib import Path

import pytest

HF = Path(__file__).parents[1] / "hf"
DA_WEB = ("fastapi", "starlette")
DO_BANCO = ("sqlalchemy", "alembic", "sqlite3")

# Para cada pasta, o que ela não pode importar.
PROIBIDO = {
    "modelo": ("hf.visao", "hf.controle", "hf.montagem", "hf.app", *DA_WEB),
    "modelo/dominio": ("hf.modelo.servicos", "hf.modelo.dados", "hf.config", "pydantic", *DO_BANCO),
    "modelo/servicos": ("hf.modelo.dados", "hf.config", "pydantic", *DO_BANCO),
    "modelo/dados/repositorios": ("hf.modelo.servicos",),
    "visao": ("hf.controle", "hf.modelo.servicos", "hf.modelo.dados", "hf.montagem", "hf.app"),
    "controle": ("hf.modelo.dados", "hf.montagem", "hf.app", *DO_BANCO),
}


def _importados(arquivo: Path) -> Iterator[str]:
    for no in ast.walk(ast.parse(arquivo.read_text(encoding="utf-8"))):
        if isinstance(no, ast.Import):
            yield from (nome.name for nome in no.names)
        elif isinstance(no, ast.ImportFrom) and no.module:
            yield no.module
            yield from (f"{no.module}.{nome.name}" for nome in no.names)


def _pertence(modulo: str, pacote: str) -> bool:
    return modulo == pacote or modulo.startswith(f"{pacote}.")


@pytest.mark.parametrize(("pasta", "proibidos"), PROIBIDO.items(), ids=PROIBIDO.keys())
def test_camada_nao_importa_o_que_nao_deve(pasta: str, proibidos: tuple[str, ...]) -> None:
    arquivos = list((HF / pasta).rglob("*.py"))
    assert arquivos, f"a pasta {pasta} mudou de lugar"

    achados = {
        f"{arquivo.relative_to(HF)}: {modulo}"
        for arquivo in arquivos
        for modulo in _importados(arquivo)
        if any(_pertence(modulo, proibido) for proibido in proibidos)
    }

    assert not achados
