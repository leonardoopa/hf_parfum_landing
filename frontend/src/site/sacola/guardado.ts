import type { PedidoAberto } from "../../dominio/pedido";
import { LIMITE_POR_ITEM } from "../../dominio/sacola";
import type { Item } from "../../dominio/tipos";

export const CHAVE = "hf:sacola";
const VERSAO = 1;

export type Guardado = {
  itens: Item[];
  enviado: PedidoAberto | null;
  rascunho: PedidoAberto | null;
};

const VAZIO: Guardado = { itens: [], enviado: null, rascunho: null };

function ehItem(valor: unknown): valor is Item {
  const { codigo, ml, qtd } = (valor ?? {}) as Partial<Item>;
  const qtdValida = Number.isInteger(qtd) && qtd! >= 1 && qtd! <= LIMITE_POR_ITEM;
  return typeof codigo === "string" && (ml === 100 || ml === 30) && qtdValida;
}

function pedidoOuNada(valor: unknown): PedidoAberto | null {
  const { id, codigo, assinatura, enviadoEm } = (valor ?? {}) as Partial<PedidoAberto>;
  const textos = [id, codigo, assinatura].every((campo) => typeof campo === "string");
  const data = enviadoEm === null || typeof enviadoEm === "number";
  return textos && data ? (valor as PedidoAberto) : null;
}

/** Armazenamento bloqueado, corrompido ou de outra versão vale como sacola vazia. */
export function ler(armazem: Storage | undefined): Guardado {
  try {
    const dados = JSON.parse(armazem?.getItem(CHAVE) ?? "null");
    if (dados?.versao !== VERSAO || !Array.isArray(dados.itens)) return VAZIO;
    return {
      itens: dados.itens.filter(ehItem),
      enviado: pedidoOuNada(dados.enviado),
      rascunho: pedidoOuNada(dados.rascunho),
    };
  } catch {
    return VAZIO;
  }
}

export function gravar(armazem: Storage | undefined, guardado: Guardado): void {
  try {
    armazem?.setItem(CHAVE, JSON.stringify({ versao: VERSAO, ...guardado }));
  } catch {
    // sem armazenamento, a sacola vale só enquanto a página estiver aberta
  }
}
