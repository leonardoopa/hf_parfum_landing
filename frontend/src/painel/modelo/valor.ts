import { reais } from "../../modelo/dinheiro";

const MAIOR_VALOR = 100_000_000;

const COM_VIRGULA = /^(\d+|\d{1,3}(?:\.\d{3})+)(?:,(\d{1,2}))?$/;
const COM_PONTO = /^(\d+)\.(\d{1,2})$/;

/** Lê o valor do jeito que se escreve no Brasil. Devolve centavos, ou null se não der para vender. */
export function lerValor(texto: string): number | null {
  const limpo = texto.replace(/R\$|\s/gi, "");
  const partes = COM_VIRGULA.exec(limpo) ?? COM_PONTO.exec(limpo);
  if (!partes) return null;
  const [, inteiros = "", decimais = ""] = partes;
  const centavos = Number(inteiros.replaceAll(".", "") + decimais.padEnd(2, "0"));
  return centavos >= 1 && centavos <= MAIOR_VALOR ? centavos : null;
}

export function escreverValor(centavos: number): string {
  return reais(centavos).replace("R$ ", "");
}
