import { PEDIDOS, trocarPedido } from "../modelo/pedidos";
import type { EstadoDoPedido, Pedido } from "../modelo/tipos";
import { useLista } from "./lista";

export function usePedidos(estado: EstadoDoPedido | null, busca: string) {
  const { alterar, ...lista } = useLista(PEDIDOS, { estado, busca });
  const trocar = (novo: Pedido) => alterar((atual) => trocarPedido(atual, novo));
  return { ...lista, trocar };
}
