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
