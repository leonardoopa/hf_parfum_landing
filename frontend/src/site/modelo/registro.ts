import type { Item } from "../../modelo/tipos";

/** Antes de cada tentativa, em ms. */
const ESPERAS = [0, 2000, 6000];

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

/** Avisa a loja do pedido enviado. O cliente não espera nem vê se falhar. */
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
