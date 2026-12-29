import { api, type EstadoDoPedido, type Lista, type Pedido } from "./api";
import { useCarregamento } from "./requisicoes";

type Filtro = { estado: EstadoDoPedido | null; busca: string };
type Paginas = Filtro & Lista<Pedido>;

const cabe = (pedido: Pedido, { estado, busca }: Filtro) =>
  (!estado || pedido.estado === estado) && pedido.codigo.startsWith(busca);

/** Do mais novo para o mais antigo. Do pedido repetido, fica o que chegou por último. */
const juntar = (itens: Pedido[], novos: Pedido[]) =>
  [...new Map([...itens, ...novos].map((pedido) => [pedido.id, pedido])).values()].sort(
    (a, b) => b.id - a.id,
  );

/** A primeira página e as que faltarem para chegar ao último pedido que já estava na tela. */
async function buscar(filtro: Filtro, naTela?: Paginas): Promise<Paginas> {
  const ultimo = naTela?.itens.at(-1)?.id ?? Infinity;
  let pagina = await api.pedidos(filtro);
  let itens = pagina.itens;
  while (pagina.proximo !== null && !itens.some(({ id }) => id <= ultimo)) {
    pagina = await api.pedidos({ ...filtro, antes: pagina.proximo });
    itens = juntar(itens, pagina.itens);
  }
  return { ...filtro, itens, proximo: pagina.proximo };
}

/** Pedidos do filtro, em páginas. Um pedido marcado fica na tela até a próxima busca. */
export function usePedidos(estado: EstadoDoPedido | null, busca: string) {
  const filtro = { estado, busca };
  const { dados, alterar, ...lista } = useCarregamento(`${estado}/${busca}`, (naTela?: Paginas) =>
    buscar(filtro, naTela),
  );

  const buscarMais = async () => {
    const { itens, proximo } = await api.pedidos({ ...filtro, antes: dados?.proximo });
    alterar((atual) =>
      atual.estado === estado && atual.busca === busca
        ? { ...atual, itens: juntar(atual.itens, itens), proximo }
        : atual,
    );
  };
  const trocar = (novo: Pedido) =>
    alterar((atual) =>
      cabe(novo, atual) || atual.itens.some(({ id }) => id === novo.id)
        ? { ...atual, itens: juntar(atual.itens, [novo]) }
        : atual,
    );

  const temMais = !lista.trocando && Boolean(dados?.proximo);
  return { ...lista, itens: dados?.itens, temMais, buscarMais, trocar };
}
