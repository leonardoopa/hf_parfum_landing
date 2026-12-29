import { expect, test } from "vitest";
import { catalogo } from "../testes/catalogo";
import { linkWhatsapp, MENSAGEM_TABELA, mensagemDoPedido } from "./mensagem";

test("mensagem de varejo", () => {
  const texto = mensagemDoPedido(
    [
      { codigo: "HF05", ml: 100, qtd: 2 },
      { codigo: "HF22", ml: 30, qtd: 1 },
    ],
    catalogo,
    "K7P2",
  );

  expect(texto).toBe(
    `Oi, HF! Quero fazer este pedido:

HF05 (ref. Sauvage Dior), 100 mL: 2
HF22 (ref. Scandal), 30 mL: 1

Total: R$ 290
Pedido K7P2`,
  );
});

test("mensagem de atacado", () => {
  const texto = mensagemDoPedido(
    [
      { codigo: "HF05", ml: 100, qtd: 10 },
      { codigo: "HF22", ml: 30, qtd: 1 },
    ],
    catalogo,
    "K7P2",
  );

  expect(texto).toBe(
    `Oi, HF! Quero comprar no atacado:

HF05 (ref. Sauvage Dior), 100 mL: 10
HF22 (ref. Scandal), 30 mL: 1

Total: 11 unidades. Pode me passar o valor por unidade?
Pedido K7P2`,
  );
  expect(texto).not.toContain("R$");
});

test("pedido da tabela não traz preço", () => {
  expect(MENSAGEM_TABELA).toContain("tabela");
  expect(MENSAGEM_TABELA).not.toContain("R$");
});

test("link", () => {
  expect(linkWhatsapp("5581999030349", "a b&c")).toBe("https://wa.me/5581999030349?text=a%20b%26c");
});
