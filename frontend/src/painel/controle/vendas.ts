import { descartarRascunhos } from "../modelo/rascunho";
import type { Venda } from "../modelo/tipos";
import { comVenda, semVenda, VENDAS, type FiltroDeVendas } from "../modelo/vendas";
import { useLista } from "./lista";

/** A chave da venda abandonada não pode acompanhar a próxima, ou gravaria uma por cima da outra. */
export const abandonarVendas = () => descartarRascunhos("venda-");
// voltar no navegador tira o formulário da tela sem passar por Fechar
window.addEventListener("popstate", abandonarVendas);

export function useVendas(filtro: FiltroDeVendas) {
  const { alterar, ...lista } = useLista(VENDAS, filtro);
  return {
    ...lista,
    colocar: (venda: Venda) => alterar((atual) => comVenda(atual, venda)),
    tirar: (id: number) => alterar((atual) => semVenda(atual, id)),
  };
}
