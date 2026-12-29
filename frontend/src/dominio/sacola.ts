import type { Catalogo, Item, Ml, Precos, Tipo } from "./tipos";

export const LIMITE_POR_ITEM = 999;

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

export function total(itens: Item[], precos: Precos): number {
  return itens.reduce((soma, item) => soma + item.qtd * precos[item.ml], 0);
}

export function faltam(itens: Item[], minimo: number): number {
  return Math.max(0, minimo - unidades(itens));
}

export function conferir(itens: Item[], catalogo: Catalogo): { itens: Item[]; retirados: Item[] } {
  const vende = ({ codigo, ml }: Item) =>
    catalogo.perfumes.some((p) => p.codigo === codigo && !p.esgotado.includes(ml));
  return { itens: itens.filter(vende), retirados: itens.filter((item) => !vende(item)) };
}
