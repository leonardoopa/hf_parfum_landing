import { expect, test } from "vitest";
import { catalogo } from "../testes/catalogo";
import { linkWhatsapp, MENSAGEM_TABELA, mensagemDoPedido } from "./mensagem";
import type { Item } from "./tipos";

const de100 = (codigo: string, qtd: number): Item => ({ codigo, ml: 100, qtd });
const de30 = (codigo: string, qtd: number): Item => ({ codigo, ml: 30, qtd });
const mensagem = (...itens: Item[]) => mensagemDoPedido(itens, catalogo, "K7P2");

test("varejo: agrupa por tamanho, com preço, total e o próximo passo", () => {
  expect(mensagem(de30("HF22", 1), de100("HF05", 2), de100("HF01", 1))).toBe(
    `Olá, HF Parfum! Quero fazer este pedido:

*100 mL* (R$ 130 cada)
2x HF05, ref. Sauvage Dior
1x HF01, ref. One Million

*30 mL* (R$ 50 cada)
1x HF22, ref. Scandal

*Total: R$ 440* (4 unidades)

Como combinamos o pagamento e a entrega?

Pedido K7P2`,
  );
});

test("um perfume só não deixa título de tamanho vazio", () => {
  expect(mensagem(de30("HF22", 1))).toContain("pedido:\n\n*30 mL* (R$ 50 cada)\n1x HF22");
  expect(mensagem(de30("HF22", 1))).toContain("(1 unidade)");
  expect(mensagem(de30("HF22", 1))).not.toContain("100 mL");
});

test("atacado só de 100 mL vai com o preço de atacado e o total", () => {
  expect(mensagem(de100("HF05", 10))).toBe(
    `Olá, HF Parfum! Quero fazer este pedido no atacado:

*100 mL* (R$ 59,90 cada)
10x HF05, ref. Sauvage Dior

*Total: R$ 599* (10 unidades)

Como combinamos o pagamento e a entrega?

Pedido K7P2`,
  );
});

test("atacado com 30 mL soma o que tem preço e pergunta o resto", () => {
  expect(mensagem(de100("HF05", 9), de30("HF22", 1))).toBe(
    `Olá, HF Parfum! Quero fazer este pedido no atacado:

*100 mL* (R$ 59,90 cada)
9x HF05, ref. Sauvage Dior

*30 mL* (valor a combinar)
1x HF22, ref. Scandal

*Total: R$ 539,10 + 30 mL* (10 unidades)

Qual é o valor do 30 mL? Quero combinar também o pagamento e a entrega.

Pedido K7P2`,
  );
});

test("atacado só de 30 mL não inventa total", () => {
  expect(mensagem(de30("HF22", 12))).toContain("*Total: 12 unidades*\n\nQual é o valor do 30 mL?");
  expect(mensagem(de30("HF22", 12))).not.toContain("R$");
});

test("pedido da tabela não traz preço", () => {
  expect(MENSAGEM_TABELA).toContain("tabela");
  expect(MENSAGEM_TABELA).not.toContain("R$");
});

test("link", () => {
  expect(linkWhatsapp("5581999030349", "a b&c")).toBe("https://wa.me/5581999030349?text=a%20b%26c");
});
