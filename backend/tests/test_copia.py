import asyncio
import logging
import sqlite3
from collections.abc import Iterator
from contextlib import closing
from datetime import UTC, datetime, timedelta
from itertools import count
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from hf import __main__ as comandos
from hf.app import criar_app
from hf.config import Configuracao
from hf.modelo.dados.base import arquivo_sqlite
from hf.modelo.dados.copias import agenda, copia, restauracao
from hf.modelo.dominio.erros import ErroDeNegocio

AGORA = datetime(2026, 12, 29, 15, 30, 5, tzinfo=UTC)


class Relogio:
    agora = AGORA

    def __call__(self) -> datetime:
        return self.agora


@pytest.fixture
def relogio() -> Relogio:
    return Relogio()


@pytest.fixture
def banco(tmp_path: Path) -> Iterator[Path]:
    caminho = tmp_path / "hf.db"
    with closing(sqlite3.connect(caminho)) as conexao:
        conexao.execute("PRAGMA journal_mode=WAL")
        conexao.execute("CREATE TABLE alembic_version (version_num TEXT)")
        conexao.execute("CREATE TABLE notas (texto TEXT)")
        conexao.execute("INSERT INTO notas VALUES ('antiga')")
        conexao.commit()
    yield caminho


def notas(caminho: Path) -> list[str]:
    with closing(sqlite3.connect(caminho)) as conexao:
        return [linha[0] for linha in conexao.execute("SELECT texto FROM notas")]


def anotar(caminho: Path, texto: str) -> None:
    with closing(sqlite3.connect(caminho)) as conexao:
        conexao.execute("INSERT INTO notas VALUES (?)", (texto,))
        conexao.commit()


def test_copia_com_banco_em_uso(banco: Path, tmp_path: Path) -> None:
    with closing(sqlite3.connect(banco)) as escrita:
        escrita.execute("INSERT INTO notas VALUES ('confirmada')")
        escrita.commit()
        escrita.execute("INSERT INTO notas VALUES ('pela metade')")

        feita = copia.copiar(banco, tmp_path / "copias", AGORA)

    assert feita == tmp_path / "copias" / "hf-20261229-153005.db"
    with closing(sqlite3.connect(feita)) as conexao:
        assert conexao.execute("PRAGMA integrity_check").fetchone() == ("ok",)
        assert conexao.execute("PRAGMA journal_mode").fetchone() == ("delete",)
    assert notas(feita) == ["antiga", "confirmada"]
    assert [p.name for p in feita.parent.iterdir()] == [feita.name]


def test_banco_ausente_nao_gera_copia(tmp_path: Path) -> None:
    with pytest.raises(sqlite3.OperationalError):
        copia.copiar(tmp_path / "nada.db", tmp_path / "copias", AGORA)

    assert not (tmp_path / "nada.db").exists()
    assert list((tmp_path / "copias").iterdir()) == []


def test_mantem_30(tmp_path: Path) -> None:
    dias = (AGORA - timedelta(days=atraso) for atraso in range(34, -1, -1))
    nomes = [f"hf-{dia:%Y%m%d-%H%M%S}.db" for dia in dias]
    for nome in [*nomes, "antes-da-restauracao-20260101-000000.db"]:
        (tmp_path / nome).touch()

    copia.limpar(tmp_path)

    restantes = sorted(p.name for p in tmp_path.iterdir())
    assert restantes == ["antes-da-restauracao-20260101-000000.db", *nomes[5:]]


def test_restaurar(banco: Path, tmp_path: Path) -> None:
    feita = copia.copiar(banco, tmp_path / "copias", AGORA)
    anotar(banco, "nova")

    guardado = restauracao.restaurar(feita, banco, AGORA)

    assert notas(banco) == ["antiga"]
    assert guardado == tmp_path / "antes-da-restauracao-20261229-153005.db"
    assert notas(guardado) == ["antiga", "nova"]


def test_restaurar_com_banco_atual_estragado(banco: Path, tmp_path: Path) -> None:
    feita = copia.copiar(banco, tmp_path / "copias", AGORA)
    banco.write_bytes(b"isto nao e um banco" * 100)

    guardado = restauracao.restaurar(feita, banco, AGORA)

    assert notas(banco) == ["antiga"]
    assert guardado and guardado.read_bytes().startswith(b"isto nao")


@pytest.mark.parametrize("conteudo", [b"", b"isto nao e um banco" * 100])
def test_restaurar_recusa_arquivo_ruim(banco: Path, tmp_path: Path, conteudo: bytes) -> None:
    ruim = tmp_path / "ruim.db"
    ruim.write_bytes(conteudo)

    for arquivo in (ruim, tmp_path / "nao-existe.db"):
        with pytest.raises(ErroDeNegocio):
            restauracao.restaurar(arquivo, banco, AGORA)

    assert notas(banco) == ["antiga"]
    assert not list(tmp_path.glob("antes-da-restauracao-*"))


def test_restaurar_recusa_com_o_banco_em_uso(banco: Path, tmp_path: Path) -> None:
    feita = copia.copiar(banco, tmp_path / "copias", AGORA)
    anotar(banco, "nova")

    with closing(sqlite3.connect(banco)) as aberta:
        aberta.execute("SELECT * FROM notas").fetchall()
        with pytest.raises(ErroDeNegocio, match="docker compose stop"):
            restauracao.restaurar(feita, banco, AGORA)

    assert notas(banco) == ["antiga", "nova"]
    assert not list(tmp_path.glob("antes-da-restauracao-*"))


