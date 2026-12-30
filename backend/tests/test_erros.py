import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import BaseModel

from hf.controle.erros import OrigemRecusada, TentativasDemais
from hf.modelo.dominio.catalogo import PerfumeInexistente
from hf.modelo.dominio.erros import (
    Conflito,
    CredencialRecusada,
    ErroDeNegocio,
    GrandeDemais,
    NaoEncontrado,
)


class Entrada(BaseModel):
    qtd: int


@pytest.fixture
def cliente_de_erros(app: FastAPI) -> TestClient:
    @app.post("/teste/validar")
    def validar(entrada: Entrada) -> None:
        raise Conflito("Esse código já existe.", campo="codigo")

    return TestClient(app)


def test_erro_de_negocio(cliente_de_erros: TestClient) -> None:
    resposta = cliente_de_erros.post("/teste/validar", json={"qtd": 1})

    assert resposta.status_code == 409
    assert resposta.json() == {"erro": "Esse código já existe.", "campo": "codigo"}


@pytest.mark.parametrize(
    ("erro", "status"),
    [
        (CredencialRecusada("Não."), 401),
        (OrigemRecusada("Não."), 403),
        (NaoEncontrado("Não."), 404),
        (PerfumeInexistente(), 404),
        (Conflito("Não."), 409),
        (GrandeDemais("Não."), 413),
        (ErroDeNegocio("Não."), 422),
        (TentativasDemais("Não."), 429),
    ],
    ids=lambda valor: type(valor).__name__ if isinstance(valor, Exception) else str(valor),
)
def test_cada_recusa_tem_o_seu_codigo(app: FastAPI, erro: ErroDeNegocio, status: int) -> None:
    @app.get("/teste/recusar")
    def recusar() -> None:
        raise erro

    assert TestClient(app).get("/teste/recusar").status_code == status


@pytest.mark.parametrize(
    ("corpo", "erro", "campo"),
    [
        ('{"qtd": "x"}', "Valor inválido.", "qtd"),
        ("{}", "Preencha este campo.", "qtd"),
        ("{", "Não foi possível ler o que foi enviado.", None),
    ],
)
def test_erro_de_validacao(
    cliente_de_erros: TestClient, corpo: str, erro: str, campo: str | None
) -> None:
    resposta = cliente_de_erros.post(
        "/teste/validar", content=corpo, headers={"content-type": "application/json"}
    )

    assert resposta.status_code == 422
    assert resposta.json() == {"erro": erro, "campo": campo}


def test_rota_inexistente(cliente: TestClient) -> None:
    resposta = cliente.get("/api/nada")

    assert resposta.status_code == 404
    assert resposta.json() == {"erro": "Não encontramos o que você procura.", "campo": None}


def test_erro_inesperado(app: FastAPI) -> None:
    @app.get("/teste/quebrar")
    def quebrar() -> None:
        raise RuntimeError("detalhe interno")

    resposta = TestClient(app, raise_server_exceptions=False).get("/teste/quebrar")

    assert resposta.status_code == 500
    assert resposta.json() == {"erro": "Não foi possível concluir. Tente de novo.", "campo": None}
    # A exceção segue até o servidor, que registra o traceback.
    with pytest.raises(RuntimeError, match="detalhe interno"):
        TestClient(app).get("/teste/quebrar")
