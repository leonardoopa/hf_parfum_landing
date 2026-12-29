import hashlib
import hmac
import secrets
from collections.abc import Iterator
from datetime import UTC, datetime, timedelta

import pytest
from fastapi import FastAPI
from fastapi.routing import iter_route_contexts
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from hf.app import criar_app
from hf.config import Configuracao
from hf.dados.modelos import ContaDB, SessaoDB
from hf.dados.repositorios.contas import RepositorioContasSQL
from hf.servicos.acesso import ServicoAcesso

ORIGEM = {"origin": "http://localhost:8000"}
SEM_SESSAO_DE_PROPOSITO = {("POST", "/api/painel/entrar")}
CHAVE = "k" * 32


class Relogio:
    agora = datetime(2026, 1, 1, tzinfo=UTC)

    def __call__(self) -> datetime:
        return self.agora


@pytest.fixture
def relogio() -> Relogio:
    return Relogio()


@pytest.fixture
def servico(app: FastAPI, relogio: Relogio) -> ServicoAcesso:
    return ServicoAcesso(RepositorioContasSQL(app.state.sessoes), CHAVE, relogio)


@pytest.fixture
def cliente_producao(config: Configuracao) -> Iterator[TestClient]:
    producao = config.model_copy(
        update={"producao": True, "chave": CHAVE, "url_publica": "https://loja.test"}
    )
    with TestClient(criar_app(producao), base_url="https://loja.test") as cliente:
        yield cliente


def entrar(cliente: TestClient, senha: str, origem: str = ORIGEM["origin"]) -> int:
    resposta = cliente.post("/api/painel/entrar", json={"senha": senha}, headers={"origin": origem})
    return resposta.status_code


def rotas_abertas(app: FastAPI, cliente: TestClient) -> tuple[int, list[str]]:
    """Chama sem sessão tudo o que existe no painel. Devolve quantas chamou e as que passaram."""
    chamadas, abertas = 0, []
    for rota in iter_route_contexts(app.routes):
        caminho = rota.path or ""
        if not caminho.startswith("/api/painel"):
            continue
        assert rota.methods, f"{caminho}: este teste não sabe conferir rota sem método"
        for metodo in rota.methods:
            if (metodo, caminho) in SEM_SESSAO_DE_PROPOSITO:
                continue
            chamadas += 1
            resposta = cliente.request(metodo, caminho.replace("{", "").replace("}", ""))
            if resposta.status_code != 401:
                abertas.append(f"{metodo} {caminho}")
    return chamadas, abertas


def test_painel_exige_sessao(app: FastAPI, cliente: TestClient) -> None:
    chamadas, abertas = rotas_abertas(app, cliente)

    assert chamadas >= 3
    assert abertas == []


def test_o_teste_acima_enxerga_rota_aberta(app: FastAPI, cliente: TestClient) -> None:
    app.add_api_route("/api/painel/aberta/{id}", lambda: None)

    assert rotas_abertas(app, cliente)[1] == ["GET /api/painel/aberta/{id}"]


def test_entrar_e_sair(cliente: TestClient, conta: str) -> None:
    resposta = cliente.post("/api/painel/entrar", json={"senha": conta}, headers=ORIGEM)

    assert resposta.status_code == 204
    cookie = resposta.headers["set-cookie"].lower()
    assert cookie.startswith("hf_sessao=")
    assert "httponly" in cookie
    assert "samesite=lax" in cookie
    assert "max-age=2592000" in cookie
    assert "secure" not in cookie
    assert cliente.get("/api/painel/eu").json() == {"ok": True}
    token = cliente.cookies["hf_sessao"]
    assert cliente.post("/api/painel/sair", headers=ORIGEM).status_code == 204
    assert "hf_sessao" not in cliente.cookies
    cliente.cookies.set("hf_sessao", token)
    assert cliente.get("/api/painel/eu").status_code == 401


def test_sem_conta_responde_como_senha_errada(cliente: TestClient) -> None:
    resposta = cliente.post("/api/painel/entrar", json={"senha": "x" * 12}, headers=ORIGEM)

    assert resposta.status_code == 401
    assert resposta.json() == {"erro": "Senha errada.", "campo": "senha"}


