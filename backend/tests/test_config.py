import pytest
from pydantic import ValidationError

from hf.config import Configuracao, ler_configuracao


def test_producao_exige_whatsapp_e_chave() -> None:
    with pytest.raises(ValidationError):
        Configuracao(producao=True, whatsapp="", chave="")
    with pytest.raises(ValidationError):
        Configuracao(producao=True, whatsapp="5581999030349", chave="curta")
    with pytest.raises(ValidationError):
        Configuracao(producao=True, whatsapp="", chave="x" * 32)


def test_producao_completa_e_aceita() -> None:
    completa = Configuracao(
        producao=True, whatsapp="5581999030349", chave="x" * 32, url_publica="https://loja.exemplo"
    )

    assert completa.producao


@pytest.mark.parametrize(
    "endereco",
    [
        None,
        " ",
        "loja.exemplo",
        "https://",
        "ftp://loja.exemplo",
        "http://loja.exemplo",
        "http://localhost.exemplo",
        "https://loja.exemplo:porta",
        "https://loja.exemplo/painel",
        "https://loja.exemplo?a=1",
        "https://loja.exemplo#a",
        "https://dono@loja.exemplo",
        "https://loja .exemplo",
        " https://loja.exemplo",
    ],
)
def test_producao_exige_o_endereco_publico(
    monkeypatch: pytest.MonkeyPatch, endereco: str | None
) -> None:
    if endereco is not None:
        monkeypatch.setenv("HF_URL_PUBLICA", endereco)

    with pytest.raises(ValidationError, match="HF_URL_PUBLICA") as recusa:
        Configuracao(producao=True, whatsapp="5581999030349", chave="x" * 32)

    assert "x" * 32 not in str(recusa.value)


@pytest.mark.parametrize(
    "endereco",
    [
        "https://loja.exemplo",
        "https://loja.exemplo/",
        "http://localhost:8080",
        "http://127.0.0.1:81",
    ],
)
def test_producao_aceita_https_e_a_propria_maquina(endereco: str) -> None:
    Configuracao(producao=True, whatsapp="5581999030349", chave="x" * 32, url_publica=endereco)


@pytest.mark.parametrize(
    ("variaveis", "nome"),
    [
        ({"whatsapp": "+5581999030349"}, "HF_WHATSAPP"),
        ({"whatsapp": "81 99903-0349"}, "HF_WHATSAPP"),
        ({"whatsapp": "123456789"}, "HF_WHATSAPP"),
        ({"whatsapp": "1" * 16}, "HF_WHATSAPP"),
        ({"chave": " " * 40}, "HF_CHAVE"),
    ],
)
def test_producao_recusa_numero_e_chave_mal_escritos(
    monkeypatch: pytest.MonkeyPatch, variaveis: dict[str, str], nome: str
) -> None:
    validas = {"whatsapp": "5581999030349", "chave": "x" * 32}
    for chave, valor in (validas | variaveis).items():
        monkeypatch.setenv(f"HF_{chave.upper()}", valor)
    monkeypatch.setenv("HF_URL_PUBLICA", "https://loja.exemplo")

    with pytest.raises(ValidationError, match=nome):
        Configuracao(producao=True)


def test_le_variaveis_com_prefixo(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("HF_ORIGINAIS", "false")
    monkeypatch.setenv("HF_WHATSAPP", "123")

    config = ler_configuracao()

    assert (config.originais, config.whatsapp) == (False, "123")
