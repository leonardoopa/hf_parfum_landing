import { criarOuvintes } from "../../modelo/ouvintes";

export class ErroDaApi extends Error {
  constructor(
    /** 0 quando não houve resposta. */
    readonly status: number,
    readonly mensagem: string,
    readonly campo: string | null = null,
  ) {
    super(mensagem);
  }
}

const SEM_RESPOSTA = "Não houve resposta. Confira a internet e tente de novo.";
const SEM_EXPLICACAO = "Algo falhou no servidor. Tente de novo em instantes.";
/** Lida já depois da nova entrada, na tela que ficou esperando. */
const SESSAO_VENCIDA = "A sessão tinha terminado. Tente de novo.";
const ESPERA_MAXIMA = 30_000;

const sessaoVencida = criarOuvintes();

/** Avisa quando uma rota do painel responde que não há mais sessão. */
export const quandoSessaoVencer = sessaoVencida.assinar;

export function comoErroDaApi(erro: unknown): ErroDaApi {
  if (erro instanceof ErroDaApi) return erro;
  console.error(erro);
  return new ErroDaApi(0, "Algo falhou nesta tela. Tente de novo.");
}

/** Para `.catch`: 409 quer dizer que a tela está velha. O resto continua sendo erro. */
export const seConflito = (aoConflito: () => void) => (erro: unknown) => {
  if (!(erro instanceof ErroDaApi) || erro.status !== 409) throw erro;
  aoConflito();
};

async function erroDe(resposta: Response): Promise<ErroDaApi> {
  const corpo = (await resposta.json().catch(() => null)) as {
    erro?: string;
    campo?: string | null;
  } | null;
  return new ErroDaApi(resposta.status, corpo?.erro ?? SEM_EXPLICACAO, corpo?.campo ?? null);
}

const semResposta = () => {
  throw new ErroDaApi(0, SEM_RESPOSTA);
};

export async function chamar(caminho: string, opcoes: RequestInit, espera = ESPERA_MAXIMA) {
  const resposta = await fetch(`/api/painel${caminho}`, {
    ...opcoes,
    signal: AbortSignal.timeout(espera),
  }).catch(semResposta);
  if (resposta.ok) return resposta;
  if (resposta.status !== 401 || caminho === "/entrar") throw await erroDe(resposta);
  sessaoVencida.avisar();
  throw new ErroDaApi(401, SESSAO_VENCIDA);
}

export async function ler<T>(resposta: Promise<Response>): Promise<T> {
  // uma rede de Wi-Fi com página de entrada responde 200 com HTML
  return (await (await resposta).json().catch(semResposta)) as T;
}

export const ignorar = async (resposta: Promise<Response>) => void (await resposta);

export const buscar = <T>(caminho: string) => ler<T>(chamar(caminho, { method: "GET" }));

export function enviar(metodo: "POST" | "PUT" | "DELETE", caminho: string, corpo?: unknown) {
  if (corpo === undefined) return chamar(caminho, { method: metodo });
  return chamar(caminho, {
    method: metodo,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(corpo),
  });
}

type Filtro = Record<string, string | number | null | undefined>;

export function consulta(filtro: Filtro): string {
  const preenchidos = Object.entries(filtro).filter(([, valor]) => valor != null && valor !== "");
  return `?${new URLSearchParams(preenchidos.map(([nome, valor]) => [nome, String(valor)]))}`;
}