def test_cookie_secure_em_producao(cliente_producao: TestClient) -> None:
    senha = secrets.token_urlsafe(16)
    cliente_producao.app.state.servico_acesso.definir_senha(senha)  # type: ignore[attr-defined]

    resposta = cliente_producao.post(
        "/api/painel/entrar", json={"senha": senha}, headers={"origin": "https://loja.test"}
    )

    assert "secure" in resposta.headers["set-cookie"].lower()
    assert cliente_producao.get("/api/painel/eu").status_code == 200
    assert entrar(cliente_producao, senha, origem="http://localhost:5173") == 403


def test_senha_errada_limitada(cliente: TestClient, conta: str) -> None:
    for _ in range(10):
        assert entrar(cliente, "errada-errada") == 401

    assert entrar(cliente, "errada-errada") == 429
    assert entrar(cliente, conta) == 429


def test_acerto_zera_as_tentativas(cliente: TestClient, conta: str) -> None:
    for _ in range(9):
        entrar(cliente, "errada-errada")

    assert entrar(cliente, conta) == 204
    assert [entrar(cliente, "errada-errada") for _ in range(11)] == [401] * 10 + [429]


@pytest.mark.parametrize(
    "origem", [None, "null", "https://outro.test", "http://localhost.outro.test:8000"]
)
def test_escrita_sem_origem_certa(dono: TestClient, conta: str, origem: str | None) -> None:
    del dono.headers["origin"]
    cabecalhos = {} if origem is None else {"origin": origem}
    nova = {"atual": conta, "nova": "outra-senha-longa"}

    for caminho, corpo in [("entrar", {"senha": conta}), ("senha", nova), ("sair", None)]:
        resposta = dono.post(f"/api/painel/{caminho}", json=corpo, headers=cabecalhos)
        assert resposta.status_code == 403
    assert dono.get("/api/painel/eu").status_code == 200


@pytest.mark.parametrize("origem", ["http://localhost:5173", "http://127.0.0.1:5200"])
def test_origem_do_vite_vale_fora_de_producao(cliente: TestClient, conta: str, origem: str) -> None:
    assert entrar(cliente, conta, origem=origem) == 204


def test_trocar_senha_encerra_outras(cliente: TestClient, dono: TestClient, conta: str) -> None:
    assert entrar(cliente, conta) == 204
    nova = secrets.token_urlsafe(16)

    resposta = dono.post("/api/painel/senha", json={"atual": conta, "nova": nova})

    assert resposta.status_code == 204
    assert dono.get("/api/painel/eu").status_code == 200
    assert cliente.get("/api/painel/eu").status_code == 401
    assert entrar(cliente, conta) == 401
    assert entrar(cliente, nova) == 204


def test_trocar_com_senha_atual_errada(dono: TestClient) -> None:
    resposta = dono.post(
        "/api/painel/senha", json={"atual": "errada-errada", "nova": "outra-senha-longa"}
    )

    assert resposta.status_code == 422
    assert resposta.json()["campo"] == "atual"
    assert dono.get("/api/painel/eu").status_code == 200


@pytest.mark.parametrize("tamanho", [9, 201])
def test_senha_fora_do_tamanho(dono: TestClient, conta: str, tamanho: int) -> None:
    resposta = dono.post("/api/painel/senha", json={"atual": conta, "nova": "a" * tamanho})

    assert resposta.status_code == 422
    assert resposta.json()["campo"] == "nova"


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


def test_senha_com_caractere_ilegivel(dono: TestClient, conta: str) -> None:
    ilegivel = b'"\\ud800aaaaaaaaaaaa"'
    json = {"content-type": "application/json"}

    entrada = dono.post("/api/painel/entrar", content=b'{"senha":' + ilegivel + b"}", headers=json)
    troca = b'{"atual":"' + conta.encode() + b'","nova":' + ilegivel + b"}"
    resposta = dono.post("/api/painel/senha", content=troca, headers=json)

    assert entrada.status_code == 401
    assert (resposta.status_code, resposta.json()["campo"]) == (422, "nova")
