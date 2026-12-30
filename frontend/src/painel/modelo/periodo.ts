/** Dias civis em São Paulo, AAAA-MM-DD, os dois incluídos. */
export type Periodo = { de: string; ate: string };
export type Atalho = "hoje" | "7dias" | "mes";

/** Antes disso o servidor recusa: é engano de digitação. */
export const PRIMEIRO_DIA = "2020-01-01";

const MESES =
  "janeiro,fevereiro,março,abril,maio,junho,julho,agosto,setembro,outubro,novembro,dezembro".split(
    ",",
  );

const relogio = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Sao_Paulo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function emSaoPaulo(instante: Date) {
  const partes = relogio.formatToParts(instante).map(({ type, value }) => [type, value]);
  const { year, month, day, hour, minute } = Object.fromEntries(partes) as Record<string, string>;
  return { dia: `${year}-${month}-${day}`, hora: `${hour}:${minute}` };
}

export const diaDe = (instante: Date): string => emSaoPaulo(instante).dia;

function somarDias(dia: string, dias: number): string {
  const data = new Date(`${dia}T00:00:00Z`);
  data.setUTCDate(data.getUTCDate() + dias);
  return data.toISOString().slice(0, 10);
}

export function periodoDe(atalho: Atalho, agora: Date): Periodo {
  const ate = diaDe(agora);
  const inicios = { hoje: ate, "7dias": somarDias(ate, -6), mes: `${ate.slice(0, 8)}01` };
  return { de: inicios[atalho], ate };
}

export function problemaDoPeriodo({ de, ate }: Periodo, hoje: string): string | null {
  if (!de || !ate) return "Escolha as duas datas.";
  if (de > ate) return "A primeira data precisa vir antes da última.";
  if (de < PRIMEIRO_DIA || ate > hoje) return "Escolha datas de 2020 até hoje.";
  return null;
}

function separar(dia: string) {
  const [ano = "", mes = "", numero = ""] = dia.split("-");
  return { ano, mes: MESES[Number(mes) - 1], numero: Number(numero) };
}

export function porExtenso({ de, ate }: Periodo): string {
  const inicio = separar(de);
  const fim = separar(ate);
  const final = `${fim.numero} de ${fim.mes} de ${fim.ano}`;
  if (de === ate) return final;
  if (inicio.ano !== fim.ano) {
    return `${inicio.numero} de ${inicio.mes} de ${inicio.ano} a ${final}`;
  }
  if (inicio.mes !== fim.mes) return `${inicio.numero} de ${inicio.mes} a ${final}`;
  return `${inicio.numero} a ${final}`;
}

/** "Hoje", "Ontem", "27/12" ou, em outro ano, "27/12/2025". */
export function diaCurto(dia: string, hoje: string): string {
  if (dia === hoje) return "Hoje";
  if (dia === somarDias(hoje, -1)) return "Ontem";
  const [ano, mes, numero] = dia.split("-");
  return `${numero}/${mes}${ano === hoje.slice(0, 4) ? "" : `/${ano}`}`;
}

/** Dia e hora de São Paulo. */
export function quando(instante: string, agora: Date): string {
  const { dia, hora } = emSaoPaulo(new Date(instante));
  return `${diaCurto(dia, diaDe(agora))}, ${hora}`;
}
