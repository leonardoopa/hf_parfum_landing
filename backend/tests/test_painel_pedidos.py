import pytest
from apoio_painel import (
    OUTRO,
    SAUVAGE,
    fechamento,
    pedidos,
    registrar,
    resumo,
    vendas,
    vender,
)
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from hf.modelo.dados.tabelas import PedidoDB, PerfumeDB, PrecoDB


@pytest.fixture
def pedido(dono: TestClient) -> int:
    return registrar(dono)


@pytest.fixture
def pedido_atacado(dono: TestClient) -> int:
    return registrar(dono, SAUVAGE | {"qtd": 10}, total=None)


def test_pedido_no_formato_do_contrato(dono: TestClient, pedido: int) -> None:
    [lido] = pedidos(dono)

    assert lido.pop("criado_em").endswith("Z")
    assert lido == {
        "id": pedido,
        "codigo": "K7P2",
        "tipo": "varejo",
        "estado": "aguardando",
        "total": 25980,
        "total_visto": 25980,
        "divergente": False,
        "venda_id": None,
        "itens": [{"codigo": "HF05", "ml": 100, "qtd": 2, "ref": "Sauvage Dior", "preco": 12990}],
    }


def test_nome_atual_e_preco_da_epoca(dono: TestClient, pedido: int, sessao: Session) -> None:
    sessao.get_one(PerfumeDB, "HF05").ref = "Novo nome"
    sessao.get_one(PrecoDB, 100).centavos = 99900
    sessao.commit()

    [lido] = pedidos(dono)

    assert lido["total"] == 25980
    assert (lido["itens"][0]["ref"], lido["itens"][0]["preco"]) == ("Novo nome", 12990)


def test_divergente(dono: TestClient) -> None:
    registrar(dono, total=100)

    [lido] = pedidos(dono)

    assert (lido["total"], lido["total_visto"], lido["divergente"]) == (25980, 100, True)


def test_vendido_cria_venda_e_guarda_pedido_original(dono: TestClient, pedido: int) -> None:
    venda = vender(dono, pedido, itens=[OUTRO], valor=5000, observacao="trocou")

    assert venda == {
        "id": venda["id"],
        "pedido_codigo": "K7P2",
        "canal": "site",
        "tipo": "varejo",
        "valor": 5000,
        "data": fechamento()["data"],
        "observacao": "trocou",
        "itens": [OUTRO | {"ref": venda["itens"][0]["ref"]}],
    }
    [lido] = pedidos(dono)
    assert (lido["estado"], lido["venda_id"]) == ("vendido", venda["id"])
    assert (lido["total"], lido["itens"][0]["codigo"], lido["itens"][0]["qtd"]) == (
        25980,
        "HF05",
        2,
    )


def test_vendido_duas_vezes(dono: TestClient, pedido: int) -> None:
    vender(dono, pedido)

    segunda = dono.post(f"/api/painel/pedidos/{pedido}/vendido", json=fechamento())

    assert segunda.status_code == 409
    assert len(vendas(dono)) == 1
    assert resumo(dono)["total"] == 25980


@pytest.mark.parametrize("valor", [None, 0])
def test_atacado_exige_valor(dono: TestClient, pedido_atacado: int, valor: int | None) -> None:
    corpo = fechamento(tipo="atacado", valor=valor)
    if valor is None:
        del corpo["valor"]

    resposta = dono.post(f"/api/painel/pedidos/{pedido_atacado}/vendido", json=corpo)

    assert (resposta.status_code, resposta.json()["campo"]) == (422, "valor")
    assert pedidos(dono)[0]["estado"] == "aguardando"


def test_reabrir_tira_do_resumo(dono: TestClient, pedido: int) -> None:
    vender(dono, pedido)

    resposta = dono.post(f"/api/painel/pedidos/{pedido}/reabrir")

    assert resposta.status_code == 200
    assert (resposta.json()["estado"], resposta.json()["venda_id"]) == ("aguardando", None)
    assert vendas(dono) == []
    assert (resumo(dono)["total"], resumo(dono)["aguardando"]) == (0, 1)


