import { expect, test } from "vitest";
import type { Pedido, Venda } from "../painel/modelo/tipos";
import { criarApiFalsa } from "./apiFalsa";
import { novoPedido } from "./exemplos";

const AGORA = new Date("2026-12-29T18:00:00Z");
const ITEM = { codigo: "HF05", ml: 100, qtd: 2 };
const VALE = { itens: [ITEM], valor: 24000, data: "2026-12-29", tipo: "varejo", observacao: "" };

function abrir() {
  const pedidos = [novoPedido(), novoPedido({ id: 2, codigo: "M3K7" })];
  const api = criarApiFalsa({ pedidos }, () => AGORA);
  return async (metodo: string, rota: string, corpo?: unknown) => {
    const body = corpo === undefined ? undefined : JSON.stringify(corpo);
    const resposta = await api.fetch(`/api/painel${rota}`, { method: metodo, body });
    return { status: resposta.status, corpo: (await resposta.json()) as unknown };
  };
}

test.each([
  ["lista vazia", { itens: [] }, "itens"],
  ["mais de 200 itens", { itens: Array(201).fill(ITEM) }, "itens"],
  ["perfume que não existe", { itens: [{ ...ITEM, codigo: "HF99" }] }, "itens"],
  ["quantidade zero", { itens: [{ ...ITEM, qtd: 0 }] }, "qtd"],
  ["mais de 999 somando os iguais", { itens: [{ ...ITEM, qtd: 999 }, ITEM] }, "qtd"],
  ["tamanho que não existe", { itens: [{ ...ITEM, ml: 50 }] }, "ml"],
  ["valor zero", { valor: 0 }, "valor"],
  ["valor quebrado", { valor: 10.5 }, "valor"],
  ["valor acima do limite", { valor: 100_000_001 }, "valor"],
  ["data em outro formato", { data: "29/12/2026" }, "data"],
  ["data futura", { data: "2026-12-30" }, "data"],
  ["data antes de 2020", { data: "2019-12-31" }, "data"],
  ["tipo desconhecido", { tipo: "brinde" }, "tipo"],
  ["observação longa", { observacao: "a".repeat(501) }, "observacao"],
])("a API falsa recusa a venda como o servidor: %s", async (_, mudanca, campo) => {
  const pedir = abrir();

  const { status, corpo } = await pedir("POST", "/pedidos/1/vendido", { ...VALE, ...mudanca });

  expect(status).toBe(422);
  expect(corpo).toMatchObject({ campo });
});

test("itens iguais são somados, e os limites valem", async () => {
  const pedir = abrir();
  const venda = { ...VALE, itens: [ITEM, ITEM], valor: 100_000_000, data: "2020-01-01" };

  const { status, corpo } = await pedir("POST", "/pedidos/1/vendido", venda);

  expect(status).toBe(201);
  expect((corpo as Venda).itens).toMatchObject([{ codigo: "HF05", ml: 100, qtd: 4 }]);
});

test("pedidos: a busca é pelo começo do código, e um cursor desconhecido é recusado", async () => {
  const pedir = abrir();
  const codigos = async (busca: string) => {
    const { corpo } = await pedir("GET", `/pedidos?busca=${busca}`);
    return (corpo as { itens: Pedido[] }).itens.map((p) => p.codigo);
  };

  expect(await codigos("K7")).toEqual(["K7P2"]);
  expect(await codigos("m3")).toEqual(["M3K7"]);
  expect(await pedir("GET", "/pedidos?antes=99")).toMatchObject({
    status: 422,
    corpo: { campo: "antes" },
  });
  expect(await pedir("GET", "/pedidos?antes=abc")).toMatchObject({ status: 422 });
  expect(await pedir("POST", "/pedidos/9/reabrir")).toMatchObject({ status: 404 });
});
