import type { Catalogo, Item, Ml, Tabela, Tipo } from "./tipos";

export const LIMITE_POR_ITEM = 999;
/** Do maior para o menor, como aparecem no site e na mensagem. */
export const TAMANHOS: Ml[] = [100, 30];

const eh = (codigo: string, ml: Ml) => (item: Item) => item.codigo === codigo && item.ml === ml;

export function quantidade(itens: Item[], codigo: string, ml: Ml): number {
  return itens.find(eh(codigo, ml))?.qtd ?? 0;
}

export function definir(itens: Item[], codigo: string, ml: Ml, qtd: number): Item[] {
  if (Number.isNaN(qtd)) return itens;
  const nova = Math.min(LIMITE_POR_ITEM, Math.max(0, Math.trunc(qtd)));
  const mesmo = eh(codigo, ml);
  if (nova === 0) return itens.filter((item) => !mesmo(item));
  if (!itens.some(mesmo)) return [...itens, { codigo, ml, qtd: nova }];
  return itens.map((item) => (mesmo(item) ? { ...item, qtd: nova } : item));
}

export function mudar(itens: Item[], codigo: string, ml: Ml, delta: number): Item[] {
  return definir(itens, codigo, ml, quantidade(itens, codigo, ml) + delta);
}

export function unidades(itens: Item[]): number {
  return itens.reduce((soma, item) => soma + item.qtd, 0);
}

export function tipoDe(itens: Item[], minimo: number): Tipo {
  return unidades(itens) >= minimo ? "atacado" : "varejo";
}

export function tabelaDe(itens: Item[], catalogo: Catalogo): Tabela {
  const atacado = tipoDe(itens, catalogo.minimo_atacado) === "atacado";
  return atacado ? catalogo.precos_atacado : catalogo.precos;
}

/** Soma o que tem preço. O resto está em `aCombinar`. */
export function total(itens: Item[], tabela: Tabela): number {
  return itens.reduce((soma, { ml, qtd }) => soma + qtd * (tabela[ml] ?? 0), 0);
}

export function semPreco(tabela: Tabela): Ml[] {
  return TAMANHOS.filter((ml) => tabela[ml] === undefined);
}

/** Tamanhos do pedido que não têm preço na tabela. */
export function aCombinar(itens: Item[], tabela: Tabela): Ml[] {
  return semPreco(tabela).filter((ml) => itens.some((item) => item.ml === ml));
}

/** Nulo enquanto falta combinar o valor de algum tamanho. */
export function totalFechado(itens: Item[], tabela: Tabela): number | null {
  return aCombinar(itens, tabela).length > 0 ? null : total(itens, tabela);
}

export function faltam(itens: Item[], minimo: number): number {
  return Math.max(0, minimo - unidades(itens));
}

export function conferir(itens: Item[], catalogo: Catalogo): { itens: Item[]; retirados: Item[] } {
  const vende = ({ codigo, ml }: Item) =>
    catalogo.perfumes.some((p) => p.codigo === codigo && !p.esgotado.includes(ml));
  return { itens: itens.filter(vende), retirados: itens.filter((item) => !vende(item)) };
}
