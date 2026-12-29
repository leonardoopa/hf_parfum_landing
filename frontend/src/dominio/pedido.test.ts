import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { novoCodigo, pedidoPara, registrar } from "./pedido";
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

describe("registrar", () => {
  const pedido = { id: "abc", codigo: "K7P2", itens };
  const rede = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", rede);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    rede.mockReset();
  });

  test("envia o corpo do contrato na hora, com keepalive", async () => {
    rede.mockResolvedValue(new Response(null, { status: 201 }));

    const fim = registrar({ ...pedido, assinatura: "x", enviadoEm: 1 } as typeof pedido, 29000);

    expect(rede).toHaveBeenCalledTimes(1);
    const [rota, opcoes] = rede.mock.calls[0]!;
    expect(rota).toBe("/api/pedidos");
    expect(opcoes).toMatchObject({ method: "POST", keepalive: true });
    expect(JSON.parse(opcoes?.body as string)).toEqual({ ...pedido, total: 29000 });
    await fim;
  });

  test.each([
    ["rede fora", () => Promise.reject(new TypeError("sem rede"))],
    ["429", () => Promise.resolve(new Response(null, { status: 429 }))],
    ["500", () => Promise.resolve(new Response(null, { status: 500 }))],
  ])("não lança com %s, e tenta aos 0, 2 e 6 segundos", async (_, resposta) => {
    rede.mockImplementation(resposta);

    const fim = registrar(pedido, null);
    const tentativas = [];
    for (const passo of [0, 1999, 1, 5999, 1, 60_000]) {
      await vi.advanceTimersByTimeAsync(passo);
      tentativas.push(rede.mock.calls.length);
    }

    expect(tentativas).toEqual([1, 1, 2, 2, 3, 3]);
    await expect(fim).resolves.toBeUndefined();
  });

  test.each([200, 201, 413, 422])("%i encerra sem repetir", async (status) => {
    rede.mockResolvedValue(new Response(null, { status }));

    await registrar(pedido, null);

    expect(rede).toHaveBeenCalledTimes(1);
  });
});
