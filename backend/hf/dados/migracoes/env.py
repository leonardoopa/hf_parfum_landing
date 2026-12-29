from alembic import context

import hf.dados.modelos  # noqa: F401  registra as tabelas
from hf.config import ler_configuracao
from hf.dados.base import Base, criar_motor

url = context.config.get_main_option("sqlalchemy.url") or ler_configuracao().banco
motor = criar_motor(url)

with motor.connect() as conexao:
    context.configure(connection=conexao, target_metadata=Base.metadata, render_as_batch=True)
    with context.begin_transaction():
        context.run_migrations()

motor.dispose()
