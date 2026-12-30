from typing import Any

import pytest
from apoio_fotos import imagem
from apoio_painel import SAUVAGE, lancar, pedidos, registrar, vendas
from apoio_perfumes import NOVO, ROTA, enviar, no_painel, no_site, pasta_de_fotos
from fastapi.testclient import TestClient

from hf.config import Configuracao

PRECO_RECUSADO = "O preço vai de R$ 1 a R$ 100.000, em centavos inteiros."
SEM_INVISIVEIS = "Tire os caracteres invisíveis deste texto."


@pytest.fixture
def pedido(dono: TestClient) -> int:
    return registrar(dono)


def alteracao(**campos: Any) -> dict[str, Any]:
    atual = {"ref": "Sauvage Dior", "notas": "Fresco", "genero": "m"}
    return atual | {"esgotado": [], "oculto": False} | campos


def test_lista_no_formato_do_contrato(dono: TestClient) -> None:
    corpo = dono.get(ROTA).json()

    assert corpo["precos"] == {"100": 12990, "30": 4990}
    assert corpo["precos_atacado"] == {"100": 5990, "30": 3490}
    perfume = no_painel(dono, "HF05")
    assert perfume.pop("foto").startswith("/fotos/HF05-")
    assert perfume == {
        "codigo": "HF05",
        "ref": "Sauvage Dior",
        "notas": perfume["notas"],
        "genero": "m",
        "esgotado": [],
        "oculto": False,
        "usado": False,
    }


@pytest.mark.parametrize(
    ("metodo", "rota"),
    [
        ("get", ROTA),
        ("post", ROTA),
        ("put", f"{ROTA}/HF05"),
        ("delete", f"{ROTA}/HF05"),
        ("put", f"{ROTA}/HF05/foto"),
        ("delete", f"{ROTA}/HF05/foto"),
        ("put", "/api/painel/precos"),
    ],
)
def test_sem_sessao(cliente: TestClient, config: Configuracao, metodo: str, rota: str) -> None:
    resposta = cliente.request(metodo, rota, headers={"origin": config.url_publica})

    assert resposta.status_code == 401


def test_preco_novo_vale_na_pagina_e_nao_muda_pedido_antigo(
    dono: TestClient, cliente: TestClient, pedido: int
) -> None:
    precos = {"100": 13000, "30": 6000}

    resposta = dono.put("/api/painel/precos", json=precos)

    assert (resposta.status_code, resposta.json()) == (200, precos)
    assert cliente.get("/api/catalogo").json()["precos"] == precos
    assert dono.get(ROTA).json()["precos"] == precos
    [antigo] = pedidos(dono)
    assert (antigo["total"], antigo["itens"][0]["preco"]) == (25980, 12990)


@pytest.mark.parametrize(
    ("campo", "valor"),
    [
        ("100", 99),
        ("30", 10_000_001),
        ("100", 120.5),
        ("100", "13000"),
        ("100", 13000.0),
        ("30", True),
    ],
)
def test_preco_invalido_diz_o_limite(dono: TestClient, campo: str, valor: Any) -> None:
    resposta = dono.put("/api/painel/precos", json={"100": 12990, "30": 4990} | {campo: valor})

    assert resposta.status_code == 422
    assert resposta.json() == {"erro": PRECO_RECUSADO, "campo": campo}
    assert dono.get(ROTA).json()["precos"] == {"100": 12990, "30": 4990}


def test_preco_que_falta(dono: TestClient) -> None:
    assert dono.put("/api/painel/precos", json={"100": 13000}).json()["campo"] == "30"


def test_precos_nos_limites(dono: TestClient) -> None:
    precos = {"100": 10_000_000, "30": 100}

    assert dono.put("/api/painel/precos", json=precos).json() == precos


def test_esgotado_e_oculto(dono: TestClient, cliente: TestClient) -> None:
    resposta = dono.put(f"{ROTA}/HF05", json=alteracao(esgotado=[30, 30]))

    assert resposta.status_code == 200
    assert resposta.json()["esgotado"] == [30]
    assert no_site(cliente, "HF05") is not None
    assert no_site(cliente, "HF05")["esgotado"] == [30]  # type: ignore[index]

    assert dono.put(f"{ROTA}/HF05", json=alteracao(oculto=True)).status_code == 200
    assert no_site(cliente, "HF05") is None
    assert no_painel(dono, "HF05")["oculto"] is True


def test_perfume_novo_e_codigo_repetido(dono: TestClient, cliente: TestClient) -> None:
    corpo = NOVO | {"codigo": " hf900 ", "ref": "  Novo Perfume ", "notas": " Doce "}

    resposta = dono.post(ROTA, json=corpo)

    assert resposta.status_code == 201
    assert resposta.json() == NOVO | {
        "esgotado": [],
        "oculto": False,
        "foto": None,
        "usado": False,
    }
    assert no_site(cliente, "HF900") is not None
    for codigo in ("HF900", "hf05"):
        repetido = dono.post(ROTA, json=NOVO | {"codigo": codigo})
        assert (repetido.status_code, repetido.json()["campo"]) == (409, "codigo")
    assert no_painel(dono, "HF05")["ref"] == "Sauvage Dior"


