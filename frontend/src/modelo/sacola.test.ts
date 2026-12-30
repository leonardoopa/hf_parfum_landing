import { expect, test } from "vitest";
import { catalogo } from "../testes/catalogo";
import {
  conferir,
  definir,
  faltam,
  mudar,
  quantidade,
  tabelaDe,
  tipoDe,
  total,
  unidades,
} from "./sacola";
import type { Item } from "./tipos";

const sacola: Item[] = [
  { codigo: "HF05", ml: 100, qtd: 2 },
  { codigo: "HF22", ml: 30, qtd: 1 },
];

test("mudar soma no mesmo item e separa tamanhos, sem alterar a original", () => {
  const nova = mudar(mudar(sacola, "HF05", 100, 1), "HF05", 30, 1);

  expect(quantidade(nova, "HF05", 100)).toBe(3);
  expect(quantidade(nova, "HF05", 30)).toBe(1);
  expect(quantidade(sacola, "HF05", 100)).toBe(2);
});

test("total e unidades", () => {
  expect(unidades(sacola)).toBe(3);
  expect(total(sacola, catalogo.precos)).toBe(2 * 12990 + 4990);
});

test("a partir do mínimo valem os preços de atacado", () => {
  const nove = mudar(sacola, "HF05", 100, 6);
  const dez = mudar(nove, "HF05", 100, 1);

  expect(tabelaDe(nove, catalogo)).toBe(catalogo.precos);
  expect(tabelaDe(dez, catalogo)).toBe(catalogo.precos_atacado);
  expect(total(dez, catalogo.precos_atacado)).toBe(9 * 5990 + 3490);
});

test("9 é varejo, 10 é atacado, misturando perfumes e tamanhos", () => {
  const nove = definir(sacola, "HF01", 30, 6);
  const dez = mudar(nove, "HF02", 100, 1);

  expect([tipoDe(nove, 10), faltam(nove, 10)]).toEqual(["varejo", 1]);
  expect([tipoDe(dez, 10), faltam(dez, 10)]).toEqual(["atacado", 0]);
  expect(faltam(mudar(dez, "HF03", 30, 1), 10)).toBe(0);
});

test("definir limita de 0 a 999 e 0 remove", () => {
  expect(quantidade(definir(sacola, "HF05", 100, 1000), "HF05", 100)).toBe(999);
  expect(definir(sacola, "HF05", 100, 0)).toEqual([sacola[1]]);
  expect(mudar(sacola, "HF22", 30, -5)).toEqual([sacola[0]]);
  expect(definir(sacola, "HF01", 30, Number.NaN)).toEqual(sacola);
});

test("conferir retira oculto, inexistente e tamanho esgotado", () => {
  // perfume oculto não vem no catálogo público, então é igual a inexistente
  const perfumes = catalogo.perfumes
    .filter((p) => p.codigo !== "HF01")
    .map((p) => (p.codigo === "HF05" ? { ...p, esgotado: [30 as const] } : p));
  const itens: Item[] = [
    { codigo: "HF01", ml: 100, qtd: 1 },
    { codigo: "HF05", ml: 30, qtd: 1 },
    { codigo: "HF05", ml: 100, qtd: 1 },
    { codigo: "HF99", ml: 100, qtd: 1 },
  ];

  expect(conferir(itens, { ...catalogo, perfumes })).toEqual({
    itens: [itens[2]],
    retirados: [itens[0], itens[1], itens[3]],
  });
});
