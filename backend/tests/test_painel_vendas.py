import json
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from threading import Barrier
from typing import Any

import pytest
from apoio_painel import (
    AMANHA,
    HOJE,
    OUTRO,
    SAUVAGE,
    fechamento,
    lancar,
    nova_venda,
    pedidos,
    registrar,
    resumo,
    vendas,
    vender,
)
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from hf.dados.modelos import PerfumeDB
from hf.dados.repositorios.vendas import RepositorioVendasSQL


@pytest.fixture
def venda(dono: TestClient) -> dict[str, Any]:
    return lancar(dono)


@pytest.fixture
def venda_de_pedido(dono: TestClient) -> dict[str, Any]:
    pedido = registrar(dono)
    return vender(dono, pedido) | {"pedido_id": pedido}


def test_nova_venda_com_mesma_chave(dono: TestClient) -> None:
    enviado = nova_venda()

    primeira = dono.post("/api/painel/vendas", json=enviado)
    segunda = dono.post("/api/painel/vendas", json=enviado | {"valor": 1})

    assert (primeira.status_code, segunda.status_code) == (201, 200)
    assert segunda.json() == primeira.json()
    assert primeira.json()["pedido_codigo"] is None
    assert len(vendas(dono)) == 1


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


def test_venda_futura(dono: TestClient) -> None:
    resposta = dono.post("/api/painel/vendas", json=nova_venda(data=AMANHA.isoformat()))

    assert (resposta.status_code, resposta.json()["campo"]) == (422, "data")
    assert vendas(dono) == []


def test_itens_iguais_somados_e_perfume_oculto(dono: TestClient, sessao: Session) -> None:
    perfume = sessao.get_one(PerfumeDB, "HF05")
    perfume.oculto, perfume.esgotado = True, [100]
    sessao.commit()

    venda = lancar(dono, itens=[SAUVAGE, SAUVAGE])

    assert [(i["codigo"], i["qtd"]) for i in venda["itens"]] == [("HF05", 4)]


@pytest.mark.parametrize(
    ("campos", "campo"),
    [
        ({"itens": []}, "itens"),
        ({"itens": [{"codigo": "HF99", "ml": 100, "qtd": 1}]}, "itens"),
        ({"itens": [SAUVAGE | {"qtd": 0}]}, "qtd"),
        ({"itens": [SAUVAGE | {"qtd": 500}] * 2}, "qtd"),
        ({"valor": 100_000_001}, "valor"),
        ({"observacao": "a" * 501}, "observacao"),
        ({"observacao": "\ud800"}, "observacao"),
        ({"tipo": "brinde"}, "tipo"),
        ({"canal": "site"}, "canal"),
        ({"chave": "abc"}, "chave"),
    ],
)
def test_recusa_invalido(dono: TestClient, campos: dict[str, Any], campo: str) -> None:
    resposta = dono.post(
        "/api/painel/vendas",
        content=json.dumps(nova_venda(**campos)),
        headers={"content-type": "application/json"},
    )

    assert (resposta.status_code, resposta.json()["campo"]) == (422, campo)
    assert vendas(dono) == []


def test_excluir_e_restaurar(dono: TestClient, venda: dict[str, Any]) -> None:
    rota = f"/api/painel/vendas/{venda['id']}"

    assert dono.delete(rota).status_code == 204
    assert dono.delete(rota).status_code == 204
    assert (vendas(dono), resumo(dono)["total"]) == ([], 0)

    restaurada = dono.post(f"{rota}/restaurar")
    de_novo = dono.post(f"{rota}/restaurar")

    assert (restaurada.status_code, restaurada.json()) == (200, venda)
    assert (de_novo.status_code, de_novo.json()) == (200, venda)
    assert vendas(dono) == [venda]
    assert resumo(dono)["total"] == venda["valor"]


def test_excluir_venda_de_pedido(dono: TestClient, venda_de_pedido: dict[str, Any]) -> None:
    pedido = venda_de_pedido["pedido_id"]
    antiga = f"/api/painel/vendas/{venda_de_pedido['id']}"

    assert dono.delete(antiga).status_code == 204
    assert (pedidos(dono)[0]["estado"], pedidos(dono)[0]["venda_id"]) == ("aguardando", None)
    nova = vender(dono, pedido)

    assert dono.post(f"{antiga}/restaurar").status_code == 409
    assert dono.delete(antiga).status_code == 204
    assert [v["id"] for v in vendas(dono)] == [nova["id"]]
    assert (pedidos(dono)[0]["estado"], pedidos(dono)[0]["venda_id"]) == ("vendido", nova["id"])


