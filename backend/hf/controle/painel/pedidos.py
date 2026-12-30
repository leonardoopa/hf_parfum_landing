"""Pedidos feitos pelo site, vistos pelo dono."""

from fastapi import APIRouter

from hf.controle.dependencias import PainelPedidos, Vendas
from hf.controle.painel.parametros import Id
from hf.modelo.dominio.pedidos import Estado
from hf.visao.esquemas.pedidos import PaginaDePedidos, PedidoDoPainel
from hf.visao.esquemas.vendas import Fechamento, VendaResposta

rotas = APIRouter(prefix="/pedidos")


@rotas.get("")
def listar(
    servico: PainelPedidos,
    estado: Estado | None = None,
    busca: str = "",
    antes: Id | None = None,
) -> PaginaDePedidos:
    return PaginaDePedidos.de(servico.listar(estado, busca, antes))


@rotas.post("/{pedido_id}/vendido", status_code=201)
def vendido(pedido_id: Id, fechamento: Fechamento, servico: Vendas) -> VendaResposta:
    venda = servico.fechar_pedido(pedido_id, fechamento.para_dominio())
    return VendaResposta.model_validate(venda)


@rotas.post("/{pedido_id}/nao-fechou")
def nao_fechou(pedido_id: Id, servico: PainelPedidos) -> PedidoDoPainel:
    return PedidoDoPainel.model_validate(servico.nao_fechou(pedido_id))


@rotas.post("/{pedido_id}/reabrir")
def reabrir(pedido_id: Id, servico: PainelPedidos) -> PedidoDoPainel:
    return PedidoDoPainel.model_validate(servico.reabrir(pedido_id))
