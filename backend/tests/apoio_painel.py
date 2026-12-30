"""Corpos e atalhos comuns aos testes do painel."""

import uuid
from datetime import UTC, date, datetime, timedelta
from typing import Any

from fastapi.testclient import TestClient

from hf.modelo.dominio.periodo import hoje

SAUVAGE = {"codigo": "HF05", "ml": 100, "qtd": 2}
OUTRO = {"codigo": "HF22", "ml": 30, "qtd": 1}


def dia_de_hoje() -> date:
    return hoje(datetime.now(UTC))


def amanha() -> date:
    return dia_de_hoje() + timedelta(days=1)


def registrar(
    cliente: TestClient,
    *itens: dict[str, Any],
    codigo: str = "K7P2",
    total: int | None = 25980,
) -> int:
    """Registra um pedido pelo site e devolve o id dele no painel."""
    corpo = {
        "id": str(uuid.uuid4()),
        "codigo": codigo,
        "total": total,
        "itens": list(itens) or [SAUVAGE],
    }
    assert cliente.post("/api/pedidos", json=corpo).status_code == 201
    return int(cliente.get("/api/painel/pedidos").json()["itens"][0]["id"])


def fechamento(**campos: Any) -> dict[str, Any]:
    return {
        "itens": [SAUVAGE],
        "valor": 25980,
        "data": dia_de_hoje().isoformat(),
        "tipo": "varejo",
        "observacao": "",
    } | campos


def nova_venda(**campos: Any) -> dict[str, Any]:
    return fechamento(canal="feira", chave=str(uuid.uuid4())) | campos


def vender(dono: TestClient, pedido_id: int, **campos: Any) -> dict[str, Any]:
    resposta = dono.post(f"/api/painel/pedidos/{pedido_id}/vendido", json=fechamento(**campos))
    assert resposta.status_code == 201, resposta.text
    return dict(resposta.json())


def edicao(**campos: Any) -> dict[str, Any]:
    return fechamento(canal="whatsapp", itens=[OUTRO], valor=4500) | campos


def lancar(dono: TestClient, **campos: Any) -> dict[str, Any]:
    resposta = dono.post("/api/painel/vendas", json=nova_venda(**campos))
    assert resposta.status_code == 201, resposta.text
    return dict(resposta.json())


def pedidos(dono: TestClient, **filtros: Any) -> list[dict[str, Any]]:
    return list(dono.get("/api/painel/pedidos", params=filtros).json()["itens"])


def vendas(dono: TestClient, **filtros: Any) -> list[dict[str, Any]]:
    return list(dono.get("/api/painel/vendas", params=filtros).json()["itens"])


def resumo(dono: TestClient, de: date | None = None, ate: date | None = None) -> dict[str, Any]:
    periodo = {nome: dia.isoformat() for nome, dia in (("de", de), ("ate", ate)) if dia}
    resposta = dono.get("/api/painel/resumo", params=periodo)
    assert resposta.status_code == 200, resposta.text
    return dict(resposta.json())
