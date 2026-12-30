import type { MouseEvent } from "react";
import { descartarRascunhos } from "../modelo/rascunho";
import type { Venda } from "../modelo/tipos";
import { comVenda, semVenda, VENDAS, type FiltroDeVendas } from "../modelo/vendas";
import { useLista } from "./lista";
import { navegar } from "./rotas";

/** A chave da venda abandonada não pode acompanhar a próxima, ou gravaria uma por cima da outra. */
const abandonarVendas = () => descartarRascunhos("venda-");
// voltar no navegador tira o formulário da tela sem passar por Fechar
window.addEventListener("popstate", abandonarVendas);

/** Abre o formulário sempre vazio: só recarregar a página traz o rascunho de volta. */
export function abrirNovaVenda(evento: MouseEvent<HTMLAnchorElement>) {
  abandonarVendas();
  navegar(evento);
}

export function useVendas(filtro: FiltroDeVendas) {
  const { alterar, ...lista } = useLista(VENDAS, filtro);
  return {
    ...lista,
    colocar: (venda: Venda) => alterar((atual) => comVenda(atual, venda)),
    tirar: (id: number) => alterar((atual) => semVenda(atual, id)),
  };
}
