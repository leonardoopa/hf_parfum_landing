import { api } from "./api";
import type { EstadoDoPedido, Pedido } from "./tipos";
import { juntar, useLista, type Colecao } from "./lista";

type Filtro = { estado: EstadoDoPedido | null; busca: string };

const PEDIDOS: Colecao<Pedido, Filtro> = {
  pagina: (filtro, antes) => api.pedidos({ ...filtro, antes }),
  compara: (a, b) => b.id - a.id,
};

const cabe = (pedido: Pedido, { estado, busca }: Filtro) =>
  (!estado || pedido.estado === estado) && pedido.codigo.startsWith(busca);

/** Um pedido marcado fica na tela até a próxima busca, mesmo que já não seja do filtro. */
export function usePedidos(estado: EstadoDoPedido | null, busca: string) {
  const { alterar, ...lista } = useLista(PEDIDOS, { estado, busca });
  const trocar = (novo: Pedido) =>
    alterar((atual) =>
      cabe(novo, atual.filtro) || atual.itens.some(({ id }) => id === novo.id)
        ? { ...atual, itens: juntar(atual.itens, [novo], PEDIDOS.compara) }
        : atual,
    );
  return { ...lista, trocar };
}
