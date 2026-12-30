import { describe, expect, test, vi } from "vitest";
import { novoCodigo, pedidoPara } from "./pedido";
import type { Item, Precos } from "./tipos";

const itens: Item[] = [
  { codigo: "HF05", ml: 100, qtd: 2 },
  { codigo: "HF22", ml: 30, qtd: 1 },
];
const precos: Precos = { 100: 12000, 30: 5000 };
const HORA = 60 * 60 * 1000;

test("código sem 0, O, 1, I e L", () => {
  const sorteios = Array.from({ length: 200 }, (_, i) => novoCodigo(() => i / 200));

  expect(sorteios.every((c) => /^[A-HJKMNP-Z2-9]{4}$/.test(c))).toBe(true);
  expect(novoCodigo(() => 0.999999)).toBe("9999");
});

describe("reuso do pedido", () => {
  const enviado = { ...pedidoPara(itens, precos, null, 0), enviadoEm: 1000 };

  test("antes do envio a mesma sacola mantém o código, mesmo dias depois", () => {
    const rascunho = pedidoPara(itens, precos, null, 0);

    expect(rascunho.enviadoEm).toBeNull();
    expect(pedidoPara(itens, precos, rascunho, 72 * HORA)).toBe(rascunho);
  });

  test("mesma sacola em outra ordem, até 24 h do primeiro envio, é o mesmo pedido", () => {
    expect(pedidoPara([...itens].reverse(), precos, enviado, 1000 + 24 * HORA - 1)).toBe(enviado);
  });

  test.each([
    ["sacola", [itens[0]!], precos, 2000],
    ["preço", itens, { ...precos, 100: 13000 }, 2000],
    ["tempo", itens, precos, 1000 + 24 * HORA],
  ])("%s diferente cria outro", (_, sacola, tabela, agora) => {
    const outro = pedidoPara(sacola, tabela, enviado, agora);

    expect(outro.id).not.toBe(enviado.id);
    expect(outro.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(outro.enviadoEm).toBeNull();
  });
});

test("sem randomUUID, fora de contexto seguro, o id ainda é um UUID v4", () => {
  const getRandomValues = crypto.getRandomValues.bind(crypto);
  vi.stubGlobal("crypto", { getRandomValues });

  const ids = [pedidoPara(itens, precos, null, 0).id, pedidoPara(itens, precos, null, 0).id];
  vi.unstubAllGlobals();

  const v4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
  expect(ids[0]).toMatch(v4);
  expect(ids[1]).toMatch(v4);
  expect(ids[0]).not.toBe(ids[1]);
});
