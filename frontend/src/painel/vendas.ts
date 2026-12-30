import { novoId } from "../dominio/pedido";
import type { Precos } from "../dominio/tipos";
import { api, type Canal, type NovaVenda, type Venda, type VendaEditada } from "./api";
import { fechar, type Conferencia } from "./fechamento";
import type { ErrosDe } from "./formulario";
import { juntar, useLista, type Colecao, type Paginas } from "./lista";
import type { Periodo } from "./periodo";
import { descartarRascunhos } from "./rascunho";
import { escreverValor } from "./valor";

/** O que está no formulário de venda. `chave` acompanha a venda nova até ela ser gravada. */
export type Lancamento = Conferencia & { canal: Canal | null; chave: string };

export const novoLancamento = (hoje: string): Lancamento => ({
  itens: [],
  tipo: null,
  valor: null,
  data: hoje,
  observacao: "",
  canal: null,
  chave: novoId(),
});

/** A chave da venda abandonada não pode acompanhar a próxima, ou gravaria uma por cima da outra. */
export const abandonarVendas = () => descartarRascunhos("venda-");
// voltar no navegador tira o formulário da tela sem passar por Fechar
window.addEventListener("popstate", abandonarVendas);

export const lancamentoDe = ({ itens, tipo, valor, data, observacao, canal }: Venda) => ({
  ...novoLancamento(data),
  itens,
  tipo,
  valor: escreverValor(valor),
  observacao,
  canal,
});

export function fecharLancamento(
  lancamento: Lancamento,
  precos: Precos,
  hoje: string,
): { venda: VendaEditada | null; erros: ErrosDe<Lancamento> } {
  const { fechamento, erros } = fechar(lancamento, precos, hoje);
  const { canal } = lancamento;
  if (!canal) {
    return { venda: null, erros: { ...erros, canal: "Escolha por onde a venda foi feita." } };
  }
  return { venda: fechamento && { ...fechamento, canal }, erros };
}

export const dadosDe = (venda: Venda): VendaEditada => ({
  itens: venda.itens.map(({ codigo, ml, qtd }) => ({ codigo, ml, qtd })),
  valor: venda.valor,
  data: venda.data,
  tipo: venda.tipo,
  observacao: venda.observacao,
  canal: venda.canal,
});

function assinatura({ itens, ...dados }: VendaEditada): string {
  const linhas = itens.map(({ codigo, ml, qtd }) => `${codigo} ${ml} ${qtd}`).sort();
  return JSON.stringify([linhas, Object.entries(dados).sort()]);
}

/**
 * A chave repetida devolve a venda que já foi gravada. Se o dono mudou algo depois de uma resposta
 * perdida, falta gravar a mudança.
 */
export async function lancar(dados: VendaEditada, chave: string): Promise<Venda> {
  const gravada = await api.criarVenda({ ...dados, chave } as NovaVenda);
  const igual = assinatura(dadosDe(gravada)) === assinatura(dados);
  return igual ? gravada : api.editarVenda(gravada.id, dados);
}

export type FiltroDeVendas = Periodo & { canal: Canal | null };

export function cabeNoFiltro({ data, canal }: Venda, filtro: FiltroDeVendas): boolean {
  const noPeriodo = data >= filtro.de && data <= filtro.ate;
  return noPeriodo && (!filtro.canal || filtro.canal === canal);
}

const VENDAS: Colecao<Venda, FiltroDeVendas> = {
  pagina: (filtro, antes) => api.vendas({ ...filtro, antes }),
  compara: (a, b) => b.data.localeCompare(a.data) || b.id - a.id,
};

type VendasNaTela = Paginas<Venda, FiltroDeVendas>;

const sem = (atual: VendasNaTela, id: number): VendasNaTela => ({
  ...atual,
  itens: atual.itens.filter((venda) => venda.id !== id),
});

/** Fora do filtro ela sai. Depois da última carregada, vem na próxima página. */
function encaixar(atual: VendasNaTela, venda: Venda): VendasNaTela {
  const outras = sem(atual, venda.id);
  if (!cabeNoFiltro(venda, atual.filtro)) return outras;
  const itens = juntar(outras.itens, [venda], VENDAS.compara);
  return atual.proximo !== null && itens.at(-1) === venda ? outras : { ...atual, itens };
}

export function useVendas(filtro: FiltroDeVendas) {
  const { alterar, ...lista } = useLista(VENDAS, filtro);
  return {
    ...lista,
    colocar: (venda: Venda) => alterar((atual) => encaixar(atual, venda)),
    tirar: (id: number) => alterar((atual) => sem(atual, id)),
  };
}
