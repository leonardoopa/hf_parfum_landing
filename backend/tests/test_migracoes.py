import shutil
from pathlib import Path

import pytest
from alembic import command
from alembic.autogenerate import compare_metadata
from alembic.runtime.migration import MigrationContext
from sqlalchemy import create_engine, inspect, text

from hf.modelo.dados.base import (
    PASTA_MIGRACOES,
    Base,
    configuracao_alembic,
    criar_sessoes,
    migrar,
)
from hf.modelo.dados.tabelas import ItemPedidoDB, PedidoDB, PerfumeDB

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


def _migrar_com_revisao_extra(tmp_path: Path, url: str, corpo: str) -> None:
    """Roda o env.py de verdade, numa cópia das migrações com uma revisão a mais."""
    pasta = tmp_path / "migracoes"
    shutil.copytree(PASTA_MIGRACOES, pasta, ignore=shutil.ignore_patterns("__pycache__"))
    (pasta / "versions" / "9999_teste.py").write_text(
        "import sqlalchemy as sa\nfrom alembic import op\n"
        'revision = "9999"\ndown_revision = "0001"\n'
        f"def upgrade() -> None:\n    {corpo}\n"
    )
    config = configuracao_alembic(url)
    config.set_main_option("script_location", str(pasta))
    command.upgrade(config, "head")


def _banco_com_um_pedido(tmp_path: Path) -> str:
    url = f"sqlite:///{tmp_path / 'hf.db'}"
    migrar(url)
    with criar_sessoes(url)() as sessao:
        sessao.add(PerfumeDB(codigo="HF05", ref="r", notas="n", genero="m"))
        item = ItemPedidoDB(perfume_codigo="HF05", ml=100, qtd=1, preco=12000)
        sessao.add(PedidoDB(uid="u", codigo="K7P2", tipo="varejo", itens=[item]))
        sessao.commit()
    return url


def _contar(url: str, consulta: str) -> object:
    with criar_sessoes(url)() as sessao:
        return sessao.execute(text(consulta)).scalar()


def test_reconstruir_tabela_mae_mantem_as_filhas(tmp_path: Path) -> None:
    url = _banco_com_um_pedido(tmp_path)
    reconstruir = 'with op.batch_alter_table("pedidos", recreate="always"):\n        pass'

    _migrar_com_revisao_extra(tmp_path, url, reconstruir)

    assert _contar(url, "SELECT count(*) FROM itens_pedido") == 1
    assert _contar(url, "SELECT version_num FROM alembic_version") == "9999"


def test_migracao_que_deixa_orfaos_e_desfeita(tmp_path: Path) -> None:
    url = _banco_com_um_pedido(tmp_path)
    estragar = (
        'op.add_column("pedidos", sa.Column("extra", sa.Integer))\n'
        '    op.execute("DELETE FROM pedidos")'
    )

    with pytest.raises(RuntimeError, match="chaves estrangeiras"):
        _migrar_com_revisao_extra(tmp_path, url, estragar)

    assert _contar(url, "SELECT count(*) FROM pedidos") == 1
    assert _contar(url, "SELECT version_num FROM alembic_version") == "0001"
    assert _contar(url, "SELECT count(*) FROM pragma_table_info('pedidos') WHERE name='extra'") == 0
