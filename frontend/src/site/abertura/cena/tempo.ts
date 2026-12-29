/** Um aperto da válvula, em segundos. A névoa de um some antes do seguinte. */
export const PERIODO = 3.6;

/** Instante do ciclo mostrado nas imagens paradas: o jato aberto. */
export const INSTANTE_PARADO = 1.05;

export function suave(de: number, ate: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - de) / (ate - de)));
  return t * t * (3 - 2 * t);
}

export function estado(segundos: number) {
  const fase = segundos % PERIODO;
  return { fase, aperto: suave(0, 0.11, fase) * (1 - suave(1.2, 1.6, fase)) };
}

// Daqui para baixo, `p` é a rolagem medida em alturas de tela.
export const mergulho = (p: number) => suave(0, 0.95, p);
export const saidaDoTexto = (p: number) => suave(0.12, 0.5, p);
/** Opacidade do texto. Em pé o frasco desce sobre ele, que sai na metade do caminho. */
export const visaoDoTexto = (p: number, emPe: boolean) =>
  Math.max(0, 1 - saidaDoTexto(p) * (emPe ? 2 : 1));
export const cobertura = (p: number) => suave(0.42, 0.98, p);
export const clareira = (p: number) => suave(1.12, 1.82, p);
export const cenaNaTela = (p: number) => p < 1.9;

/** Teto por quadro, para um tranco isolado não decidir a média sozinho. */
const QUADRO_MAXIMO = 120;

// Com economia de bateria, o celular segura a tela em 30 quadros por segundo.
const ritmoDe30 = (ms: number) => Math.abs(ms - 1000 / 30) < 3;

/**
 * Devolve uma função que recebe a duração de cada quadro e acusa média lenta.
 * Avisa assim que a média dos `quadros` já não tem como ficar no limite.
 */
export function criarMedidor(limite = 24, quadros = 60) {
  let soma = 0;
  let contados = 0;
  let a30 = 0;
  return (ms: number): boolean => {
    soma += Math.min(ms, QUADRO_MAXIMO);
    contados += 1;
    if (ritmoDe30(ms)) a30 += 1;
    const estourou = soma > limite * quadros;
    if (!estourou && contados < quadros) return false;
    const lento = estourou && a30 < contados * 0.9;
    soma = contados = a30 = 0;
    return lento;
  };
}
