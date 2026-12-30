import os
import secrets
from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from hf.app import criar_app
from hf.config import Configuracao


@pytest.fixture(autouse=True)
def ambiente_limpo(monkeypatch: pytest.MonkeyPatch) -> None:
    for nome in [n for n in os.environ if n.upper().startswith("HF_")]:
        monkeypatch.delenv(nome)


@pytest.fixture
def config(tmp_path: Path) -> Configuracao:
    return Configuracao(
        dados=tmp_path, banco=f"sqlite:///{tmp_path / 'hf.db'}", whatsapp="5581999030349"
    )


@pytest.fixture
def app(config: Configuracao) -> FastAPI:
    return criar_app(config)


@pytest.fixture
def cliente(app: FastAPI) -> Iterator[TestClient]:
    with TestClient(app) as cliente:
        yield cliente


@pytest.fixture
def cliente_sem_originais(config: Configuracao) -> Iterator[TestClient]:
    with TestClient(criar_app(config.model_copy(update={"originais": False}))) as cliente:
        yield cliente


@pytest.fixture
def sessao(app: FastAPI) -> Iterator[Session]:
    with app.state.sessoes() as sessao:
        yield sessao


@pytest.fixture
def conta(app: FastAPI) -> str:
    """Cria a conta do dono e devolve a senha."""
    senha = secrets.token_urlsafe(16)
    app.state.servicos.acesso.definir_senha(senha)
    return senha


@pytest.fixture
def dono(app: FastAPI, config: Configuracao, conta: str) -> Iterator[TestClient]:
    """Painel já autenticado, com o `Origin` do site."""
    with TestClient(app, headers={"origin": config.url_publica}) as dono:
        assert dono.post("/api/painel/entrar", json={"senha": conta}).status_code == 204
        yield dono
