import io
import os
import secrets
import subprocess
import sys
from pathlib import Path

import pytest

from hf.__main__ import main
from hf.dados.base import criar_sessoes
from hf.dados.repositorios.contas import RepositorioContasSQL
from hf.dominio.erros import ErroDeNegocio
from hf.servicos.acesso import ServicoAcesso

BACKEND = Path(__file__).parent.parent


@pytest.fixture
def banco(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> str:
    url = f"sqlite:///{tmp_path / 'hf.db'}"
    monkeypatch.setenv("HF_BANCO", url)
    monkeypatch.setenv("HF_DADOS", str(tmp_path))
    return url


def servico(banco: str) -> ServicoAcesso:
    return ServicoAcesso(RepositorioContasSQL(criar_sessoes(banco)), "k" * 32)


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


@pytest.mark.parametrize(("confirmacao", "saida"), [("igual", 0), ("diferente", 1)])
def test_senha_digitada_duas_vezes(
    banco: str, monkeypatch: pytest.MonkeyPatch, confirmacao: str, saida: int
) -> None:
    senha = secrets.token_urlsafe(16)
    digitadas = iter([senha, senha if confirmacao == "igual" else f"{senha}x"])
    monkeypatch.setattr("getpass.getpass", lambda _: next(digitadas))

    assert main(["conta"]) == saida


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