def test_comando_restaurar_recusa_com_o_site_no_ar(
    config: Configuracao, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    monkeypatch.setenv("HF_BANCO", config.banco)
    monkeypatch.setenv("HF_DADOS", str(config.dados))

    with TestClient(criar_app(config)) as cliente:
        feita = next((config.dados / "copias").glob("hf-*.db"))
        assert comandos.main(["restaurar", str(feita)]) == 1
        assert cliente.get("/saude").status_code == 200

    saida = capsys.readouterr()
    assert "Banco restaurado" not in saida.out
    assert "docker compose stop" in saida.err


def test_restaurar_com_paginas_do_banco_estragadas(banco: Path, tmp_path: Path) -> None:
    feita = copia.copiar(banco, tmp_path / "copias", AGORA)
    with closing(sqlite3.connect(banco)) as conexao:
        conexao.execute("PRAGMA wal_checkpoint(TRUNCATE)")
    inteiro = banco.read_bytes()
    banco.write_bytes(inteiro[:100] + b"\xff" * (len(inteiro) - 100))

    restauracao.restaurar(feita, banco, AGORA)

    assert notas(banco) == ["antiga"]


@pytest.mark.parametrize("argumentos", [["copia"], ["restaurar", "qualquer.db"]])
def test_erro_de_arquivo_tem_mensagem_propria(
    config: Configuracao,
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
    argumentos: list[str],
) -> None:
    def sem_espaco(*_: object) -> None:
        raise OSError(28, "No space left on device", "/dados/copias")

    monkeypatch.setenv("HF_BANCO", config.banco)
    monkeypatch.setattr(comandos, "copiar", sem_espaco)
    monkeypatch.setattr(comandos, "restaurar", sem_espaco)

    assert comandos.main(argumentos) == 1

    erro = capsys.readouterr().err
    assert "No space left on device" in erro
    assert "espaço em disco" in erro
    assert "HF_BANCO" not in erro


def test_o_laco_repete_a_copia(banco: Path, tmp_path: Path) -> None:
    destino = tmp_path / "copias"
    momentos = (AGORA + timedelta(days=dia) for dia in count())

    async def esperar_tres() -> None:
        async with agenda.copias_diarias(banco, destino, lambda: next(momentos), intervalo=0.01):
            async with asyncio.timeout(5):
                while len(list(destino.glob("hf-*.db"))) < 3:
                    await asyncio.sleep(0.01)

    asyncio.run(esperar_tres())


def test_copia_diaria(banco: Path, tmp_path: Path, relogio: Relogio) -> None:
    destino = tmp_path / "copias"

    assert copia.copiar_se_preciso(banco, destino, relogio())
    relogio.agora += timedelta(hours=23)
    assert copia.copiar_se_preciso(banco, destino, relogio()) is None
    relogio.agora += timedelta(hours=1)
    assert copia.copiar_se_preciso(banco, destino, relogio())

    assert len(list(destino.iterdir())) == 2


def test_a_subida_do_site_faz_uma_copia(config: Configuracao) -> None:
    for _ in range(2):
        with TestClient(criar_app(config)):
            pass

    assert len(list((config.dados / "copias").glob("hf-*.db"))) == 1


def test_falha_na_copia_nao_derruba_o_site(
    config: Configuracao, monkeypatch: pytest.MonkeyPatch, caplog: pytest.LogCaptureFixture
) -> None:
    def falhar(*_: object) -> None:
        raise OSError("disco cheio")

    monkeypatch.setattr(agenda, "copiar_se_preciso", falhar)

    with TestClient(criar_app(config)) as cliente:
        assert cliente.get("/saude").status_code == 200

    assert "Não foi possível copiar o banco." in caplog.text


def test_banco_que_nao_e_sqlite_avisa_e_nao_copia(
    tmp_path: Path, caplog: pytest.LogCaptureFixture
) -> None:
    assert arquivo_sqlite("postgresql://u:s@servidor/hf") is None
    assert arquivo_sqlite("sqlite://") is None

    async def subir() -> None:
        async with agenda.copias_diarias(None, tmp_path / "copias"):
            pass

    with caplog.at_level(logging.WARNING):
        asyncio.run(subir())

    assert len(caplog.records) == 1
    assert not (tmp_path / "copias").exists()


def test_comandos_copia_e_restaurar(
    config: Configuracao, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    criar_app(config).state.sessoes.kw["bind"].dispose()  # o site parado
    monkeypatch.setenv("HF_BANCO", config.banco)
    monkeypatch.setenv("HF_DADOS", str(config.dados))

    assert comandos.main(["copia"]) == 0
    feita = next((config.dados / "copias").glob("hf-*.db"))
    assert str(feita) in capsys.readouterr().out
    assert comandos.main(["restaurar", str(feita)]) == 0
    assert list(config.dados.glob("antes-da-restauracao-*.db"))
    assert comandos.main(["restaurar", str(config.dados / "nada.db")]) == 1
