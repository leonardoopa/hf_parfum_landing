import { expect, test } from "vitest";
import type { Item } from "../dominio/tipos";
import { fechar, tipoAtual, valorEscrito, valorSugerido, type Conferencia } from "./fechamento";

const tabelas = { varejo: { 100: 12000, 30: 5000 }, atacado: { 100: 5990 } };
const hoje = "2026-12-29";
const dois: Item[] = [{ codigo: "HF05", ml: 100, qtd: 2 }];
const dez: Item[] = [{ codigo: "HF05", ml: 30, qtd: 10 }];

const conferencia = (parcial: Partial<Conferencia> = {}): Conferencia => ({
  itens: dois,
  tipo: null,
  valor: null,
  data: hoje,
  observacao: "",
  ...parcial,
});

test("sugere o total do tipo da venda, ou nada quando falta preço", () => {
  expect(valorEscrito(conferencia(), tabelas)).toBe("240");
  expect(tipoAtual(conferencia({ itens: dez }))).toBe("atacado");
  expect(valorEscrito(conferencia({ itens: dez }), tabelas)).toBe("");
  expect(valorEscrito(conferencia({ itens: [{ ...dois[0]!, qtd: 10 }] }), tabelas)).toBe("599");
});

test("o que o dono digitou ou escolheu vale mais que a sugestão", () => {
  expect(valorEscrito(conferencia({ valor: "200" }), tabelas)).toBe("200");
  expect(valorEscrito(conferencia({ valor: "" }), tabelas)).toBe("");
  expect(tipoAtual(conferencia({ itens: dez, tipo: "varejo" }))).toBe("varejo");
  expect(valorSugerido(conferencia({ itens: dez, tipo: "varejo" }), tabelas)).toBe(50000);
});

test("fecha só com os campos do contrato", () => {
  const comRef = [{ ...dois[0]!, ref: "Sauvage Dior", preco: 12000 }];

  expect(
    fechar(conferencia({ itens: comRef, observacao: " pago no Pix " }), tabelas, hoje),
  ).toEqual({
    fechamento: {
      itens: dois,
      valor: 24000,
      data: hoje,
      tipo: "varejo",
      observacao: "pago no Pix",
    },
    erros: {},
  });
});

test("diz o que falta em cada campo", () => {
  const { fechamento, erros } = fechar(
    conferencia({ itens: [], data: "2026-12-30", valor: "abc" }),
    tabelas,
    hoje,
  );

  expect(fechamento).toBeNull();
  expect(Object.keys(erros).sort()).toEqual(["data", "itens", "valor"]);
  const erroDaData = (data: string) => fechar(conferencia({ data }), tabelas, hoje).erros.data;
  expect(erroDaData("")).toBe("Escolha a data da venda.");
  expect(erroDaData("2026-12-30")).toBe("A data não pode ser depois de hoje.");
  expect(erroDaData("0226-12-29")).toBe("Confira o ano da data.");
});
