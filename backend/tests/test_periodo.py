from datetime import UTC, date, datetime

import pytest

from hf.modelo.dominio.erros import ErroDeNegocio
from hf.modelo.dominio.periodo import Periodo, hoje, mes_de


def test_hoje_usa_sao_paulo() -> None:
    assert hoje(datetime(2027, 1, 1, 2, 30, tzinfo=UTC)) == date(2026, 12, 31)


def test_hoje_vira_as_tres_da_manha_em_utc() -> None:
    assert hoje(datetime(2027, 1, 1, 3, 0, tzinfo=UTC)) == date(2027, 1, 1)


@pytest.mark.parametrize(
    ("dia", "ultimo"),
    [(date(2026, 12, 29), 31), (date(2027, 2, 1), 28), (date(2028, 2, 29), 29)],
)
def test_mes_inteiro(dia: date, ultimo: int) -> None:
    assert mes_de(dia) == Periodo(dia.replace(day=1), dia.replace(day=ultimo))


def test_periodo_de_um_dia() -> None:
    assert Periodo(date(2027, 1, 1), date(2027, 1, 1)).de == date(2027, 1, 1)


def test_periodo_invertido_nao_existe() -> None:
    with pytest.raises(ErroDeNegocio) as erro:
        Periodo(date(2027, 1, 2), date(2027, 1, 1))

    assert (type(erro.value), erro.value.campo) == (ErroDeNegocio, "de")
