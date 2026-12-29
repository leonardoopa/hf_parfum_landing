from pathlib import Path

from alembic import command
from alembic.autogenerate import compare_metadata
from alembic.runtime.migration import MigrationContext
from sqlalchemy import create_engine, inspect, text

from hf.dados.base import Base, configuracao_alembic, criar_sessoes, migrar

TABELAS = {
    "perfumes",
    "precos",
    "pedidos",
    "itens_pedido",
    "vendas",
    "itens_venda",
    "conta",
    "sessoes",
}


def _tabelas(url: str) -> set[str]:
    return set(inspect(create_engine(url)).get_table_names()) - {"alembic_version"}


def test_migracao_sobe_e_desce(tmp_path: Path) -> None:
    url = f"sqlite:///{tmp_path / 'novo' / 'hf.db'}"

    migrar(url)
    assert _tabelas(url) == TABELAS
    command.downgrade(configuracao_alembic(url), "base")
    assert _tabelas(url) == set()
    migrar(url)
    assert _tabelas(url) == TABELAS


def test_migracao_acompanha_os_modelos(tmp_path: Path) -> None:
    url = f"sqlite:///{tmp_path / 'hf.db'}"
    migrar(url)

    with create_engine(url).connect() as conexao:
        diferencas = compare_metadata(MigrationContext.configure(conexao), Base.metadata)

    assert diferencas == []


def test_ajustes_do_sqlite(tmp_path: Path) -> None:
    sessoes = criar_sessoes(f"sqlite:///{tmp_path / 'hf.db'}")

    with sessoes() as sessao:
        valores = [
            sessao.execute(text(f"PRAGMA {nome}")).scalar()
            for nome in ("journal_mode", "foreign_keys", "busy_timeout")
        ]

    assert valores == ["wal", 1, 5000]
