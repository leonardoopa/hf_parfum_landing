import uuid
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from typing import Any

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from hf.dados.modelos import ItemPedidoDB, PedidoDB, PerfumeDB
from hf.dados.repositorios.pedidos import RepositorioPedidosSQL

SAUVAGE = {"codigo": "HF05", "ml": 100, "qtd": 2}


def corpo(*itens: dict[str, Any], **campos: Any) -> dict[str, Any]:
    return {
        "id": str(uuid.uuid4()),
        "codigo": "K7P2",
        "total": 26000,
        "itens": list(itens) or [SAUVAGE],
    } | campos


def pedidos(sessao: Session) -> list[PedidoDB]:
    return list(sessao.scalars(select(PedidoDB)))


def test_registra_e_repete_sem_duplicar(cliente: TestClient, sessao: Session) -> None:
    enviado = corpo()

    primeira = cliente.post("/api/pedidos", json=enviado)
    segunda = cliente.post("/api/pedidos", json=enviado | {"codigo": "ZZZZ"})

    assert (primeira.status_code, primeira.json()) == (201, {"codigo": "K7P2"})
    assert (segunda.status_code, segunda.json()) == (200, {"codigo": "K7P2"})
    assert len(pedidos(sessao)) == 1


def test_repeticao_simultanea(
    cliente: TestClient, sessao: Session, monkeypatch: pytest.MonkeyPatch
) -> None:
    juntas = Barrier(2, timeout=5)
    ler = RepositorioPedidosSQL.codigo_de

    def ler_juntas(repo: RepositorioPedidosSQL, uid: str) -> str | None:
        codigo = ler(repo, uid)
        if codigo is None:
            juntas.wait()
        return codigo

    monkeypatch.setattr(RepositorioPedidosSQL, "codigo_de", ler_juntas)
    enviado = corpo()

    with ThreadPoolExecutor(2) as fila:
        respostas = list(fila.map(lambda _: cliente.post("/api/pedidos", json=enviado), range(2)))

    assert sorted(r.status_code for r in respostas) == [200, 201]
    assert {r.json()["codigo"] for r in respostas} == {"K7P2"}
    assert len(pedidos(sessao)) == 1


def test_servidor_nao_confia_no_total(cliente: TestClient, sessao: Session) -> None:
    itens = [SAUVAGE, {"codigo": "HF22", "ml": 30, "qtd": 1}]

    cliente.post("/api/pedidos", json=corpo(*itens, total=100))

    [pedido] = pedidos(sessao)
    assert (pedido.total, pedido.total_visto) == (31000, 100)
    assert (pedido.tipo, pedido.estado) == ("varejo", "aguardando")
    assert sorted(item.preco for item in pedido.itens) == [5000, 13000]


def test_atacado_usa_o_preco_de_atacado(cliente: TestClient, sessao: Session) -> None:
    resposta = cliente.post("/api/pedidos", json=corpo(SAUVAGE | {"qtd": 10}, total=59900))

    [pedido] = pedidos(sessao)
    assert resposta.json() == {"codigo": "K7P2"}
    assert (pedido.tipo, pedido.total, pedido.total_visto) == ("atacado", 59900, 59900)
    assert [item.preco for item in pedido.itens] == [13000]


def test_atacado_com_30_ml_fica_sem_total(cliente: TestClient, sessao: Session) -> None:
    itens = [SAUVAGE | {"qtd": 9}, {"codigo": "HF22", "ml": 30, "qtd": 1}]

    cliente.post("/api/pedidos", json=corpo(*itens, total=None))

    [pedido] = pedidos(sessao)
    assert (pedido.tipo, pedido.total, pedido.total_visto) == ("atacado", None, None)


def test_itens_iguais_somados(cliente: TestClient, sessao: Session) -> None:
    cinco = SAUVAGE | {"qtd": 5}

    cliente.post("/api/pedidos", json=corpo(cinco, cinco))

    [pedido] = pedidos(sessao)
    assert pedido.tipo == "atacado"
    assert [item.qtd for item in pedido.itens] == [10]


@pytest.mark.parametrize(
    "itens",
    [
        [],
        [{"codigo": "HF99", "ml": 100, "qtd": 1}],
        [{"codigo": "HF05", "ml": 50, "qtd": 1}],
        [{"codigo": "HF05", "ml": 100, "qtd": 0}],
        [{"codigo": "HF05", "ml": 100, "qtd": 1000}],
        [{"codigo": "HF05", "ml": 100, "qtd": 1}] * 201,
        [{"codigo": "HF05", "ml": 100, "qtd": True}],
        [{"codigo": "HF05", "ml": 100, "qtd": "1"}],
        [{"codigo": "HF05", "ml": 100.0, "qtd": 1}],
    ],
)
def test_recusa_invalido(cliente: TestClient, sessao: Session, itens: list[dict[str, Any]]) -> None:
    resposta = cliente.post("/api/pedidos", json=corpo() | {"itens": itens})

    assert resposta.status_code == 422
    assert set(resposta.json()) == {"erro", "campo"}
    assert resposta.json()["erro"]
    assert sessao.scalar(select(func.count()).select_from(ItemPedidoDB)) == 0


@pytest.mark.parametrize(
    "campos",
    [
        {"id": "abc"},
        {"codigo": "K7P"},
        {"codigo": "K7P0"},
        {"codigo": "k7p2"},
        {"codigo": "K7P22"},
        {"total": -1},
        {"total": 10**20},
        {"total": True},
        {"total": "26000"},
        {"total": 26000.0},
    ],
)
def test_recusa_campo_fora_do_formato(cliente: TestClient, campos: dict[str, Any]) -> None:
    resposta = cliente.post("/api/pedidos", json=corpo(**campos))

    assert resposta.status_code == 422
    assert resposta.json()["campo"] == next(iter(campos))


def test_perfume_oculto_e_aceito(cliente: TestClient, sessao: Session) -> None:
    perfume = sessao.get_one(PerfumeDB, "HF05")
    perfume.oculto, perfume.esgotado = True, [100]
    sessao.commit()

    assert cliente.post("/api/pedidos", json=corpo()).status_code == 201


def test_banco_fora_do_ar(cliente: TestClient, app: FastAPI) -> None:
    with app.state.sessoes() as sessao:
        sessao.connection().exec_driver_sql("DROP TABLE itens_pedido")
        sessao.connection().exec_driver_sql("DROP TABLE vendas")
        sessao.connection().exec_driver_sql("DROP TABLE pedidos")
        sessao.commit()

    assert cliente.post("/api/pedidos", json=corpo()).status_code == 503
