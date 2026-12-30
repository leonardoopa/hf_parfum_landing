import { tipoDe, totalFechado } from "../dominio/sacola";
import type { Item, Tabela, Tipo } from "../dominio/tipos";
import type { CatalogoDoPainel, Fechamento } from "./api";
import { PRIMEIRO_DIA } from "./periodo";
import { escreverValor, lerValor } from "./valor";

const MINIMO_ATACADO = 10;

export type Tabelas = Record<Tipo, Tabela>;

/** Enquanto a lista de perfumes não chega, não há o que sugerir. */
export const SEM_PRECOS: Tabelas = { varejo: {}, atacado: {} };

export function tabelasDe(catalogo: CatalogoDoPainel | null | undefined): Tabelas {
  return catalogo ? { varejo: catalogo.precos, atacado: catalogo.precos_atacado } : SEM_PRECOS;
}

/** O que está no formulário. `tipo` e `valor` nulos seguem a sugestão até o dono mudar. */
export type Conferencia = {
  itens: Item[];
  tipo: Tipo | null;
  valor: string | null;
  data: string;
  observacao: string;
};

export type Erros = Partial<Record<keyof Conferencia, string>>;

export function tipoAtual({ tipo, itens }: Conferencia): Tipo {
  return tipo ?? tipoDe(itens, MINIMO_ATACADO);
}

/** Nulo quando falta o preço de algum tamanho: o valor é o combinado na conversa. */
export function valorSugerido(conferencia: Conferencia, tabelas: Tabelas): number | null {
  return totalFechado(conferencia.itens, tabelas[tipoAtual(conferencia)]) || null;
}

export function valorEscrito(conferencia: Conferencia, tabelas: Tabelas): string {
  if (conferencia.valor !== null) return conferencia.valor;
  const sugerido = valorSugerido(conferencia, tabelas);
  return sugerido === null ? "" : escreverValor(sugerido);
}

function erroDaData(data: string, hoje: string): string | undefined {
  if (!data) return "Escolha a data da venda.";
  if (data < PRIMEIRO_DIA) return "Confira o ano da data.";
  return data > hoje ? "A data não pode ser depois de hoje." : undefined;
}

function errosDe(conferencia: Conferencia, valor: number | null, hoje: string): Erros {
  const erros: Erros = {};
  const data = erroDaData(conferencia.data, hoje);
  if (!conferencia.itens.length) erros.itens = "Acrescente pelo menos um perfume.";
  if (valor === null) erros.valor = "Digite o valor da venda, como 950 ou 1.250,50.";
  if (data) erros.data = data;
  return erros;
}

export function fechar(
  conferencia: Conferencia,
  tabelas: Tabelas,
  hoje: string,
): { fechamento: Fechamento | null; erros: Erros } {
  const valor = lerValor(valorEscrito(conferencia, tabelas));
  const erros = errosDe(conferencia, valor, hoje);
  if (valor === null || Object.keys(erros).length) return { fechamento: null, erros };
  const fechamento = {
    itens: conferencia.itens.map(({ codigo, ml, qtd }) => ({ codigo, ml, qtd })),
    valor,
    data: conferencia.data,
    tipo: tipoAtual(conferencia),
    observacao: conferencia.observacao.trim(),
  };
  return { fechamento, erros };
}
