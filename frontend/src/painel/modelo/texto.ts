import { reais } from "../../modelo/dinheiro";
import type { Tipo } from "../../modelo/tipos";
import type { Canal, EstadoDoPedido, Pedido } from "./tipos";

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

/** O que veio do endereço da página, se for um dos nomes conhecidos. */
export const umDe = <T extends string>(nomes: Record<T, string>, texto: string | null): T | null =>
  (Object.keys(nomes) as T[]).find((nome) => nome === texto) ?? null;

/** "1 venda", "1.200 vendas". */
export function contar(quantos: number, um: string, varios = `${um}s`): string {
  return `${quantos.toLocaleString("pt-BR")} ${quantos === 1 ? um : varios}`;
}

export const contarUnidades = (quantas: number) => contar(quantas, "unidade");

/** O valor no meio de uma frase, sem quebrar a linha entre "R$" e o número. */
export const reaisNaFrase = (centavos: number) => reais(centavos).replace(" ", "\u00a0");

/** O preço pode mudar entre o cliente abrir a página e enviar o pedido. */
export function avisoDeTotal({ divergente, total, total_visto }: Pedido): string | null {
  if (!divergente) return null;
  const visto =
    total_visto === null
      ? "O cliente não viu o total no site."
      : `O cliente viu ${reaisNaFrase(total_visto)} no site.`;
  const calculado =
    total === null
      ? "Com 10 ou mais unidades, o pedido é de atacado."
      : `Pelos preços da loja, são ${reaisNaFrase(total)}.`;
  return `${visto} ${calculado}`;
}
