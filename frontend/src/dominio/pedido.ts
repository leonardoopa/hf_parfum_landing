import type { Item, Precos } from "./tipos";

export type PedidoAberto = {
  id: string;
  codigo: string;
  assinatura: string;
  /** Primeiro envio; null enquanto o visitante não tocou em enviar. */
  enviadoEm: number | null;
};

const LETRAS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const VALIDADE = 24 * 60 * 60 * 1000;
const ESPERAS = [0, 2000, 6000];

export function novoCodigo(aleatorio: () => number = Math.random): string {
  return Array.from({ length: 4 }, () => LETRAS[Math.floor(aleatorio() * LETRAS.length)]).join("");
}

function assinaturaDe(itens: Item[], precos: Precos): string {
  const linhas = itens.map(({ codigo, ml, qtd }) => `${codigo}:${ml}:${qtd}`).sort();
  return `${linhas.join("|")}@${precos[100]},${precos[30]}`;
}

export function aindaVale(
  pedido: PedidoAberto,
  itens: Item[],
  precos: Precos,
  agora: number,
): boolean {
  const noPrazo = pedido.enviadoEm === null || agora - pedido.enviadoEm < VALIDADE;
  return noPrazo && pedido.assinatura === assinaturaDe(itens, precos);
}

// randomUUID só existe em contexto seguro: num celular testando por HTTP, não.
export function novoId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-");
}

export function pedidoPara(
  itens: Item[],
  precos: Precos,
  anterior: PedidoAberto | null,
  agora: number,
): PedidoAberto {
  if (anterior && aindaVale(anterior, itens, precos, agora)) return anterior;
  return {
    id: novoId(),
    codigo: novoCodigo(),
    assinatura: assinaturaDe(itens, precos),
    enviadoEm: null,
  };
}

/** Devolve se o envio terminou: só rede fora, 429 e erro do servidor pedem outra tentativa. */
async function enviar(corpo: string): Promise<boolean> {
  try {
    const resposta = await fetch("/api/pedidos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: corpo,
      keepalive: true,
    });
    return resposta.status !== 429 && resposta.status < 500;
  } catch {
    return false;
  }
}

export async function registrar(
  { id, codigo, itens }: { id: string; codigo: string; itens: Item[] },
  total: number | null,
): Promise<void> {
  const corpo = JSON.stringify({ id, codigo, total, itens });
  for (const espera of ESPERAS) {
    // sem espera na primeira: o envio tem de sair antes de o navegador abrir o WhatsApp
    if (espera) await new Promise((pronto) => setTimeout(pronto, espera));
    if (await enviar(corpo)) return;
  }
}
