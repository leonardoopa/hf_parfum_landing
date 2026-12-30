"""Como um erro aparece: {"erro": ..., "campo": ...}, conforme docs/contrato-api.md."""

from collections.abc import Mapping, Sequence
from typing import Any

from starlette.responses import JSONResponse

from hf.visao.esquemas.texto import PARA_A_PESSOA

MENSAGENS_HTTP = {
    404: "Não encontramos o que você procura.",
    405: "Ação não permitida neste endereço.",
}
MENSAGEM_GENERICA = "Não foi possível concluir. Tente de novo."
MENSAGEM_BANCO = "Estamos fora do ar por um instante. Tente de novo em alguns minutos."


def resposta_de_erro(
    status: int,
    erro: str,
    campo: str | None = None,
    cabecalhos: Mapping[str, str] | None = None,
) -> JSONResponse:
    return JSONResponse({"erro": erro, "campo": campo}, status_code=status, headers=cabecalhos)


def _campo(local: Sequence[Any]) -> str | None:
    nomes = [parte for parte in local[1:] if isinstance(parte, str)]
    return nomes[-1] if nomes else None


def _mensagem_de_validacao(tipo: str) -> str:
    if tipo == "json_invalid":
        return "Não foi possível ler o que foi enviado."
    if tipo == "missing":
        return "Preencha este campo."
    return "Valor inválido."


def resposta_de_validacao(erros: Sequence[Mapping[str, Any]]) -> JSONResponse:
    """Só o primeiro erro: a tela mostra um de cada vez."""
    primeiro = erros[0]
    tipo = primeiro["type"]
    mensagem = primeiro["msg"] if tipo == PARA_A_PESSOA else _mensagem_de_validacao(tipo)
    return resposta_de_erro(422, mensagem, _campo(primeiro["loc"]))
