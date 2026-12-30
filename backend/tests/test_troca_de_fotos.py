"""O que acontece com os arquivos quando trocas se cruzam ou o disco falha."""

import logging
import time
from collections.abc import Iterator
from concurrent.futures import ThreadPoolExecutor
from typing import Any

import pytest
from apoio_fotos import imagem
from apoio_perfumes import ROTA, enviar, no_painel, pasta_de_fotos
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import Engine, event

from hf.config import Configuracao
from hf.modelo.dados.tabelas import PerfumeDB
from hf.modelo.servicos.fotos import GuardaDeFotos


@pytest.fixture
def leituras_lentas(app: FastAPI) -> Iterator[None]:
    """Alarga o intervalo entre ler a foto anterior e gravar a nova."""
    with app.state.sessoes() as sessao:
        motor = sessao.get_bind()
    assert isinstance(motor, Engine)

    def esperar(_conexao: Any, _cursor: Any, comando: str, *_: Any) -> None:
        if comando.startswith("SELECT perfumes."):
            time.sleep(0.05)

    event.listen(motor, "after_cursor_execute", esperar)
    yield
    event.remove(motor, "after_cursor_execute", esperar)


def no_banco(app: FastAPI, codigo: str) -> str | None:
    with app.state.sessoes() as sessao:
        return sessao.get_one(PerfumeDB, codigo).foto


def test_trocas_ao_mesmo_tempo_deixam_um_arquivo_so(
    app: FastAPI, config: Configuracao, leituras_lentas: None
) -> None:
    servico = app.state.servicos.perfumes
    foto = imagem()

    with ThreadPoolExecutor(8) as linhas:
        list(linhas.map(lambda _: servico.trocar_foto("HF05", foto), range(8)))

    [sobrou] = pasta_de_fotos(config, "HF05")
    assert no_banco(app, "HF05") == sobrou


def test_arquivo_antigo_que_nao_sai_nao_recusa_a_troca(
    dono: TestClient, monkeypatch: pytest.MonkeyPatch, caplog: pytest.LogCaptureFixture
) -> None:
    antiga = no_painel(dono, "HF05")["foto"]

    def falhar(*_: object) -> None:
        raise OSError("sem permissão")

    monkeypatch.setattr(GuardaDeFotos, "apagar", falhar)

    with caplog.at_level(logging.WARNING, logger="hf.modelo.servicos.perfumes"):
        trocada = enviar(dono, imagem())
        tirada = dono.delete(f"{ROTA}/HF05/foto")

    assert trocada.status_code == 200 and trocada.json()["foto"] != antiga
    assert (tirada.status_code, tirada.json()["foto"]) == (200, None)
    assert caplog.text.count("Não foi possível apagar a foto") == 2
