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
export const cobertura = (p: number) => suave(0.42, 0.98, p);
export const clareira = (p: number) => suave(1.12, 1.82, p);
export const cenaNaTela = (p: number) => p < 1.9;

const INTERVALO_DE_PAUSA = 250;

/** Devolve uma função que recebe a duração de cada quadro e acusa média lenta. */
export function criarMedidor(limite = 24, quadros = 60) {
  let soma = 0;
  let contados = 0;
  return (ms: number): boolean => {
    if (ms > INTERVALO_DE_PAUSA) return false;
    soma += ms;
    contados += 1;
    if (contados < quadros) return false;
    const lento = soma / contados > limite;
    soma = contados = 0;
    return lento;
  };
}
