from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session

from hf.config import Configuracao
from hf.dados.modelos import PerfumeDB, PrecoDB
from hf.dados.semente import semear


def _catalogo(cliente: TestClient) -> Any:
    return cliente.get("/api/catalogo").json()


def _derrubar_banco(monkeypatch: pytest.MonkeyPatch) -> None:
    def falhar(*_args: object, **_kwargs: object) -> None:
        raise OperationalError("select", {}, Exception("disco fora"))

    monkeypatch.setattr(Session, "scalars", falhar)
    monkeypatch.setattr(Session, "execute", falhar)


def test_catalogo_inicial(cliente: TestClient) -> None:
    c = _catalogo(cliente)

    assert len(c["perfumes"]) == 52 and c["precos"] == {"100": 12000, "30": 5000}
    assert (c["whatsapp"], c["minimo_atacado"], c["originais"]) == ("5581999030349", 10, True)
    assert [p["genero"] for p in c["perfumes"]].count("m") == 29
    hf05 = next(p for p in c["perfumes"] if p["codigo"] == "HF05")
    assert set(hf05) == {"codigo", "ref", "notas", "genero", "esgotado", "foto"}
    assert hf05["ref"] == "Sauvage Dior" and cliente.get(hf05["foto"]).status_code == 200


def test_foto_tem_cache_de_um_ano(cliente: TestClient) -> None:
    foto = _catalogo(cliente)["perfumes"][0]["foto"]

    resposta = cliente.get(foto)

    assert resposta.headers["cache-control"] == "public, max-age=31536000, immutable"


def test_perfume_oculto_nao_aparece(cliente: TestClient, sessao: Session) -> None:
    sessao.get_one(PerfumeDB, "HF05").oculto = True
    sessao.commit()

    codigos = [p["codigo"] for p in _catalogo(cliente)["perfumes"]]

    assert len(codigos) == 51 and "HF05" not in codigos


def test_esgotado_vem_por_tamanho(cliente: TestClient, sessao: Session) -> None:
    sessao.get_one(PerfumeDB, "HF01").esgotado = [100, 30]
    sessao.commit()

    assert _catalogo(cliente)["perfumes"][0]["esgotado"] == [30, 100]


def test_sem_originais_nao_ha_foto(cliente_sem_originais: TestClient, config: Configuracao) -> None:
    c = _catalogo(cliente_sem_originais)
    arquivo = next((config.dados / "fotos").glob("HF05-*.webp")).name

    assert c["originais"] is False
    assert all(p["foto"] is None for p in c["perfumes"])
    assert cliente_sem_originais.get(f"/fotos/{arquivo}").status_code == 404


def test_banco_fora_do_ar_usa_ultima_copia(
    cliente: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    assert cliente.get("/api/catalogo").status_code == 200

    _derrubar_banco(monkeypatch)
    resposta = cliente.get("/api/catalogo")

    assert resposta.status_code == 200 and len(resposta.json()["perfumes"]) == 52


def test_banco_fora_do_ar_sem_copia(cliente: TestClient, monkeypatch: pytest.MonkeyPatch) -> None:
    _derrubar_banco(monkeypatch)

    resposta = cliente.get("/api/catalogo")

    assert resposta.status_code == 503
    assert resposta.json()["campo"] is None and resposta.json()["erro"]


def test_saude(cliente: TestClient, monkeypatch: pytest.MonkeyPatch) -> None:
    assert cliente.get("/saude").json() == {"ok": True}

    _derrubar_banco(monkeypatch)

    assert cliente.get("/saude").status_code == 503


def test_semente_nao_repete(sessao: Session, config: Configuracao) -> None:
    sessao.get_one(PrecoDB, 100).centavos = 13000
    sessao.commit()

    semear(sessao, config.dados / "fotos")
    semear(sessao, config.dados / "fotos")

    assert sessao.scalar(select(func.count()).select_from(PerfumeDB)) == 52
    assert sessao.get_one(PrecoDB, 100).centavos == 13000
