import { reais } from "./dinheiro";
import { TAMANHOS } from "./sacola";
import type { Precos } from "./tipos";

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

/** O número não se separa da unidade nem do "R$" no fim da linha. */
const inteiro = (medida: string) => medida.replaceAll(" ", "\u00a0");

/** "100 mL por R$ 129,90 e 30 mL por R$ 49,90". */
export function precosEscritos(tabela: Precos): string {
  return TAMANHOS.map((ml) => `${inteiro(`${ml} mL`)} por ${inteiro(reais(tabela[ml]))}`).join(
    " e ",
  );
}
