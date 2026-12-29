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
    assert Configuracao(producao=True, whatsapp="5581999030349", chave="x" * 32).producao


def test_le_variaveis_com_prefixo(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("HF_ORIGINAIS", "false")
    monkeypatch.setenv("HF_WHATSAPP", "123")

    config = ler_configuracao()

    assert (config.originais, config.whatsapp) == (False, "123")