@pytest.mark.parametrize(
    ("campo", "valor"),
    [
        ("codigo", "HF5"),
        ("codigo", "HF12345"),
        ("codigo", "AB05"),
        ("codigo", "HF0A"),
        ("ref", "   "),
        ("ref", "a" * 61),
        ("notas", ""),
        ("notas", "a" * 81),
        ("genero", "x"),
    ],
)
def test_perfume_invalido(dono: TestClient, campo: str, valor: str) -> None:
    resposta = dono.post(ROTA, json=NOVO | {campo: valor})

    assert (resposta.status_code, resposta.json()["campo"]) == (422, campo)


@pytest.mark.parametrize(
    ("campo", "valor", "erro"),
    [
        ("ref", "   ", "A referência tem de 1 a 60 caracteres."),
        ("ref", "a" * 61, "A referência tem de 1 a 60 caracteres."),
        ("notas", "", "As características têm de 1 a 80 caracteres."),
        ("notas", "a" * 81, "As características têm de 1 a 80 caracteres."),
        ("ref", "\u200b", SEM_INVISIVEIS),
        ("ref", "Sauvage\u202eroiD", SEM_INVISIVEIS),
        ("ref", "Sauvage\nDior", SEM_INVISIVEIS),
        ("notas", "Doce\x00", SEM_INVISIVEIS),
        ("notas", "Doce\tForte", SEM_INVISIVEIS),
    ],
)
def test_texto_recusado_diz_o_motivo(dono: TestClient, campo: str, valor: str, erro: str) -> None:
    for resposta in (
        dono.post(ROTA, json=NOVO | {campo: valor}),
        dono.put(f"{ROTA}/HF05", json=alteracao(**{campo: valor})),
    ):
        assert (resposta.status_code, resposta.json()) == (422, {"erro": erro, "campo": campo})


@pytest.mark.parametrize(
    ("campo", "valor"),
    [("esgotado", [30.0]), ("esgotado", ["30"]), ("oculto", "yes"), ("oculto", 1)],
)
def test_alteracao_sem_conversao_de_tipo(dono: TestClient, campo: str, valor: Any) -> None:
    resposta = dono.put(f"{ROTA}/HF05", json=alteracao(**{campo: valor}))

    assert (resposta.status_code, resposta.json()["campo"]) == (422, campo)
    assert no_painel(dono, "HF05")["oculto"] is False


def test_texto_que_nao_grava(dono: TestClient) -> None:
    corpo = b'{"codigo":"HF900","ref":"\\ud800","notas":"a","genero":"m"}'

    resposta = dono.post(ROTA, content=corpo, headers={"content-type": "application/json"})

    assert resposta.status_code == 422


def test_tamanho_esgotado_que_nao_existe(dono: TestClient) -> None:
    assert dono.put(f"{ROTA}/HF05", json=alteracao(esgotado=[50])).status_code == 422


@pytest.mark.parametrize(
    ("metodo", "rota", "corpo"),
    [
        ("put", f"{ROTA}/HF999", alteracao()),
        ("delete", f"{ROTA}/HF999", None),
        ("delete", f"{ROTA}/HF999/foto", None),
    ],
)
def test_perfume_que_nao_existe(dono: TestClient, metodo: str, rota: str, corpo: Any) -> None:
    assert dono.request(metodo, rota, json=corpo).status_code == 404


def test_apagar_so_sem_uso(
    dono: TestClient, cliente: TestClient, pedido: int, config: Configuracao
) -> None:
    assert no_painel(dono, "HF05")["usado"] is True
    recusado = dono.delete(f"{ROTA}/HF05")
    assert recusado.status_code == 409
    assert pasta_de_fotos(config, "HF05")

    assert dono.post(ROTA, json=NOVO).status_code == 201
    assert enviar(dono, imagem(), "HF900").status_code == 200
    assert dono.delete(f"{ROTA}/HF900").status_code == 204
    assert pasta_de_fotos(config, "HF900") == []
    assert no_site(cliente, "HF900") is None


def test_venda_excluida_tambem_conta_como_uso(dono: TestClient) -> None:
    lancar(dono, itens=[SAUVAGE])
    [venda] = vendas(dono)
    assert dono.delete(f"/api/painel/vendas/{venda['id']}").status_code == 204

    assert no_painel(dono, "HF05")["usado"] is True
    assert dono.delete(f"{ROTA}/HF05").status_code == 409
