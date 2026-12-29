"""Comandos do servidor: `python -m hf conta`, `copia` e `restaurar`."""

import argparse
import getpass
import sqlite3
import sys
from datetime import UTC, datetime
from pathlib import Path
from typing import NoReturn

from pydantic import ValidationError
from sqlalchemy.exc import SQLAlchemyError

from hf.config import Configuracao, ler_configuracao
from hf.dados.base import arquivo_sqlite, criar_sessoes, migrar
from hf.dependencias import montar_servico_acesso
from hf.dominio.erros import BancoIndisponivel, ErroDeNegocio
from hf.servicos.copia import copiar, limpar, restaurar


def _ler_senha(da_entrada_padrao: bool) -> str:
    if da_entrada_padrao:
        return sys.stdin.readline().rstrip("\r\n")
    senha = getpass.getpass("Senha nova: ")
    if getpass.getpass("Repita a senha: ") != senha:
        raise ErroDeNegocio("As duas senhas não são iguais.")
    return senha


def _conta(config: Configuracao, argumentos: argparse.Namespace) -> str:
    senha = _ler_senha(argumentos.senha_stdin)
    migrar(config.banco)
    montar_servico_acesso(config, criar_sessoes(config.banco)).definir_senha(senha)
    return "Senha gravada. As sessões abertas foram encerradas."


def _arquivo_do_banco(config: Configuracao) -> Path:
    banco = arquivo_sqlite(config.banco)
    if banco is None:
        raise ErroDeNegocio("As cópias só funcionam com banco SQLite.")
    return banco


def _copia(config: Configuracao, _: argparse.Namespace) -> str:
    destino = config.dados / "copias"
    arquivo = copiar(_arquivo_do_banco(config), destino, datetime.now(UTC))
    limpar(destino)
    return f"Cópia gravada em {arquivo}"


def _restaurar(config: Configuracao, argumentos: argparse.Namespace) -> str:
    guardado = restaurar(argumentos.arquivo, _arquivo_do_banco(config))
    antes = f" O banco anterior ficou em {guardado}" if guardado else ""
    return f"Banco restaurado.{antes}"


class LeitorDeComandos(argparse.ArgumentParser):
    def error(self, message: str) -> NoReturn:
        # A mensagem do argparse repete o que foi digitado, e pode ser a senha.
        self.exit(
            2,
            "Uso: python -m hf conta [--senha-stdin] | copia | restaurar <arquivo>\n"
            "A senha não vai na linha de comando: o comando conta pede a senha depois.\n",
        )


def _ler_argumentos(argv: list[str] | None) -> argparse.Namespace:
    leitor = LeitorDeComandos(prog="python -m hf")
    comandos = leitor.add_subparsers(required=True)
    conta = comandos.add_parser("conta", help="cria a conta do dono ou troca a senha")
    conta.add_argument("--senha-stdin", action="store_true", help="lê a senha da entrada padrão")
    conta.set_defaults(executar=_conta)
    copia = comandos.add_parser("copia", help="faz uma cópia do banco agora")
    copia.set_defaults(executar=_copia)
    volta = comandos.add_parser("restaurar", help="volta uma cópia, com o servidor parado")
    volta.add_argument("arquivo", type=Path)
    volta.set_defaults(executar=_restaurar)
    return leitor.parse_args(argv)


def _falhar(mensagem: str) -> int:
    print(mensagem, file=sys.stderr)
    return 1


def main(argv: list[str] | None = None) -> int:
    argumentos = _ler_argumentos(argv)
    try:
        print(argumentos.executar(ler_configuracao(), argumentos))
    except ErroDeNegocio as erro:
        return _falhar(erro.mensagem)
    except ValidationError:
        return _falhar("A configuração está errada. Confira as variáveis que começam com HF_.")
    except (BancoIndisponivel, SQLAlchemyError, sqlite3.Error, OSError):
        return _falhar("Não foi possível abrir o banco de dados. Confira HF_BANCO.")
    except (KeyboardInterrupt, EOFError):
        return _falhar("Operação cancelada.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
