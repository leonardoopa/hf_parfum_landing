import type { Cursor, Lista } from "./tipos";
import { useCarregamento } from "../controle/requisicoes";

/** Como o servidor lista: `compara` deixa o mais novo primeiro. */
export type Colecao<T, Filtro> = {
  pagina: (filtro: Filtro, antes?: Cursor | null) => Promise<Lista<T>>;
  compara: (a: T, b: T) => number;
};

/** O filtro vai junto: enquanto a resposta nova não chega, a lista na tela é a do anterior. */
export type Paginas<T, Filtro> = Lista<T> & { filtro: Filtro };

/** Do item repetido, fica o que chegou por último. */
export function juntar<T extends { id: number }>(
  itens: T[],
  novos: T[],
  compara: (a: T, b: T) => number,
): T[] {
  return [...new Map([...itens, ...novos].map((item) => [item.id, item])).values()].sort(compara);
}

/** A primeira página e as que faltarem para chegar ao último item que já estava na tela. */
async function buscar<T extends { id: number }, Filtro>(
  { pagina, compara }: Colecao<T, Filtro>,
  filtro: Filtro,
  naTela?: Paginas<T, Filtro>,
): Promise<Paginas<T, Filtro>> {
  const ultimo = naTela?.itens.at(-1);
  let { itens, proximo } = await pagina(filtro);
  while (ultimo && proximo !== null && !itens.some((item) => compara(item, ultimo) >= 0)) {
    const seguinte = await pagina(filtro, proximo);
    itens = juntar(itens, seguinte.itens, compara);
    proximo = seguinte.proximo;
  }
  return { filtro, itens, proximo };
}

/** Lista do servidor, em páginas. Mudar o filtro recomeça da primeira. */
export function useLista<T extends { id: number }, Filtro extends object>(
  colecao: Colecao<T, Filtro>,
  filtro: Filtro,
) {
  const chave = JSON.stringify(filtro);
  const { dados, alterar, ...lista } = useCarregamento(chave, (naTela?: Paginas<T, Filtro>) =>
    buscar(colecao, filtro, naTela),
  );

  const buscarMais = async () => {
    const { itens, proximo } = await colecao.pagina(filtro, dados?.proximo);
    alterar((atual) =>
      JSON.stringify(atual.filtro) === chave
        ? { ...atual, itens: juntar(atual.itens, itens, colecao.compara), proximo }
        : atual,
    );
  };

  const temMais = !lista.trocando && Boolean(dados?.proximo);
  return { ...lista, itens: dados?.itens, temMais, buscarMais, alterar };
}
