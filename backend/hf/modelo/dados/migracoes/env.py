from alembic import context

import hf.modelo.dados.tabelas  # noqa: F401  registra as tabelas
from hf.config import ler_configuracao
from hf.modelo.dados.base import Base, conexao_de_migracao

url = context.config.get_main_option("sqlalchemy.url") or ler_configuracao().banco
with conexao_de_migracao(url) as conexao:
    context.configure(connection=conexao, target_metadata=Base.metadata, render_as_batch=True)
    with context.begin_transaction():
        context.run_migrations()
