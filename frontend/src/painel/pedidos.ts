import { api, type EstadoDoPedido, type Pedido } from "./api";
import { useAcao, useCarregamento } from "./requisicoes";

/** Pedidos do filtro, em páginas. Um pedido marcado fica no lugar até a próxima busca. */
export function usePedidos(estado: EstadoDoPedido | null, busca: string) {
  const { dados, versao, alterar, ...lista } = useCarregamento(`${estado}/${busca}`, () =>
    api.pedidos({ estado, busca }),
  );

  const mais = useAcao(async () => {
    const pagina = await api.pedidos({ estado, busca, antes: dados?.proximo });
    alterar((atual, versaoAtual) =>
      versaoAtual === versao
        ? { itens: [...atual.itens, ...pagina.itens], proximo: pagina.proximo }
        : atual,
    );
  });

  const trocar = (novo: Pedido) =>
    alterar(({ itens, proximo }) => ({
      itens: itens.map((pedido) => (pedido.id === novo.id ? novo : pedido)),
      proximo,
    }));

  return { ...lista, itens: dados?.itens, temMais: Boolean(dados?.proximo), mais, trocar };
}
