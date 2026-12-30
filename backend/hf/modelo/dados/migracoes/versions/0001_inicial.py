"""tabelas iniciais"""

import sqlalchemy as sa
from alembic import op

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    _criar_catalogo()
    _criar_pedidos()
    _criar_vendas()
    _criar_acesso()


def downgrade() -> None:
    for tabela in (
        "sessoes",
        "conta",
        "itens_venda",
        "vendas",
        "itens_pedido",
        "pedidos",
        "precos",
        "perfumes",
    ):
        op.drop_table(tabela)


def _criar_catalogo() -> None:
    op.create_table(
        "perfumes",
        sa.Column("codigo", sa.String(6), primary_key=True),
        sa.Column("ref", sa.String(120), nullable=False),
        sa.Column("notas", sa.String(200), nullable=False),
        sa.Column("genero", sa.String(1), nullable=False),
        sa.Column("esgotado", sa.JSON, nullable=False),
        sa.Column("oculto", sa.Boolean, nullable=False),
        sa.Column("foto", sa.String(60)),
    )
    op.create_table(
        "precos",
        sa.Column("ml", sa.Integer, primary_key=True, autoincrement=False),
        sa.Column("centavos", sa.Integer, nullable=False),
    )


def _criar_pedidos() -> None:
    op.create_table(
        "pedidos",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("uid", sa.String(36), nullable=False, unique=True),
        sa.Column("codigo", sa.String(4), nullable=False, index=True),
        sa.Column("tipo", sa.String(7), nullable=False),
        sa.Column("estado", sa.String(10), nullable=False, index=True),
        sa.Column("total", sa.Integer),
        sa.Column("total_visto", sa.Integer),
        sa.Column("criado_em", sa.DateTime, nullable=False),
    )
    op.create_table(
        "itens_pedido",
        sa.Column("id", sa.Integer, primary_key=True),
        _pai("pedido_id", "pedidos.id"),
        _perfume(),
        sa.Column("ml", sa.Integer, nullable=False),
        sa.Column("qtd", sa.Integer, nullable=False),
        sa.Column("preco", sa.Integer, nullable=False),
    )


def _criar_vendas() -> None:
    op.create_table(
        "vendas",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("chave", sa.String(36), unique=True),
        sa.Column("pedido_id", sa.Integer, sa.ForeignKey("pedidos.id"), index=True),
        sa.Column("canal", sa.String(9), nullable=False),
        sa.Column("tipo", sa.String(7), nullable=False),
        sa.Column("valor", sa.Integer, nullable=False),
        sa.Column("data", sa.Date, nullable=False, index=True),
        sa.Column("observacao", sa.String(500), nullable=False),
        sa.Column("criado_em", sa.DateTime, nullable=False),
        sa.Column("excluida_em", sa.DateTime),
    )
    op.create_table(
        "itens_venda",
        sa.Column("id", sa.Integer, primary_key=True),
        _pai("venda_id", "vendas.id"),
        _perfume(),
        sa.Column("ml", sa.Integer, nullable=False),
        sa.Column("qtd", sa.Integer, nullable=False),
    )


def _criar_acesso() -> None:
    op.create_table(
        "conta",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("senha_hash", sa.String(200), nullable=False),
    )
    op.create_table(
        "sessoes",
        sa.Column("token_hash", sa.String(64), primary_key=True),
        sa.Column("criada_em", sa.DateTime, nullable=False),
        sa.Column("expira_em", sa.DateTime, nullable=False),
    )


def _pai(coluna: str, alvo: str) -> sa.Column[int]:
    chave = sa.ForeignKey(alvo, ondelete="CASCADE")
    return sa.Column(coluna, sa.Integer, chave, nullable=False, index=True)


def _perfume() -> sa.Column[str]:
    chave = sa.ForeignKey("perfumes.codigo")
    return sa.Column("perfume_codigo", sa.String(6), chave, nullable=False, index=True)
