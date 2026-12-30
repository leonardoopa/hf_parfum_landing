import type { Cursor, Lista } from "./tipos";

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
export async function buscar<T extends { id: number }, Filtro>(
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

/** A página seguinte entra no fim. Se o filtro já mudou, ela é de outra lista. */
export function acrescentar<T extends { id: number }, Filtro>(
  atual: Paginas<T, Filtro>,
  seguinte: Paginas<T, Filtro>,
  compara: (a: T, b: T) => number,
): Paginas<T, Filtro> {
  if (JSON.stringify(atual.filtro) !== JSON.stringify(seguinte.filtro)) return atual;
  return { ...seguinte, itens: juntar(atual.itens, seguinte.itens, compara) };
}
