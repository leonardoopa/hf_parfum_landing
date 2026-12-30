import hashlib
import hmac
import secrets
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta

import pytest
from fastapi import FastAPI
from sqlalchemy import select
from sqlalchemy.orm import Session

from hf.modelo.dados.repositorios.contas import RepositorioContasSQL
from hf.modelo.dados.tabelas import ContaDB, SessaoDB
from hf.modelo.dominio.erros import ErroDeNegocio
from hf.modelo.servicos.acesso import ServicoAcesso

CHAVE = "k" * 32


class Relogio:
    agora = datetime(2026, 1, 1, tzinfo=UTC)

    def __call__(self) -> datetime:
        return self.agora


class ContasComTrocaNoMeio(RepositorioContasSQL):
    """A senha muda depois de conferida e antes de a sessão ser gravada."""

    def criar_sessao(
        self, token_hash: str, senha_verificada: str, criada_em: datetime, expira_em: datetime
    ) -> bool:
        self.gravar_senha("hash-da-senha-nova")
        return super().criar_sessao(token_hash, senha_verificada, criada_em, expira_em)


class ContasComRedefinicaoNoMeio(RepositorioContasSQL):
    """O comando do servidor grava outra senha depois de a atual ser conferida."""

    def trocar_senha(self, senha_verificada: str, senha_hash: str, manter: str) -> bool:
        self.gravar_senha("hash-do-comando")
        agora = datetime.now(UTC)
        self.criar_sessao("sessao-nova", "hash-do-comando", agora, agora)
        return super().trocar_senha(senha_verificada, senha_hash, manter)


class ArgonLento:
    """Anota quantas conferências rodaram ao mesmo tempo."""

    def __init__(self) -> None:
        self.ao_mesmo_tempo = 0
        self.maximo = 0
        self._trava = threading.Lock()

    def verify(self, _hash: str, _senha: bytes) -> bool:
        with self._trava:
            self.ao_mesmo_tempo += 1
            self.maximo = max(self.maximo, self.ao_mesmo_tempo)
        time.sleep(0.05)
        with self._trava:
            self.ao_mesmo_tempo -= 1
        return True


@pytest.fixture
def relogio() -> Relogio:
    return Relogio()


@pytest.fixture
def servico(app: FastAPI, relogio: Relogio) -> ServicoAcesso:
    return ServicoAcesso(RepositorioContasSQL(app.state.sessoes), CHAVE, relogio)


@pytest.mark.parametrize("tamanho", [10, 200])
def test_senha_nos_limites(servico: ServicoAcesso, tamanho: int) -> None:
    servico.definir_senha("a" * tamanho)

    assert servico.conferir(servico.entrar("a" * tamanho))


def test_sessao_vence_em_30_dias(servico: ServicoAcesso, relogio: Relogio, sessao: Session) -> None:
    senha = secrets.token_urlsafe(16)
    servico.definir_senha(senha)
    token = servico.entrar(senha)

    relogio.agora += timedelta(days=30, seconds=-1)
    assert servico.conferir(token)
    relogio.agora += timedelta(seconds=1)
    assert not servico.conferir(token)

    servico.entrar(senha)
    assert len(sessao.scalars(select(SessaoDB)).all()) == 1


def test_token_nao_fica_em_claro(servico: ServicoAcesso, sessao: Session) -> None:
    senha = secrets.token_urlsafe(16)
    servico.definir_senha(senha)

    token = servico.entrar(senha)

    esperado = hmac.new(CHAVE.encode(), token.encode(), hashlib.sha256).hexdigest()
    assert sessao.scalars(select(SessaoDB.token_hash)).all() == [esperado]
    guardada = sessao.scalars(select(ContaDB.senha_hash)).one()
    assert guardada.startswith("$argon2")
    assert senha not in guardada


def test_senha_trocada_durante_a_entrada_nao_cria_sessao(app: FastAPI, sessao: Session) -> None:
    servico = ServicoAcesso(ContasComTrocaNoMeio(app.state.sessoes), CHAVE)
    senha = secrets.token_urlsafe(16)
    servico.definir_senha(senha)

    with pytest.raises(ErroDeNegocio) as recusa:
        servico.entrar(senha)

    assert recusa.value.status == 401
    assert sessao.scalars(select(SessaoDB)).all() == []


def test_senha_redefinida_durante_a_troca_nao_e_sobrescrita(app: FastAPI, sessao: Session) -> None:
    servico = ServicoAcesso(ContasComRedefinicaoNoMeio(app.state.sessoes), CHAVE)
    senha = secrets.token_urlsafe(16)
    servico.definir_senha(senha)
    token = servico.entrar(senha)

    with pytest.raises(ErroDeNegocio) as recusa:
        servico.trocar_senha(token, senha, secrets.token_urlsafe(16))

    assert (recusa.value.status, recusa.value.campo) == (422, "atual")
    assert sessao.scalars(select(ContaDB.senha_hash)).one() == "hash-do-comando"
    assert sessao.scalars(select(SessaoDB.token_hash)).all() == ["sessao-nova"]


def test_no_maximo_duas_conferencias_de_senha_juntas(
    servico: ServicoAcesso, monkeypatch: pytest.MonkeyPatch
) -> None:
    argon = ArgonLento()
    servico.definir_senha("a" * 12)
    monkeypatch.setattr("hf.modelo.servicos.acesso._SENHAS", argon)

    with ThreadPoolExecutor(6) as juntas:
        list(juntas.map(servico.entrar, ["a" * 12] * 6))

    assert argon.maximo == 2
