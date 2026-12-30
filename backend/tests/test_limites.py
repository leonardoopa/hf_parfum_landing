import asyncio
import uuid
from collections.abc import Iterator
from typing import Any

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError
from sqlalchemy.orm import Session
from starlette.types import Message, Receive, Scope, Send

from hf.app import criar_app
from hf.config import Configuracao
from hf.controle.intermediarios.corpo import LimiteDeCorpo, RegraDeCorpo
from hf.controle.janela import LimitePorJanela
from hf.modelo.dados.base import Base

PROXY = "10.0.0.1"


class Relogio:
    agora = 0.0

    def __call__(self) -> float:
        return self.agora


def pedido() -> dict[str, Any]:
    return {
        "id": str(uuid.uuid4()),
        "codigo": "K7P2",
        "total": 13000,
        "itens": [{"codigo": "HF05", "ml": 100, "qtd": 1}],
    }


def esgotar(cliente: TestClient, **cabecalhos: str) -> None:
    enviado = pedido()
    for _ in range(60):
        assert cliente.post("/api/pedidos", json=enviado, headers=cabecalhos).is_success


def status_de(cliente: TestClient, encaminhado: str) -> int:
    cabecalhos = {"x-forwarded-for": encaminhado}
    return cliente.post("/api/pedidos", json=pedido(), headers=cabecalhos).status_code


@pytest.fixture
def cliente_com_proxy(config: Configuracao) -> Iterator[TestClient]:
    ajustada = config.model_copy(update={"proxies_confiaveis": "10.0.0.0/24, 192.168.0.9"})
    with TestClient(criar_app(ajustada), client=(PROXY, 5000)) as cliente:
        yield cliente


def test_janela_desliza() -> None:
    relogio = Relogio()
    limite = LimitePorJanela(2, 10, relogio)

    assert limite.registrar("a")
    relogio.agora = 5
    assert limite.registrar("a")
    assert not limite.registrar("a")
    assert limite.registrar("b")
    relogio.agora = 10
    assert limite.registrar("a")
    assert not limite.registrar("a")


def test_limpar_zera_a_chave() -> None:
    limite = LimitePorJanela(1, 10, Relogio())
    limite.registrar("a")

    limite.limpar("a")
    limite.limpar("nunca vista")

    assert limite.registrar("a")


def test_chaves_vencidas_sao_apagadas() -> None:
    relogio = Relogio()
    limite = LimitePorJanela(5, 10, relogio)
    for chave in ("a", "b", "c"):
        limite.registrar(chave)

    relogio.agora = 20
    limite.registrar("d")

    assert len(limite) == 1


def test_corpo_grande(cliente: TestClient) -> None:
    grande = b" " * (64 * 1024 + 1)
    json = {"content-type": "application/json"}

    declarado = cliente.post("/api/pedidos", content=grande, headers=json)
    em_partes = cliente.post(
        "/api/pedidos", content=iter([grande[:100], grande[100:]]), headers=json
    )

    assert "content-length" not in em_partes.request.headers
    for resposta in (declarado, em_partes):
        assert resposta.status_code == 413
        assert resposta.json() == {"erro": "Este pedido é grande demais.", "campo": None}


def test_corpo_no_limite_passa(cliente: TestClient) -> None:
    justo = b"{}".ljust(64 * 1024)

    resposta = cliente.post(
        "/api/pedidos", content=justo, headers={"content-type": "application/json"}
    )

    assert resposta.status_code == 422


def test_leitura_para_assim_que_passa_do_limite() -> None:
    lidos: list[int] = []
    enviadas: list[Message] = []

    async def receive() -> Message:
        lidos.append(1)
        return {"type": "http.request", "body": b"x" * 4, "more_body": True}

    async def send(mensagem: Message) -> None:
        enviadas.append(mensagem)

    async def app(_: Scope, __: Receive, ___: Send) -> None:
        raise AssertionError("A rota não podia ser chamada.")

    limite = LimiteDeCorpo(app, [RegraDeCorpo("/api/pedidos", 10)])
    scope = {"type": "http", "method": "POST", "path": "/api/pedidos", "headers": []}
    asyncio.run(limite(scope, receive, send))

    assert len(lidos) == 3
    assert enviadas[0]["status"] == 413


def test_limite_de_corpo_nao_vale_para_outras_rotas(cliente: TestClient) -> None:
    resposta = cliente.post("/api/outra", content=b" " * (64 * 1024 + 1))

    assert resposta.status_code == 404


@pytest.mark.parametrize(
    ("metodo", "rota", "maximo"),
    [
        ("POST", "/api/painel/entrar", 256 * 1024),
        ("PUT", "/api/painel/precos", 256 * 1024),
        ("PUT", "/api/painel/perfumes/HF05/foto", 9 * 1024 * 1024),
    ],
)
def test_limite_de_corpo_do_painel(
    cliente: TestClient, metodo: str, rota: str, maximo: int
) -> None:
    acima = cliente.request(metodo, rota, content=b" " * (maximo + 1))
    no_limite = cliente.request(metodo, rota, content=b" " * maximo)

    assert acima.status_code == 413
    assert acima.json()["campo"] is None
    assert no_limite.status_code != 413


def test_entrada_sem_tamanho_declarado_e_cortada_antes_de_tudo(cliente: TestClient) -> None:
    resposta = cliente.post("/api/painel/entrar", content=iter([b" " * (256 * 1024), b" "]))

    assert "content-length" not in resposta.request.headers
    assert resposta.status_code == 413


def test_limite_por_endereco(cliente: TestClient) -> None:
    esgotar(cliente)

    resposta = cliente.post("/api/pedidos", json=pedido())

    assert resposta.status_code == 429
    assert resposta.json() == {
        "erro": "Muitos pedidos em pouco tempo. Espere alguns minutos e tente de novo.",
        "campo": None,
    }


def test_x_forwarded_for_ignorado_sem_proxy_confiavel(cliente: TestClient) -> None:
    esgotar(cliente, **{"x-forwarded-for": "203.0.113.1"})

    assert status_de(cliente, "203.0.113.2") == 429


def test_x_forwarded_for_vale_com_proxy_confiavel(cliente_com_proxy: TestClient) -> None:
    esgotar(cliente_com_proxy, **{"x-forwarded-for": "203.0.113.1"})

    assert status_de(cliente_com_proxy, "203.0.113.2") == 201
    # O que vem à esquerda do endereço anotado pelo proxy é escrito pelo visitante.
    assert status_de(cliente_com_proxy, "198.51.100.7, 203.0.113.1") == 429
    assert status_de(cliente_com_proxy, "lixo, 203.0.113.1") == 429
    assert status_de(cliente_com_proxy, "203.0.113.1, 192.168.0.9, 10.0.0.2") == 429


@pytest.mark.parametrize("cabecalho", ["lixo", "203.0.113.1, lixo", "", "10.0.0.2"])
def test_cabecalho_inutil_cai_no_endereco_do_proxy(
    cliente_com_proxy: TestClient, cabecalho: str
) -> None:
    esgotar(cliente_com_proxy)

    assert status_de(cliente_com_proxy, cabecalho) == 429


def test_proxy_mal_escrito_impede_a_partida() -> None:
    with pytest.raises(ValidationError):
        Configuracao(proxies_confiaveis="10.0.0.1, meu-proxy")


def test_ip_nao_e_gravado(sessao: Session) -> None:
    proibidas = {"ip", "endereco", "nome", "telefone"}

    colunas = {coluna.name for tabela in Base.metadata.tables.values() for coluna in tabela.columns}

    assert not proibidas & colunas
