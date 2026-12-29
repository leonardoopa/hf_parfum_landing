import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import BaseModel

from hf.dominio.erros import ErroDeNegocio


class Entrada(BaseModel):
    qtd: int


@pytest.fixture
def cliente_de_erros(app: FastAPI) -> TestClient:
    @app.post("/teste/validar")
    def validar(entrada: Entrada) -> None:
        raise ErroDeNegocio("Esse código já existe.", campo="codigo", status=409)

    return TestClient(app)


def test_erro_de_negocio(cliente_de_erros: TestClient) -> None:
    resposta = cliente_de_erros.post("/teste/validar", json={"qtd": 1})

    assert resposta.status_code == 409
    assert resposta.json() == {"erro": "Esse código já existe.", "campo": "codigo"}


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
