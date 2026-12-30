import type { Precos } from "../../../modelo/tipos";
import { useAoVoltar } from "../aba";
import { useCatalogoDoPainel } from "../catalogo";

export function useTelaDeAjustes() {
  const { dados, alterar, ...busca } = useCatalogoDoPainel();
  useAoVoltar(busca.recarregar);
  return {
    busca,
    precos: dados?.precos,
    mudarPrecos: (precos: Precos) => alterar((atual) => ({ ...atual, precos })),
  };
}
