import { unidades } from "../dominio/sacola";
import type { Precos, Tipo } from "../dominio/tipos";
import type { Canal, Fechamento, Pedido, PerfumePainel, Resumo, Venda } from "../painel/api";
import { diaDe } from "../painel/periodo";
import { comRef } from "./exemplos";

export const SENHA = "senha-de-teste";
const LIMITE_DE_ERROS = 10;
const POR_PAGINA = 30;

type VendaGuardada = Venda & { excluida?: boolean };

export type Banco = {
  dentro: boolean;
  erros: number;
  pedidos: Pedido[];
  vendas: VendaGuardada[];
  precos: Precos;
  perfumes: PerfumePainel[];
};

type Chamada = { id: string; consulta: URLSearchParams; corpo: unknown };
export type Resposta = { status: number; corpo?: unknown };
type Rota = (banco: Banco, chamada: Chamada, agora: Date) => Resposta;

const ok = (corpo: unknown, status = 200): Resposta => ({ status, corpo });
const vazio: Resposta = { status: 204 };
export const erro = (status: number, frase: string, campo: string | null = null): Resposta => ({
  status,
  corpo: { erro: frase, campo },
});

const JA_VENDIDO = erro(409, "Este pedido já foi marcado como vendido.");
const pedidoDe = (banco: Banco, id: string) => banco.pedidos.find((p) => p.id === Number(id))!;

function trocarPedido(banco: Banco, id: string, mudanca: Partial<Pedido>): Pedido {
  const novo = { ...pedidoDe(banco, id), ...mudanca };
  banco.pedidos = banco.pedidos.map((pedido) => (pedido.id === novo.id ? novo : pedido));
  return novo;
}

const entrar: Rota = (banco, { corpo }) => {
  if (banco.erros >= LIMITE_DE_ERROS) return erro(429, "Limite de tentativas.");
  if ((corpo as { senha: string }).senha !== SENHA) {
    banco.erros += 1;
    return erro(401, "Não autorizado.");
  }
  banco.dentro = true;
  return vazio;
};

const sair: Rota = (banco) => {
  banco.dentro = false;
  return vazio;
};

const listarPedidos: Rota = (banco, { consulta }) => {
  const estado = consulta.get("estado");
  const busca = consulta.get("busca") ?? "";
  const antes = Number(consulta.get("antes") ?? Infinity);
  const achados = banco.pedidos
    .filter((p) => (!estado || p.estado === estado) && p.codigo.includes(busca) && p.id < antes)
    .sort((a, b) => b.id - a.id);
  const itens = achados.slice(0, POR_PAGINA);
  return ok({ itens, proximo: achados.length > POR_PAGINA ? itens.at(-1)!.id : null });
};

const vendido: Rota = (banco, { id, corpo }, agora) => {
  if (pedidoDe(banco, id).estado === "vendido") return JA_VENDIDO;
  const fechamento = corpo as Fechamento;
  if (fechamento.data > diaDe(agora)) return erro(422, "A data não pode ser futura.", "data");
  const venda: Venda = {
    ...fechamento,
    id: Math.max(0, ...banco.vendas.map((v) => v.id)) + 1,
    pedido_codigo: pedidoDe(banco, id).codigo,
    canal: "site",
    itens: comRef(fechamento.itens),
  };
  banco.vendas.push(venda);
  trocarPedido(banco, id, { estado: "vendido", venda_id: venda.id });
  return ok(venda, 201);
};

const naoFechou: Rota = (banco, { id }) => {
  if (pedidoDe(banco, id).estado === "vendido") return JA_VENDIDO;
  return ok(trocarPedido(banco, id, { estado: "nao_fechou" }));
};

const reabrir: Rota = (banco, { id }) => {
  const { venda_id } = pedidoDe(banco, id);
  banco.vendas = banco.vendas.map((v) => (v.id === venda_id ? { ...v, excluida: true } : v));
  return ok(trocarPedido(banco, id, { estado: "aguardando", venda_id: null }));
};

function somar(vendas: Venda[]) {
  return {
    vendas: vendas.length,
    unidades: unidades(vendas.flatMap((v) => v.itens)),
    total: vendas.reduce((soma, v) => soma + v.valor, 0),
  };
}

function maisVendidos(vendas: Venda[]): Resumo["mais_vendidos"] {
  const contagem = new Map<string, Resumo["mais_vendidos"][number]>();
  for (const { codigo, ref, qtd } of vendas.flatMap((v) => v.itens)) {
    contagem.set(codigo, { codigo, ref, unidades: (contagem.get(codigo)?.unidades ?? 0) + qtd });
  }
  return [...contagem.values()].sort((a, b) => b.unidades - a.unidades).slice(0, 10);
}

const resumo: Rota = (banco, { consulta }) => {
  const [de, ate] = [consulta.get("de")!, consulta.get("ate")!];
  if (de > ate) return erro(422, "A data final vem antes da inicial.", "ate");
  const vendas = banco.vendas.filter((v) => !v.excluida && v.data >= de && v.data <= ate);
  const canais = [...new Set(vendas.map((v) => v.canal))] satisfies Canal[];
  const tipos = [...new Set(vendas.map((v) => v.tipo))] satisfies Tipo[];
  return ok({
    ...somar(vendas),
    aguardando: banco.pedidos.filter((p) => p.estado === "aguardando").length,
    mais_vendidos: maisVendidos(vendas),
    por_canal: canais.map((canal) => {
      const soma = somar(vendas.filter((v) => v.canal === canal));
      return { canal, vendas: soma.vendas, total: soma.total };
    }),
    por_tipo: tipos.map((tipo) => ({ tipo, ...somar(vendas.filter((v) => v.tipo === tipo)) })),
  } satisfies Resumo);
};

const listarPerfumes: Rota = (banco) => ok({ precos: banco.precos, perfumes: banco.perfumes });

const ROTAS: [string, RegExp, Rota][] = [
  ["POST", /^\/entrar$/, entrar],
  ["POST", /^\/sair$/, sair],
  ["GET", /^\/eu$/, () => ok({ ok: true })],
  ["GET", /^\/resumo$/, resumo],
  ["GET", /^\/pedidos$/, listarPedidos],
  ["POST", /^\/pedidos\/(\d+)\/vendido$/, vendido],
  ["POST", /^\/pedidos\/(\d+)\/nao-fechou$/, naoFechou],
  ["POST", /^\/pedidos\/(\d+)\/reabrir$/, reabrir],
  ["GET", /^\/perfumes$/, listarPerfumes],
];

export function responder(
  banco: Banco,
  metodo: string,
  url: URL,
  corpo: unknown,
  agora: Date,
): Resposta {
  const caminho = url.pathname.replace("/api/painel", "");
  if (!banco.dentro && caminho !== "/entrar") return erro(401, "Entre para continuar.");
  for (const [m, padrao, rota] of ROTAS) {
    const achou = m === metodo && padrao.exec(caminho);
    if (achou) return rota(banco, { id: achou[1] ?? "", consulta: url.searchParams, corpo }, agora);
  }
  return erro(404, "Não encontramos o que você procura.");
}
