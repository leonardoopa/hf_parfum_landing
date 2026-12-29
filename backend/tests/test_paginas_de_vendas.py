import uuid
from datetime import date, timedelta
from typing import Any

import pytest
from apoio_painel import dia_de_hoje, edicao, lancar, vendas
from fastapi.testclient import TestClient


@pytest.fixture
def venda(dono: TestClient) -> dict[str, Any]:
    return lancar(dono)


def test_filtros_da_lista(dono: TestClient) -> None:
    ontem = dia_de_hoje() - timedelta(days=1)
    antiga = lancar(dono, data=ontem.isoformat(), canal="instagram")
    nova = lancar(dono)

    assert vendas(dono) == [nova, antiga]
    assert vendas(dono, de=dia_de_hoje().isoformat()) == [nova]
    assert vendas(dono, ate=ontem.isoformat()) == [antiga]
    assert vendas(dono, canal="instagram") == [antiga]
    invertido = dono.get(
        "/api/painel/vendas", params={"de": dia_de_hoje().isoformat(), "ate": ontem.isoformat()}
    )
    assert (invertido.status_code, invertido.json()["campo"]) == (422, "de")


def test_paginas_pela_data_e_pelo_id(dono: TestClient) -> None:
    # Lançadas fora de ordem: as datas não acompanham os ids.
    dias = [dia_de_hoje() - timedelta(days=n % 3) for n in range(35)]
    lancadas = [lancar(dono, data=dia.isoformat(), chave=str(uuid.uuid4())) for dia in dias]

    primeira = dono.get("/api/painel/vendas").json()
    segunda = dono.get("/api/painel/vendas", params={"antes": primeira["proximo"]}).json()

    esperado = sorted(lancadas, key=lambda v: (v["data"], v["id"]), reverse=True)
    assert (len(primeira["itens"]), segunda["proximo"]) == (30, None)
    ultima = primeira["itens"][-1]
    assert primeira["proximo"] == f"{ultima['data']}.{ultima['id']}"
    assert primeira["itens"] + segunda["itens"] == esperado


@pytest.mark.parametrize("novo_dia", [date(2024, 1, 1), date(2025, 12, 1)])
def test_editar_o_cursor_nao_perde_venda(dono: TestClient, novo_dia: date) -> None:
    dias = [date(2025, 6, 30) - timedelta(days=n) for n in range(40)]
    lancadas = [lancar(dono, data=dia.isoformat())["id"] for dia in dias]
    primeira = dono.get("/api/painel/vendas").json()
    cursor = primeira["itens"][-1]["id"]

    editada = dono.put(f"/api/painel/vendas/{cursor}", json=edicao(data=novo_dia.isoformat()))
    segunda = dono.get("/api/painel/vendas", params={"antes": primeira["proximo"]}).json()

    assert editada.status_code == 200
    vistas = [v["id"] for v in primeira["itens"] + segunda["itens"] if v["id"] != cursor]
    assert sorted(vistas) == sorted(set(lancadas) - {cursor})


@pytest.mark.parametrize(
    "antes",
    [
        "",
        "12",
        "abc",
        "2025-13-01.1",
        "2025-01-01.0",
        "2025-01-01.999",
        "2025-01-01." + "9" * 30,
        "2025-01-01.1.2",
        "20250101.1",
    ],
)
def test_cursor_de_vendas_invalido(dono: TestClient, venda: dict[str, Any], antes: str) -> None:
    resposta = dono.get("/api/painel/vendas", params={"antes": antes})

    assert (resposta.status_code, resposta.json()["campo"]) == (422, "antes")


@pytest.mark.parametrize("dia", ["0", "1735689600", "2025-01-01T00:00:00"])
def test_filtro_de_data_so_como_texto(dono: TestClient, dia: str) -> None:
    resposta = dono.get("/api/painel/vendas", params={"de": dia})

    assert (resposta.status_code, resposta.json()["campo"]) == (422, "de")
