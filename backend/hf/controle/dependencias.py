"""Entrega às rotas os casos de uso prontos. Quem os monta é `hf.montagem`."""

from collections.abc import Callable
from dataclasses import dataclass
from typing import Annotated, cast

from fastapi import Depends, Request

from hf.config import Configuracao
from hf.modelo.servicos.acesso import ServicoAcesso
from hf.modelo.servicos.catalogo import ServicoCatalogo
from hf.modelo.servicos.pedidos import ServicoPainelPedidos, ServicoPedidos
from hf.modelo.servicos.perfumes import ServicoPerfumes
from hf.modelo.servicos.resumo import ServicoResumo
from hf.modelo.servicos.vendas import ServicoVendas


@dataclass(frozen=True)
class Servicos:
    """Tudo o que as rotas podem pedir ao modelo. Fica em `app.state.servicos`."""

    acesso: ServicoAcesso
    catalogo: ServicoCatalogo
    painel_pedidos: ServicoPainelPedidos
    pedidos: ServicoPedidos
    perfumes: ServicoPerfumes
    resumo: ServicoResumo
    vendas: ServicoVendas
    banco_responde: Callable[[], bool]


def _config(request: Request) -> Configuracao:
    return cast(Configuracao, request.app.state.config)


def _entregar(escolher: Callable[[Servicos], object]) -> Callable[[Request], object]:
    def entregar(request: Request) -> object:
        return escolher(request.app.state.servicos)

    return entregar


Config = Annotated[Configuracao, Depends(_config)]
Acesso = Annotated[ServicoAcesso, Depends(_entregar(lambda s: s.acesso))]
Catalogo = Annotated[ServicoCatalogo, Depends(_entregar(lambda s: s.catalogo))]
PainelPedidos = Annotated[ServicoPainelPedidos, Depends(_entregar(lambda s: s.painel_pedidos))]
Pedidos = Annotated[ServicoPedidos, Depends(_entregar(lambda s: s.pedidos))]
Perfumes = Annotated[ServicoPerfumes, Depends(_entregar(lambda s: s.perfumes))]
Resumo = Annotated[ServicoResumo, Depends(_entregar(lambda s: s.resumo))]
Vendas = Annotated[ServicoVendas, Depends(_entregar(lambda s: s.vendas))]
BancoResponde = Annotated[Callable[[], bool], Depends(_entregar(lambda s: s.banco_responde))]
