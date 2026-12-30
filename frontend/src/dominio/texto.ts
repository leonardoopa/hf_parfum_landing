import { reais } from "./dinheiro";
import { aCombinar, TAMANHOS, total } from "./sacola";
import type { Item, Ml, Tabela } from "./tipos";

export function plural(quantos: number, um: string, varios: string): string {
  return quantos === 1 ? um : varios;
}

/** Diz se o pedido de atacado já pode sair ou o que falta para isso. */
export function situacaoDoAtacado(soma: number, minimo: number): string {
  if (soma === 0) return `O mínimo é ${minimo}.`;
  if (soma >= minimo) return "Pronto para enviar.";
  const falta = minimo - soma;
  return `${plural(falta, "Falta", "Faltam")} ${falta} para enviar.`;
}

const emLista = (tamanhos: Ml[]) => tamanhos.map((ml) => `${ml} mL`).join(" e ");

/** "100 mL por R$ 130 e 30 mL por R$ 50". */
export function precosEscritos(tabela: Tabela): string {
  return TAMANHOS.flatMap((ml) => {
    const preco = tabela[ml];
    return preco === undefined ? [] : [`${ml} mL por ${reais(preco)}`];
  }).join(" e ");
}

/** Vazio quando todos os tamanhos têm preço. */
export function avisoDeValorACombinar(tamanhos: Ml[]): string {
  if (tamanhos.length === 0) return "";
  return `O valor do ${emLista(tamanhos)} a loja informa no WhatsApp.`;
}

/** "R$ 599", ou "R$ 539,10 + 30 mL" enquanto o valor de um tamanho não foi combinado. */
export function totalEscrito(itens: Item[], tabela: Tabela): string {
  const pendentes = aCombinar(itens, tabela);
  if (pendentes.length === 0) return reais(total(itens, tabela));
  const valor = total(itens, tabela);
  return valor > 0 ? `${reais(valor)} + ${emLista(pendentes)}` : "A combinar";
}