def test_restaurar_venda_marca_o_pedido(dono: TestClient, venda_de_pedido: dict[str, Any]) -> None:
    pedido = venda_de_pedido["pedido_id"]
    dono.post(f"/api/painel/pedidos/{pedido}/reabrir")
    dono.post(f"/api/painel/pedidos/{pedido}/nao-fechou")

    resposta = dono.post(f"/api/painel/vendas/{venda_de_pedido['id']}/restaurar")

    assert resposta.status_code == 200
    assert (pedidos(dono)[0]["estado"], pedidos(dono)[0]["venda_id"]) == (
        "vendido",
        venda_de_pedido["id"],
    )


def edicao(**campos: Any) -> dict[str, Any]:
    return fechamento(canal="whatsapp", itens=[OUTRO], valor=4500) | campos


def test_editar_venda(dono: TestClient, venda: dict[str, Any]) -> None:
    resposta = dono.put(f"/api/painel/vendas/{venda['id']}", json=edicao())

    assert resposta.status_code == 200
    assert (resposta.json()["canal"], resposta.json()["valor"]) == ("whatsapp", 4500)
    assert [i["codigo"] for i in resposta.json()["itens"]] == ["HF22"]
    assert vendas(dono) == [resposta.json()]
    assert resumo(dono)["unidades"] == 1


@pytest.mark.parametrize("canal", ["whatsapp", "site"])
def test_canal_site_nao_muda(dono: TestClient, venda_de_pedido: dict[str, Any], canal: str) -> None:
    resposta = dono.put(f"/api/painel/vendas/{venda_de_pedido['id']}", json=edicao(canal=canal))

    assert resposta.status_code == 200
    assert (resposta.json()["canal"], resposta.json()["valor"]) == ("site", 4500)
    assert resposta.json()["pedido_codigo"] == "K7P2"


def test_venda_lancada_nao_vira_do_site(dono: TestClient, venda: dict[str, Any]) -> None:
    resposta = dono.put(f"/api/painel/vendas/{venda['id']}", json=edicao(canal="site"))

    assert (resposta.status_code, resposta.json()["campo"]) == (422, "canal")


def test_editar_para_o_futuro(dono: TestClient, venda: dict[str, Any]) -> None:
    resposta = dono.put(f"/api/painel/vendas/{venda['id']}", json=edicao(data=AMANHA.isoformat()))

    assert (resposta.status_code, resposta.json()["campo"]) == (422, "data")
    assert vendas(dono) == [venda]


def test_venda_que_nao_existe_ou_foi_excluida(dono: TestClient, venda: dict[str, Any]) -> None:
    dono.delete(f"/api/painel/vendas/{venda['id']}")

    assert dono.put(f"/api/painel/vendas/{venda['id']}", json=edicao()).status_code == 404
    assert dono.put("/api/painel/vendas/999", json=edicao()).status_code == 404
    assert dono.delete("/api/painel/vendas/999").status_code == 404
    assert dono.post("/api/painel/vendas/999/restaurar").status_code == 404


def test_filtros_da_lista(dono: TestClient) -> None:
    ontem = HOJE - timedelta(days=1)
    antiga = lancar(dono, data=ontem.isoformat(), canal="instagram")
    nova = lancar(dono)

    assert vendas(dono) == [nova, antiga]
    assert vendas(dono, de=HOJE.isoformat()) == [nova]
    assert vendas(dono, ate=ontem.isoformat()) == [antiga]
    assert vendas(dono, canal="instagram") == [antiga]
    invertido = dono.get(
        "/api/painel/vendas", params={"de": HOJE.isoformat(), "ate": ontem.isoformat()}
    )
    assert (invertido.status_code, invertido.json()["campo"]) == (422, "de")


def test_paginas_pela_data_e_pelo_id(dono: TestClient) -> None:
    # Lançadas fora de ordem: as datas não acompanham os ids.
    dias = [HOJE - timedelta(days=n % 3) for n in range(35)]
    lancadas = [lancar(dono, data=dia.isoformat(), chave=str(uuid.uuid4())) for dia in dias]

    primeira = dono.get("/api/painel/vendas").json()
    segunda = dono.get("/api/painel/vendas", params={"antes": primeira["proximo"]}).json()

    esperado = sorted(lancadas, key=lambda v: (v["data"], v["id"]), reverse=True)
    assert (len(primeira["itens"]), segunda["proximo"]) == (30, None)
    assert primeira["proximo"] == primeira["itens"][-1]["id"]
    assert primeira["itens"] + segunda["itens"] == esperado
