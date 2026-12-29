"""Conta do dono e sessões no banco."""

from datetime import datetime

from sqlalchemy import delete, select
from sqlalchemy.orm import Session, sessionmaker

from hf.dados.modelos import ContaDB, SessaoDB
from hf.dados.repositorios.conexao import abrindo

# A loja tem um dono só.
ID_DA_CONTA = 1


class RepositorioContasSQL:
    def __init__(self, sessoes: sessionmaker[Session]) -> None:
        self._sessoes = sessoes

    def senha_hash(self) -> str | None:
        with abrindo(self._sessoes) as sessao:
            return sessao.scalar(select(ContaDB.senha_hash).where(ContaDB.id == ID_DA_CONTA))

    def gravar_senha(self, senha_hash: str, manter: str | None = None) -> None:
        """Na mesma transação, encerra todas as sessões, menos a de `manter`."""
        encerrar = delete(SessaoDB)
        if manter is not None:
            encerrar = encerrar.where(SessaoDB.token_hash != manter)
        with abrindo(self._sessoes) as sessao:
            sessao.merge(ContaDB(id=ID_DA_CONTA, senha_hash=senha_hash))
            sessao.execute(encerrar)
            sessao.commit()

    def criar_sessao(self, token_hash: str, criada_em: datetime, expira_em: datetime) -> None:
        with abrindo(self._sessoes) as sessao:
            sessao.add(SessaoDB(token_hash=token_hash, criada_em=criada_em, expira_em=expira_em))
            sessao.commit()

    def expiracao_de(self, token_hash: str) -> datetime | None:
        consulta = select(SessaoDB.expira_em).where(SessaoDB.token_hash == token_hash)
        with abrindo(self._sessoes) as sessao:
            return sessao.scalar(consulta)

    def apagar_sessao(self, token_hash: str) -> None:
        with abrindo(self._sessoes) as sessao:
            sessao.execute(delete(SessaoDB).where(SessaoDB.token_hash == token_hash))
            sessao.commit()

    def apagar_vencidas(self, agora: datetime) -> None:
        with abrindo(self._sessoes) as sessao:
            sessao.execute(delete(SessaoDB).where(SessaoDB.expira_em <= agora))
            sessao.commit()
