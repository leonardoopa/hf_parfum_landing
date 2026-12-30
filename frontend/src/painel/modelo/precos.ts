import { TAMANHOS } from "../../modelo/sacola";
import type { Ml, Precos } from "../../modelo/tipos";
import type { ErrosDe } from "./tipos";
import { escreverValor, lerValor } from "./valor";

const MENOR_PRECO = 100;
const MAIOR_PRECO = 10_000_000;
const FORA_DOS_LIMITES = "Digite um preço de R$ 1 a R$ 100.000.";

/** Os preços como aparecem no formulário. */
export type PrecosEscritos = Record<Ml, string>;

export const escreverPrecos = (precos: Precos): PrecosEscritos => ({
  100: escreverValor(precos[100]),
  30: escreverValor(precos[30]),
});

/** Só o que difere do preço atual, para o outro tamanho continuar vindo do servidor. */
export function soDigitados(
  escritos: PrecosEscritos,
  precos: Precos,
): Partial<PrecosEscritos> | null {
  const atuais = escreverPrecos(precos);
  const mudados = TAMANHOS.filter((ml) => escritos[ml] !== atuais[ml]);
  return mudados.length ? Object.fromEntries(mudados.map((ml) => [ml, escritos[ml]])) : null;
}

function lerPreco(texto: string): number | null {
  const centavos = lerValor(texto);
  return centavos !== null && centavos >= MENOR_PRECO && centavos <= MAIOR_PRECO ? centavos : null;
}

export function lerPrecos(escritos: PrecosEscritos): {
  precos: Precos | null;
  erros: ErrosDe<PrecosEscritos>;
} {
  const [grande, pequeno] = [lerPreco(escritos[100]), lerPreco(escritos[30])];
  if (grande !== null && pequeno !== null)
    return { precos: { 100: grande, 30: pequeno }, erros: {} };
  const erros = {
    ...(grande === null && { 100: FORA_DOS_LIMITES }),
    ...(pequeno === null && { 30: FORA_DOS_LIMITES }),
  };
  return { precos: null, erros };
}
