import { tipoDe, totalFechado } from "../dominio/sacola";
import type { Item, Precos, Tabela } from "../dominio/tipos";
import type { Pedido, Venda } from "../painel/api";
import { perfumes } from "./catalogo";

export const PRECOS: Precos = { 100: 12000, 30: 5000 };
export const PRECOS_DO_ATACADO: Tabela = { 100: 5990 };

export function comRef(itens: Item[]) {
  return itens.map((item) => ({
    ...item,
    ref: perfumes.find((p) => p.codigo === item.codigo)?.ref ?? "",
  }));
}

export function novoPedido(parcial: Partial<Pedido> & { itens?: Pedido["itens"] } = {}): Pedido {
  const itens = parcial.itens ?? itensDePedido([{ codigo: "HF05", ml: 100, qtd: 2 }]);
  const tipo = tipoDe(itens, 10);
  const calculado = totalFechado(itens, tipo === "varejo" ? PRECOS : PRECOS_DO_ATACADO);
  return {
    id: 1,
    codigo: "K7P2",
    tipo,
    estado: "aguardando",
    total: calculado,
    total_visto: calculado,
    divergente: false,
    criado_em: "2026-12-29T17:32:00Z",
    venda_id: null,
    itens,
    ...parcial,
  };
}

export function itensDePedido(itens: Item[], precos: Precos = PRECOS) {
  return comRef(itens).map((item) => ({ ...item, preco: precos[item.ml] }));
}

export function novaVenda(parcial: Partial<Venda> = {}): Venda {
  return {
    id: 1,
    pedido_codigo: null,
    canal: "whatsapp",
    tipo: "varejo",
    valor: 24000,
    data: "2026-12-29",
    observacao: "",
    itens: comRef([{ codigo: "HF05", ml: 100, qtd: 2 }]),
    ...parcial,
  };
}
