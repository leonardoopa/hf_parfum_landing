import { erro, type Banco } from "./bancoFalso";
import { perfumes } from "./catalogo";
import { PRECOS, PRECOS_DO_ATACADO } from "./exemplos";
import { responder, SENHA } from "./rotasFalsas";

/** "resposta perdida": o servidor grava, e a internet cai antes de ele responder. */
type Falha = number | "sem rede" | "resposta perdida";
type Combinado = { rota: string; status: Falha; campo: string | null };

function corpoDe({ body }: RequestInit): unknown {
  if (body instanceof FormData) return Object.fromEntries(body);
  return typeof body === "string" ? JSON.parse(body) : null;
}

export type ApiFalsa = ReturnType<typeof criarApiFalsa>;

/** Contrato do painel em memória. `rota` é método e fim do caminho: "POST /pedidos/1/vendido". */
export function criarApiFalsa(inicial: Partial<Banco> = {}, relogio = () => new Date()) {
  const banco: Banco = {
    dentro: true,
    senha: SENHA,
    erros: 0,
    pedidos: [],
    vendas: [],
    precos: PRECOS,
    precos_atacado: PRECOS_DO_ATACADO,
    perfumes: perfumes.map((p) => ({ ...p, oculto: false, usado: false })),
    ...inicial,
  };
  const chamadas: { rota: string; consulta: string; corpo: unknown }[] = [];
  const falhas: Combinado[] = [];
  const esperas = new Map<string, Promise<void>>();

  async function buscar(entrada: RequestInfo | URL, opcoes: RequestInit = {}): Promise<Response> {
    const url = new URL(String(entrada), "http://painel.teste");
    const metodo = opcoes.method ?? "GET";
    const rota = `${metodo} ${url.pathname.replace("/api/painel", "")}`;
    const corpo = corpoDe(opcoes);
    chamadas.push({ rota, consulta: url.search, corpo });
    await esperas.get(rota);
    const combinada = falhas.findIndex((f) => f.rota === rota);
    const falha = combinada < 0 ? undefined : falhas.splice(combinada, 1)[0];
    if (falha?.status === "sem rede") throw new TypeError("Failed to fetch");
    const resposta =
      typeof falha?.status === "number"
        ? erro(falha.status, "Não foi possível concluir. Tente de novo.", falha.campo)
        : responder(banco, metodo, url, corpo, relogio());
    if (falha?.status === "resposta perdida") throw new TypeError("Failed to fetch");
    const texto = resposta.corpo === undefined ? null : JSON.stringify(resposta.corpo);
    return new Response(texto, { status: resposta.status });
  }

  return {
    banco,
    chamadas,
    fetch: buscar as typeof fetch,
    /** A próxima chamada da rota falha, uma vez. */
    falhar(rota: string, status: Falha = 500, campo: string | null = null) {
      falhas.push({ rota, status, campo });
    },
    /** Deixa a rota sem resposta até chamar a função devolvida. */
    segurar(rota: string): () => void {
      let soltar = () => {};
      esperas.set(rota, new Promise((pronto) => (soltar = pronto)));
      return soltar;
    },
    enviados: (rota: string) => chamadas.filter((c) => c.rota === rota).map((c) => c.corpo),
  };
}
