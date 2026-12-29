import { reais } from "./dinheiro";
import { tipoDe, total, unidades } from "./sacola";
import type { Catalogo, Item } from "./tipos";

export const MENSAGEM_TABELA = "Oi, HF! Pode me enviar a tabela de preços de atacado?";

function linha({ codigo, ml, qtd }: Item, { perfumes }: Catalogo): string {
  const ref = perfumes.find((p) => p.codigo === codigo)?.ref;
  return `${codigo}${ref ? ` (ref. ${ref})` : ""}, ${ml} mL: ${qtd}`;
}

export function mensagemDoPedido(itens: Item[], catalogo: Catalogo, codigo: string): string {
  const atacado = tipoDe(itens, catalogo.minimo_atacado) === "atacado";
  const abertura = atacado
    ? "Oi, HF! Quero comprar no atacado:"
    : "Oi, HF! Quero fazer este pedido:";
  const fecho = atacado
    ? `Total: ${unidades(itens)} unidades. Pode me passar o valor por unidade?`
    : `Total: ${reais(total(itens, catalogo.precos))}`;
  const linhas = itens.map((item) => linha(item, catalogo)).join("\n");
  return `${abertura}\n\n${linhas}\n\n${fecho}\nPedido ${codigo}`;
}

export function linkWhatsapp(numero: string, texto: string): string {
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
}
