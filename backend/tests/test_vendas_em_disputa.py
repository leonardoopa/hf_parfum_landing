from concurrent.futures import ThreadPoolExecutor
from dataclasses import replace
from datetime import UTC, datetime
from threading import Barrier
from typing import Any

import pytest
from apoio_painel import edicao, fechamento, lancar, nova_venda, pedidos, registrar, vendas
from fastapi import FastAPI
from fastapi.testclient import TestClient

from hf.modelo.dados.repositorios.pedidos import RepositorioPainelPedidosSQL
from hf.modelo.dados.repositorios.perfumes import RepositorioPerfumesSQL
from hf.modelo.dados.repositorios.vendas import RepositorioVendasSQL
from hf.modelo.servicos.vendas import ServicoVendas


@pytest.fixture
def venda(dono: TestClient) -> dict[str, Any]:
    return lancar(dono)


def test_mesma_chave_ao_mesmo_tempo(dono: TestClient, monkeypatch: pytest.MonkeyPatch) -> None:
    juntas = Barrier(2, timeout=5)
    ler = RepositorioVendasSQL.da_chave

    def ler_juntas(repo: RepositorioVendasSQL, chave: str) -> Any:
        venda = ler(repo, chave)
        if venda is None:
            juntas.wait()
        return venda

    monkeypatch.setattr(RepositorioVendasSQL, "da_chave", ler_juntas)
    enviado = nova_venda()

    with ThreadPoolExecutor(2) as fila:
        respostas = list(
            fila.map(lambda _: dono.post("/api/painel/vendas", json=enviado), range(2))
        )

    assert sorted(r.status_code for r in respostas) == [200, 201]
    assert respostas[0].json() == respostas[1].json()
    assert len(vendas(dono)) == 1


def test_vendido_ao_mesmo_tempo(dono: TestClient, monkeypatch: pytest.MonkeyPatch) -> None:
    pedido = registrar(dono)
    juntas = Barrier(2, timeout=5)
    fechar = RepositorioVendasSQL.fechar_pedido

    def fechar_juntas(repo: RepositorioVendasSQL, *args: Any) -> int | None:
        juntas.wait()
        return fechar(repo, *args)

    monkeypatch.setattr(RepositorioVendasSQL, "fechar_pedido", fechar_juntas)
    rota = f"/api/painel/pedidos/{pedido}/vendido"

    with ThreadPoolExecutor(2) as fila:
        respostas = list(fila.map(lambda _: dono.post(rota, json=fechamento()), range(2)))

    assert sorted(r.status_code for r in respostas) == [201, 409]
    assert len(vendas(dono)) == 1


@pytest.mark.parametrize("acao", ["vendido", "editar", "lancar"])
def test_perfume_removido_antes_de_gravar(
    dono: TestClient, venda: dict[str, Any], monkeypatch: pytest.MonkeyPatch, acao: str
) -> None:
    pedido = registrar(dono)
    # A conferência passa e o banco é que descobre que o perfume não existe.
    monkeypatch.setattr("hf.modelo.servicos.vendas.exigir_conhecidos", lambda *_: None)
    sumido = [{"codigo": "HF99", "ml": 100, "qtd": 1}]
    enviar = {
        "vendido": lambda: dono.post(
            f"/api/painel/pedidos/{pedido}/vendido", json=fechamento(itens=sumido)
        ),
        "editar": lambda: dono.put(f"/api/painel/vendas/{venda['id']}", json=edicao(itens=sumido)),
        "lancar": lambda: dono.post("/api/painel/vendas", json=nova_venda(itens=sumido)),
    }

    resposta = enviar[acao]()

    assert (resposta.status_code, resposta.json()["campo"]) == (422, "itens")
    assert vendas(dono) == [venda]
    assert pedidos(dono)[0]["estado"] == "aguardando"


@pytest.mark.parametrize(
    ("instante", "dia", "status"),
    [
        (datetime(2027, 1, 1, 2, 59, tzinfo=UTC), "2026-12-31", 201),
        (datetime(2027, 1, 1, 2, 59, tzinfo=UTC), "2027-01-01", 422),
        (datetime(2027, 1, 1, 3, 0, tzinfo=UTC), "2027-01-01", 201),
    ],
)
def test_futuro_perto_da_meia_noite(
    app: FastAPI, dono: TestClient, instante: datetime, dia: str, status: int
) -> None:
    app.state.servicos = replace(
        app.state.servicos,
        vendas=ServicoVendas(
            RepositorioVendasSQL(app.state.sessoes),
            RepositorioPerfumesSQL(app.state.sessoes),
            RepositorioPainelPedidosSQL(app.state.sessoes),
            relogio=lambda: instante,
        ),
    )

    resposta = dono.post("/api/painel/vendas", json=nova_venda(data=dia))

    assert resposta.status_code == status
