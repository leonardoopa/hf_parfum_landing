import type { Genero, Item, Perfume, Precos, Tabela, Tipo } from "../dominio/tipos";
import type { Periodo } from "./periodo";

export type Canal = "site" | "whatsapp" | "instagram" | "feira";
export type EstadoDoPedido = "aguardando" | "vendido" | "nao_fechou";
export type ItemComRef = Item & { ref: string };

export type Pedido = {
  id: number;
  codigo: string;
  tipo: Tipo;
  estado: EstadoDoPedido;
  total: number | null;
  total_visto: number | null;
  divergente: boolean;
  criado_em: string;
  venda_id: number | null;
  itens: (ItemComRef & { preco: number })[];
};

export type Fechamento = {
  itens: Item[];
  valor: number;
  data: string;
  tipo: Tipo;
  observacao: string;
};
export type NovaVenda = Fechamento & { canal: Exclude<Canal, "site">; chave: string };
export type VendaEditada = Fechamento & { canal: Canal };

export type Venda = {
  id: number;
  pedido_codigo: string | null;
  canal: Canal;
  tipo: Tipo;
  valor: number;
  data: string;
  observacao: string;
  itens: ItemComRef[];
};

export type Resumo = {
  total: number;
  vendas: number;
  unidades: number;
  aguardando: number;
  mais_vendidos: { codigo: string; ref: string; unidades: number }[];
  por_canal: { canal: Canal; vendas: number; total: number }[];
  por_tipo: { tipo: Tipo; vendas: number; unidades: number; total: number }[];
};

export type PerfumePainel = Perfume & { oculto: boolean; usado: boolean };
export type CatalogoDoPainel = {
  precos: Precos;
  precos_atacado: Tabela;
  perfumes: PerfumePainel[];
};
export type NovoPerfume = { codigo: string; ref: string; notas: string; genero: Genero };
export type PerfumeEditado = Pick<
  PerfumePainel,
  "ref" | "notas" | "genero" | "esgotado" | "oculto"
>;

/** Opaco: volta para o servidor como veio. */
export type Cursor = number | string;
/** `proximo` é o valor de `antes` da página seguinte. */
export type Lista<T> = { itens: T[]; proximo: Cursor | null };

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
const ESPERA_MAXIMA_DA_FOTO = 120_000;

const ouvintes = new Set<() => void>();

/** Avisa quando uma rota do painel responde que não há mais sessão. */
export function quandoSessaoVencer(ouvir: () => void): () => void {
  ouvintes.add(ouvir);
  return () => void ouvintes.delete(ouvir);
}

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

async function chamar(caminho: string, opcoes: RequestInit, espera = ESPERA_MAXIMA) {
  const resposta = await fetch(`/api/painel${caminho}`, {
    ...opcoes,
    signal: AbortSignal.timeout(espera),
  }).catch(semResposta);
  if (resposta.ok) return resposta;
  if (resposta.status !== 401 || caminho === "/entrar") throw await erroDe(resposta);
  ouvintes.forEach((ouvir) => ouvir());
  throw new ErroDaApi(401, SESSAO_VENCIDA);
}

async function ler<T>(resposta: Promise<Response>): Promise<T> {
  // uma rede de Wi-Fi com página de entrada responde 200 com HTML
  return (await (await resposta).json().catch(semResposta)) as T;
}

const ignorar = async (resposta: Promise<Response>) => void (await resposta);

const buscar = <T>(caminho: string) => ler<T>(chamar(caminho, { method: "GET" }));

function enviar(metodo: "POST" | "PUT" | "DELETE", caminho: string, corpo?: unknown) {
  if (corpo === undefined) return chamar(caminho, { method: metodo });
  return chamar(caminho, {
    method: metodo,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(corpo),
  });
}

function enviarFoto(codigo: string, arquivo: File) {
  const corpo = new FormData();
  corpo.set("arquivo", arquivo);
  const caminho = `/perfumes/${codigo}/foto`;
  return chamar(caminho, { method: "PUT", body: corpo }, ESPERA_MAXIMA_DA_FOTO);
}

type Filtro = Record<string, string | number | null | undefined>;

function consulta(filtro: Filtro): string {
  const preenchidos = Object.entries(filtro).filter(([, valor]) => valor != null && valor !== "");
  return `?${new URLSearchParams(preenchidos.map(([nome, valor]) => [nome, String(valor)]))}`;
}

type FiltroDePedidos = { estado?: EstadoDoPedido | null; busca?: string; antes?: Cursor | null };
type FiltroDeVendas = Periodo & { canal?: Canal | null; antes?: Cursor | null };

export const api = {
  entrar: (senha: string) => ignorar(enviar("POST", "/entrar", { senha })),
  sair: () => ignorar(enviar("POST", "/sair")),
  eu: () => buscar<{ ok: true }>("/eu"),
  trocarSenha: (atual: string, nova: string) => ignorar(enviar("POST", "/senha", { atual, nova })),

  resumo: (periodo: Periodo) => buscar<Resumo>(`/resumo${consulta(periodo)}`),

  pedidos: (filtro: FiltroDePedidos) => buscar<Lista<Pedido>>(`/pedidos${consulta(filtro)}`),
  marcarVendido: (id: number, fechamento: Fechamento) =>
    ler<Venda>(enviar("POST", `/pedidos/${id}/vendido`, fechamento)),
  marcarNaoFechou: (id: number) => ler<Pedido>(enviar("POST", `/pedidos/${id}/nao-fechou`)),
  reabrir: (id: number) => ler<Pedido>(enviar("POST", `/pedidos/${id}/reabrir`)),

  vendas: (filtro: FiltroDeVendas) => buscar<Lista<Venda>>(`/vendas${consulta(filtro)}`),
  criarVenda: (venda: NovaVenda) => ler<Venda>(enviar("POST", "/vendas", venda)),
  editarVenda: (id: number, venda: VendaEditada) =>
    ler<Venda>(enviar("PUT", `/vendas/${id}`, venda)),
  excluirVenda: (id: number) => ignorar(enviar("DELETE", `/vendas/${id}`)),
  restaurarVenda: (id: number) => ler<Venda>(enviar("POST", `/vendas/${id}/restaurar`)),

  perfumes: () => buscar<CatalogoDoPainel>("/perfumes"),
  criarPerfume: (perfume: NovoPerfume) => ler<PerfumePainel>(enviar("POST", "/perfumes", perfume)),
  editarPerfume: (codigo: string, perfume: PerfumeEditado) =>
    ler<PerfumePainel>(enviar("PUT", `/perfumes/${codigo}`, perfume)),
  excluirPerfume: (codigo: string) => ignorar(enviar("DELETE", `/perfumes/${codigo}`)),
  trocarFoto: (codigo: string, arquivo: File) => ler<PerfumePainel>(enviarFoto(codigo, arquivo)),
  tirarFoto: (codigo: string) => ler<PerfumePainel>(enviar("DELETE", `/perfumes/${codigo}/foto`)),
  mudarPrecos: (precos: Precos) => ler<Precos>(enviar("PUT", "/precos", precos)),
};
