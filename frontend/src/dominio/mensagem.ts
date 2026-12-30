import { reais } from "./dinheiro";
import { tabelaDe, TAMANHOS, tipoDe, total, unidades } from "./sacola";
import { plural } from "./texto";
import type { Catalogo, Item, Ml, Precos } from "./tipos";

// O WhatsApp mostra em negrito o que está entre asteriscos.

const SAUDACAO = "Olá, HF Parfum!";

export const MENSAGEM_TABELA = `${SAUDACAO} Quero revender os perfumes. Pode me enviar a tabela completa do atacado?`;
export const MENSAGEM_DE_DUVIDA = `${SAUDACAO} Estou vendo os perfumes no site e tenho uma dúvida:`;
export const MENSAGEM_DE_REVENDA = `${SAUDACAO} Vi o atacado no site e quero ser um revendedor. Como eu começo?`;

function linha({ codigo, qtd }: Item, { perfumes }: Catalogo): string {
  const ref = perfumes.find((p) => p.codigo === codigo)?.ref;
  return `${qtd}x ${codigo}${ref ? `, ref. ${ref}` : ""}`;
}

/** O preço é o mesmo para todos os perfumes de um tamanho: aparece uma vez, no título do grupo. */
function grupo(ml: Ml, itens: Item[], tabela: Precos, catalogo: Catalogo): string[] {
  const doTamanho = itens.filter((item) => item.ml === ml);
  if (doTamanho.length === 0) return [];
  const titulo = `*${ml} mL* (${reais(tabela[ml])} cada)`;
  return [[titulo, ...doTamanho.map((item) => linha(item, catalogo))].join("\n")];
}

export function mensagemDoPedido(itens: Item[], catalogo: Catalogo, codigo: string): string {
  const atacado = tipoDe(itens, catalogo.minimo_atacado) === "atacado";
  const tabela = tabelaDe(itens, catalogo);
  const soma = unidades(itens);
  return [
    `${SAUDACAO} Quero fazer este pedido${atacado ? " no atacado" : ""}:`,
    ...TAMANHOS.flatMap((ml) => grupo(ml, itens, tabela, catalogo)),
    `*Total: ${reais(total(itens, tabela))}* (${soma} ${plural(soma, "unidade", "unidades")})`,
    "Como combinamos o pagamento e a entrega?",
    // por último e sem mais nada: é por ele que o dono acha o pedido no painel
    `Pedido ${codigo}`,
  ].join("\n\n");
}

export function linkWhatsapp(numero: string, texto: string): string {
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
}
