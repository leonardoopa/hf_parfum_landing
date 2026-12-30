"""Conta do dono e sessões no banco."""

from datetime import datetime

from sqlalchemy import delete, insert, literal, select, update
from sqlalchemy.orm import Session, sessionmaker

from hf.modelo.dados.base import DataHoraUTC
from hf.modelo.dados.repositorios.conexao import abrindo
from hf.modelo.dados.tabelas import ContaDB, SessaoDB

# A loja tem um dono só.
ID_DA_CONTA = 1


class RepositorioContasSQL:
    def __init__(self, sessoes: sessionmaker[Session]) -> None:
        self._sessoes = sessoes

    def senha_hash(self) -> str | None:
        with abrindo(self._sessoes) as sessao:
            return sessao.scalar(select(ContaDB.senha_hash).where(ContaDB.id == ID_DA_CONTA))

    def gravar_senha(self, senha_hash: str) -> None:
        """Na mesma transação, encerra todas as sessões."""
        with abrindo(self._sessoes) as sessao:
            sessao.merge(ContaDB(id=ID_DA_CONTA, senha_hash=senha_hash))
            sessao.execute(delete(SessaoDB))
            sessao.commit()

    def trocar_senha(self, senha_verificada: str, senha_hash: str, manter: str) -> bool:
        """Falso, sem mexer em nada, se a senha mudou depois de conferida.

        Quando troca, encerra na mesma transação as sessões que não são a de `manter`.
        """
        comando = (
            update(ContaDB)
            .where(ContaDB.id == ID_DA_CONTA, ContaDB.senha_hash == senha_verificada)
            .values(senha_hash=senha_hash)
            .returning(ContaDB.id)
        )
        with abrindo(self._sessoes) as sessao:
            if sessao.scalar(comando) is None:
                return False
            sessao.execute(delete(SessaoDB).where(SessaoDB.token_hash != manter))
            sessao.commit()
        return True

    def criar_sessao(
        self, token_hash: str, senha_verificada: str, criada_em: datetime, expira_em: datetime
    ) -> bool:
        """Num comando só: falso se a senha mudou depois de conferida."""
        linha = select(
            literal(token_hash), literal(criada_em, DataHoraUTC), literal(expira_em, DataHoraUTC)
        ).where(ContaDB.id == ID_DA_CONTA, ContaDB.senha_hash == senha_verificada)
        comando = (
            insert(SessaoDB)
            .from_select(["token_hash", "criada_em", "expira_em"], linha)
            .returning(SessaoDB.token_hash)
        )
        with abrindo(self._sessoes) as sessao:
            criada = sessao.scalar(comando) is not None
            sessao.commit()
        return criada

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
