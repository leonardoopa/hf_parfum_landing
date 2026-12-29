from datetime import date, timedelta
from typing import Any

import pytest
from apoio_painel import HOJE, lancar, registrar, resumo
from fastapi.testclient import TestClient

PRIMEIRO, ULTIMO = date(2025, 12, 1), date(2025, 12, 31)


def itens(*pares: tuple[str, int]) -> list[dict[str, Any]]:
    return [{"codigo": codigo, "ml": 100, "qtd": qtd} for codigo, qtd in pares]


@pytest.fixture
def vendas_de_dezembro(dono: TestClient) -> None:
    lancar(dono, data="2025-12-01", canal="feira", valor=10000, itens=itens(("HF05", 1)))
    lancar(
        dono,
        data="2025-12-31",
        canal="whatsapp",
        tipo="atacado",
        valor=60000,
        itens=itens(("HF22", 8), ("HF05", 3)),
    )
    lancar(dono, data="2025-12-15", canal="feira", valor=5000, itens=itens(("HF01", 1)))
    lancar(dono, data="2025-11-30", valor=999)
    lancar(dono, data="2026-01-01", valor=999)
    registrar(dono)


def test_resumo(dono: TestClient, vendas_de_dezembro: None) -> None:
    lido = resumo(dono, PRIMEIRO, ULTIMO)

    assert (lido["total"], lido["vendas"], lido["unidades"], lido["aguardando"]) == (
        75000,
        3,
        13,
        1,
    )
    assert [(p["codigo"], p["unidades"]) for p in lido["mais_vendidos"]] == [
        ("HF22", 8),
        ("HF05", 4),
        ("HF01", 1),
    ]
    assert lido["mais_vendidos"][1]["ref"] == "Sauvage Dior"
    assert lido["por_canal"] == [
        {"canal": "whatsapp", "vendas": 1, "total": 60000},
        {"canal": "feira", "vendas": 2, "total": 15000},
    ]
    assert lido["por_tipo"] == [
        {"tipo": "atacado", "vendas": 1, "unidades": 11, "total": 60000},
        {"tipo": "varejo", "vendas": 2, "unidades": 2, "total": 15000},
    ]


def test_ate_dez_mais_vendidos(dono: TestClient) -> None:
    lancar(dono, itens=itens(*((f"HF{n:02}", 1) for n in range(1, 13))))

    assert [p["codigo"] for p in resumo(dono)["mais_vendidos"]] == [
        f"HF{n:02}" for n in range(1, 11)
    ]


def test_sem_periodo_vale_o_mes_atual(dono: TestClient) -> None:
    lancar(dono, valor=100)
    lancar(dono, valor=200, data=HOJE.replace(day=1).isoformat())
    lancar(dono, valor=400, data=(HOJE.replace(day=1) - timedelta(days=1)).isoformat())

    assert resumo(dono)["total"] == 300


def test_vazio(dono: TestClient) -> None:
    assert resumo(dono) == {
        "total": 0,
        "vendas": 0,
        "unidades": 0,
        "aguardando": 0,
        "mais_vendidos": [],
        "por_canal": [],
        "por_tipo": [],
    }


def test_periodo_invertido(dono: TestClient) -> None:
    resposta = dono.get("/api/painel/resumo", params={"de": "2025-12-02", "ate": "2025-12-01"})

    assert (resposta.status_code, resposta.json()["campo"]) == (422, "de")
