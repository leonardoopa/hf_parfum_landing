import { perfumes } from "./catalogo";
import { PRECOS } from "./exemplos";
import { erro, responder, type Banco } from "./rotasFalsas";

type Combinado = { rota: string; status: number | "sem rede"; campo: string | null };

export type ApiFalsa = ReturnType<typeof criarApiFalsa>;

/** Contrato do painel em memória. `rota` é método e fim do caminho: "POST /pedidos/1/vendido". */
export function criarApiFalsa(inicial: Partial<Banco> = {}, relogio = () => new Date()) {
  const banco: Banco = {
    dentro: true,
    erros: 0,
    pedidos: [],
    vendas: [],
    precos: PRECOS,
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
    const corpo: unknown = typeof opcoes.body === "string" ? JSON.parse(opcoes.body) : null;
    chamadas.push({ rota, consulta: url.search, corpo });
    await esperas.get(rota);
    const combinada = falhas.findIndex((f) => f.rota === rota);
    const falha = combinada < 0 ? undefined : falhas.splice(combinada, 1)[0];
    if (falha?.status === "sem rede") throw new TypeError("Failed to fetch");
    const resposta = falha
      ? erro(Number(falha.status), "Não foi possível concluir. Tente de novo.", falha.campo)
      : responder(banco, metodo, url, corpo, relogio());
    const texto = resposta.corpo === undefined ? null : JSON.stringify(resposta.corpo);
    return new Response(texto, { status: resposta.status });
  }

  return {
    banco,
    chamadas,
    fetch: buscar as typeof fetch,
    /** A próxima chamada da rota falha, uma vez. */
    falhar(rota: string, status: Combinado["status"] = 500, campo: string | null = null) {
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
