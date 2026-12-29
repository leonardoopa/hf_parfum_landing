import { tipoDe, total } from "../dominio/sacola";
import type { Item, Precos, Tipo } from "../dominio/tipos";
import type { Fechamento } from "./api";
import { PRIMEIRO_DIA } from "./periodo";
import { escreverValor, lerValor } from "./valor";

const MINIMO_ATACADO = 10;

/** Enquanto a lista de perfumes não chega, não há o que sugerir. */
export const SEM_PRECOS: Precos = { 100: 0, 30: 0 };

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

/** Só o varejo tem preço conhecido. No atacado, o valor é o combinado na conversa. */
export function valorSugerido(conferencia: Conferencia, precos: Precos): number | null {
  if (tipoAtual(conferencia) === "atacado") return null;
  return total(conferencia.itens, precos) || null;
}

export function valorEscrito(conferencia: Conferencia, precos: Precos): string {
  if (conferencia.valor !== null) return conferencia.valor;
  const sugerido = valorSugerido(conferencia, precos);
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
  precos: Precos,
  hoje: string,
): { fechamento: Fechamento | null; erros: Erros } {
  const valor = lerValor(valorEscrito(conferencia, precos));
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
