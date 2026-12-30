import pytest

from hf.dominio.erros import ErroDeNegocio
from hf.dominio.pedidos import (
    EntradaPedido,
    Item,
    montar_pedido,
    somar_iguais,
    tipo_de,
    total_de,
)

PRECOS = {100: 12000, 30: 5000}


def entrada(*itens: Item, total_visto: int | None = None) -> EntradaPedido:
    return EntradaPedido(uid="u", codigo="K7P2", total_visto=total_visto, itens=itens)


@pytest.mark.parametrize(
    ("qtds", "tipo"),
    [([9], "varejo"), ([4, 5], "varejo"), ([10], "atacado"), ([4, 6], "atacado")],
)
def test_tipo(qtds: list[int], tipo: str) -> None:
    assert tipo_de([Item(f"HF{n:02}", 100, qtd) for n, qtd in enumerate(qtds)]) == tipo


def test_total() -> None:
    itens = [Item("HF05", 100, 2), Item("HF22", 30, 1)]

    assert total_de(itens, PRECOS) == 29000
    assert total_de(itens, {100: 5990}) is None


def test_soma_so_o_mesmo_perfume_no_mesmo_tamanho() -> None:
    itens = [Item("HF05", 100, 1), Item("HF05", 30, 2), Item("HF05", 100, 3)]

    assert somar_iguais(itens) == [Item("HF05", 100, 4), Item("HF05", 30, 2)]


def test_soma_acima_de_999_e_recusada() -> None:
    with pytest.raises(ErroDeNegocio) as recusa:
        montar_pedido(entrada(Item("HF05", 100, 500), Item("HF05", 100, 500)), PRECOS)

    assert recusa.value.campo == "qtd"
