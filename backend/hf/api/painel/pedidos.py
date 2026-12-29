"""Pedidos feitos pelo site, vistos pelo dono."""

from typing import Annotated

from fastapi import APIRouter, Depends

from hf.api.esquemas.pedidos import PaginaDePedidos, PedidoDoPainel
from hf.api.painel.parametros import Id
from hf.dependencias import obter_servico_painel_pedidos
from hf.dominio.pedidos import Estado
from hf.servicos.pedidos import ServicoPainelPedidos

rotas = APIRouter(prefix="/pedidos")

Servico = Annotated[ServicoPainelPedidos, Depends(obter_servico_painel_pedidos)]


@rotas.get("")
def listar(
    servico: Servico,
    estado: Estado | None = None,
    busca: str = "",
    antes: Id | None = None,
) -> PaginaDePedidos:
    return PaginaDePedidos.de(servico.listar(estado, busca, antes))


@rotas.post("/{pedido_id}/nao-fechou")
def nao_fechou(pedido_id: Id, servico: Servico) -> PedidoDoPainel:
    return PedidoDoPainel.model_validate(servico.nao_fechou(pedido_id))


@rotas.post("/{pedido_id}/reabrir")
def reabrir(pedido_id: Id, servico: Servico) -> PedidoDoPainel:
    return PedidoDoPainel.model_validate(servico.reabrir(pedido_id))
