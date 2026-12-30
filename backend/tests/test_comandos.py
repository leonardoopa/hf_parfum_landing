import io
import os
import secrets
import subprocess
import sys
from pathlib import Path

import pytest

from hf.__main__ import main
from hf.modelo.dados.base import criar_sessoes, migrar
from hf.modelo.dados.repositorios.contas import RepositorioContasSQL
from hf.modelo.dominio.erros import ErroDeNegocio
from hf.modelo.servicos.acesso import ServicoAcesso

BACKEND = Path(__file__).parent.parent


@pytest.fixture
def banco(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> str:
    url = f"sqlite:///{tmp_path / 'hf.db'}"
    monkeypatch.setenv("HF_BANCO", url)
    monkeypatch.setenv("HF_DADOS", str(tmp_path))
    return url


def servico(banco: str) -> ServicoAcesso:
    return ServicoAcesso(RepositorioContasSQL(criar_sessoes(banco)), "k" * 32)


def senha_guardada(banco: str) -> str | None:
    migrar(banco)
    return RepositorioContasSQL(criar_sessoes(banco)).senha_hash()


def rodar(senha: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [sys.executable, "-m", "hf", "conta", "--senha-stdin"],
        input=f"{senha}\n",
        capture_output=True,
        text=True,
        cwd=BACKEND,
        env=os.environ.copy(),
        timeout=30,
    )


def test_comando_conta(banco: str) -> None:
    antiga, nova = secrets.token_urlsafe(16), secrets.token_urlsafe(16)

    criacao = rodar(antiga)
    token = servico(banco).entrar(antiga)
    troca = rodar(nova)

    assert (criacao.returncode, troca.returncode) == (0, 0)
    for saida in (criacao, troca):
        assert antiga not in saida.stdout + saida.stderr
        assert nova not in saida.stdout + saida.stderr
    assert not servico(banco).conferir(token)
    with pytest.raises(ErroDeNegocio):
        servico(banco).entrar(antiga)
    assert servico(banco).entrar(nova)


def test_senha_curta_falha_sem_criar_conta(
    banco: str, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    monkeypatch.setattr("sys.stdin", io.StringIO("curta\n"))

    assert main(["conta", "--senha-stdin"]) == 1
    assert "entre 10 e 200" in capsys.readouterr().err
    assert senha_guardada(banco) is None


def digitar(monkeypatch: pytest.MonkeyPatch, *senhas: str) -> None:
    digitadas = iter(senhas)
    monkeypatch.setattr("getpass.getpass", lambda _: next(digitadas))


def test_senha_digitada_duas_vezes(banco: str, monkeypatch: pytest.MonkeyPatch) -> None:
    senha = secrets.token_urlsafe(16)
    digitar(monkeypatch, senha, senha)

    assert main(["conta"]) == 0
    assert servico(banco).entrar(senha)


def test_senhas_diferentes_nao_gravam_nada(banco: str, monkeypatch: pytest.MonkeyPatch) -> None:
    senha = secrets.token_urlsafe(16)
    digitar(monkeypatch, senha, f"{senha}x")

    assert main(["conta"]) == 1
    assert senha_guardada(banco) is None


@pytest.mark.parametrize("forma", ["conta {}", "conta --senha-stdin={}", "{}"])
def test_senha_na_linha_de_comando_nao_e_repetida(
    banco: str, capsys: pytest.CaptureFixture[str], forma: str
) -> None:
    senha = secrets.token_hex(16)

    with pytest.raises(SystemExit) as saida:
        main(forma.format(senha).split())

    escrito = capsys.readouterr()
    assert saida.value.code == 2
    assert senha not in escrito.out + escrito.err
    assert "linha de comando" in escrito.err


@pytest.mark.parametrize("linha", ["restaurar", "", "copia demais", "conta --outra"])
def test_uso_errado_mostra_os_comandos(capsys: pytest.CaptureFixture[str], linha: str) -> None:
    with pytest.raises(SystemExit) as saida:
        main(linha.split())

    escrito = capsys.readouterr().err
    assert saida.value.code == 2
    for trecho in ("conta", "copia", "restaurar <arquivo>", "linha de comando"):
        assert trecho in escrito
    assert "não reconhecido" not in escrito
    assert "demais" not in escrito and "--outra" not in escrito


def test_digitacao_cancelada(banco: str, monkeypatch: pytest.MonkeyPatch) -> None:
    def cancelar(_: str) -> str:
        raise KeyboardInterrupt

    monkeypatch.setattr("getpass.getpass", cancelar)

    assert main(["conta"]) == 1


def test_configuracao_invalida(
    monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    monkeypatch.setenv("HF_PRODUCAO", "true")

    assert main(["conta"]) == 1
    assert "HF_" in capsys.readouterr().err