def test_nao_fechou_e_reabrir(dono: TestClient, pedido: int) -> None:
    rota = f"/api/painel/pedidos/{pedido}"

    marcado = dono.post(f"{rota}/nao-fechou")
    repetido = dono.post(f"{rota}/nao-fechou")
    reaberto = dono.post(f"{rota}/reabrir")
    de_novo = dono.post(f"{rota}/reabrir")

    assert [r.status_code for r in (marcado, repetido, reaberto, de_novo)] == [200] * 4
    assert (marcado.json()["estado"], repetido.json()["estado"]) == ("nao_fechou",) * 2
    assert (reaberto.json()["estado"], de_novo.json()["estado"]) == ("aguardando",) * 2
    vender(dono, pedido)
    assert dono.post(f"{rota}/nao-fechou").status_code == 409
    assert pedidos(dono)[0]["estado"] == "vendido"


@pytest.mark.parametrize("acao", ["vendido", "nao-fechou", "reabrir"])
def test_pedido_que_nao_existe(dono: TestClient, acao: str) -> None:
    resposta = dono.post(f"/api/painel/pedidos/999/{acao}", json=fechamento())

    assert resposta.status_code == 404
    assert resposta.json()["erro"] == "Pedido não encontrado."


def test_numero_grande_demais(dono: TestClient) -> None:
    assert dono.post(f"/api/painel/pedidos/{10**30}/reabrir").status_code == 422
    assert dono.get("/api/painel/pedidos", params={"antes": 10**30}).status_code == 422


def test_busca_por_codigo(dono: TestClient) -> None:
    for codigo in ("K7P2", "ABCD", "K7P2"):
        registrar(dono, codigo=codigo)

    achados = pedidos(dono, busca="k7")

    assert [p["codigo"] for p in achados] == ["K7P2", "K7P2"]
    assert pedidos(dono, busca="7P") == []
    assert pedidos(dono, busca="%") == []


def test_filtro_e_paginas(dono: TestClient, sessao: Session) -> None:
    ids = [registrar(dono) for _ in range(35)]
    sessao.get_one(PedidoDB, ids[0]).estado = "nao_fechou"
    sessao.commit()

    primeira = dono.get("/api/painel/pedidos").json()
    segunda = dono.get("/api/painel/pedidos", params={"antes": primeira["proximo"]}).json()

    assert (len(primeira["itens"]), len(segunda["itens"]), segunda["proximo"]) == (30, 5, None)
    assert [p["id"] for p in primeira["itens"] + segunda["itens"]] == ids[::-1]
    assert [p["id"] for p in pedidos(dono, estado="nao_fechou")] == [ids[0]]
    abertos = dono.get("/api/painel/pedidos", params={"estado": "aguardando"}).json()
    assert len(abertos["itens"]) == 30
    assert abertos["proximo"] == ids[5]


def test_pagina_cheia_sem_proxima(dono: TestClient) -> None:
    for _ in range(30):
        registrar(dono)

    assert dono.get("/api/painel/pedidos").json()["proximo"] is None


def test_exige_sessao(cliente: TestClient) -> None:
    assert cliente.get("/api/painel/pedidos").status_code == 401
    assert cliente.get("/api/painel/vendas").status_code == 401
    assert cliente.get("/api/painel/resumo").status_code == 401


@pytest.mark.parametrize("antes", ["", "abc", "0", "999", "2025-01-01.1"])
def test_cursor_de_pedidos_invalido(dono: TestClient, pedido: int, antes: str) -> None:
    resposta = dono.get("/api/painel/pedidos", params={"antes": antes})

    assert (resposta.status_code, resposta.json()["campo"]) == (422, "antes")
