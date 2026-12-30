import { api } from "./api";
import { juntar, type Colecao, type Paginas } from "./lista";
import type { EstadoDoPedido, Pedido } from "./tipos";

export type FiltroDePedidos = { estado: EstadoDoPedido | null; busca: string };

export const PEDIDOS: Colecao<Pedido, FiltroDePedidos> = {
  pagina: (filtro, antes) => api.pedidos({ ...filtro, antes }),
  compara: (a, b) => b.id - a.id,
};

const cabe = (pedido: Pedido, { estado, busca }: FiltroDePedidos) =>
  (!estado || pedido.estado === estado) && pedido.codigo.startsWith(busca);

type PedidosNaTela = Paginas<Pedido, FiltroDePedidos>;

/** Um pedido marcado fica na tela até a próxima busca, mesmo que já não seja do filtro. */
export function trocarPedido(atual: PedidosNaTela, novo: Pedido): PedidosNaTela {
  const estava = atual.itens.some(({ id }) => id === novo.id);
  if (!estava && !cabe(novo, atual.filtro)) return atual;
  return { ...atual, itens: juntar(atual.itens, [novo], PEDIDOS.compara) };
}
