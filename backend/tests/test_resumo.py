import uuid
from dataclasses import replace
from datetime import UTC, date, datetime, timedelta
from typing import Any

import pytest
from apoio_painel import dia_de_hoje, lancar, registrar, resumo
from fastapi import FastAPI
from fastapi.testclient import TestClient

from hf.modelo.dados.repositorios import resumo as repositorio_de_resumo
from hf.modelo.dados.repositorios.resumo import RepositorioResumoSQL
from hf.modelo.dados.repositorios.vendas import RepositorioVendasSQL
from hf.modelo.dominio.pedidos import Item
from hf.modelo.dominio.vendas import DadosDaVenda
from hf.modelo.servicos.resumo import ServicoResumo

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
    primeiro_do_mes = dia_de_hoje().replace(day=1)
    lancar(dono, valor=200, data=primeiro_do_mes.isoformat())
    lancar(dono, valor=400, data=(primeiro_do_mes - timedelta(days=1)).isoformat())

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


@pytest.mark.parametrize(
    ("instante", "total"),
    [
        (datetime(2026, 1, 1, 2, 59, tzinfo=UTC), 100),
        (datetime(2026, 1, 1, 3, 0, tzinfo=UTC), 200),
    ],
)
def test_mes_atual_vira_a_meia_noite_de_sao_paulo(
    app: FastAPI, dono: TestClient, instante: datetime, total: int
) -> None:
    lancar(dono, valor=100, data="2025-12-31")
    lancar(dono, valor=200, data="2026-01-01")
    app.state.servicos = replace(
        app.state.servicos,
        resumo=ServicoResumo(RepositorioResumoSQL(app.state.sessoes), relogio=lambda: instante),
    )

    assert resumo(dono)["total"] == total


def test_numeros_do_mesmo_instante(
    app: FastAPI, dono: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    lancar(dono, data="2025-12-10", valor=100)
    somar_por_canal = repositorio_de_resumo._por_canal

    def vender_no_meio(*args: Any) -> Any:
        dados = DadosDaVenda((Item("HF05", 100, 1),), 900, date(2025, 12, 11), "varejo", "")
        vendas = RepositorioVendasSQL(app.state.sessoes)
        assert vendas.criar(dados, "feira", str(uuid.uuid4())) is not None
        return somar_por_canal(*args)

    monkeypatch.setattr(repositorio_de_resumo, "_por_canal", vender_no_meio)

    lido = resumo(dono, PRIMEIRO, ULTIMO)

    assert lido["total"] == 100
    assert [c["total"] for c in lido["por_canal"]] == [100]
    assert [t["total"] for t in lido["por_tipo"]] == [100]
