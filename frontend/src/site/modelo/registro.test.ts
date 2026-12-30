import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { Item } from "../../modelo/tipos";
import { registrar } from "./registro";

const itens: Item[] = [
  { codigo: "HF05", ml: 100, qtd: 2 },
  { codigo: "HF22", ml: 30, qtd: 1 },
];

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
