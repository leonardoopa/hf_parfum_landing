import type { Tipo } from "../dominio/tipos";
import type { Canal, EstadoDoPedido } from "./api";

export const NOME_DO_CANAL: Record<Canal, string> = {
  site: "Site",
  whatsapp: "WhatsApp",
  instagram: "Instagram",
  feira: "Feira",
};

export const NOME_DO_TIPO: Record<Tipo, string> = { varejo: "Varejo", atacado: "Atacado" };

export const NOME_DO_ESTADO: Record<EstadoDoPedido, string> = {
  aguardando: "Aguardando",
  vendido: "Vendido",
  nao_fechou: "Não fechou",
};

/** "1 venda", "1.200 vendas". */
export function contar(quantos: number, um: string, varios = `${um}s`): string {
  return `${quantos.toLocaleString("pt-BR")} ${quantos === 1 ? um : varios}`;
}

export const contarUnidades = (quantas: number) => contar(quantas, "unidade");
