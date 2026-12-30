import { expect, test } from "vitest";
import { paginar } from "./paginas";

const itens = Array.from({ length: 52 }, (_, i) => i + 1);

test("doze por página, e a última com o que sobra", () => {
  expect(paginar(itens, 1)).toEqual({ visiveis: itens.slice(0, 12), pagina: 1, total: 5 });
  expect(paginar(itens, 5).visiveis).toEqual([49, 50, 51, 52]);
  expect(paginar(itens, 2, 50).visiveis).toEqual([51, 52]);
});

test("a página sai entre 1 e o total", () => {
  expect(paginar(itens, 99).pagina).toBe(5);
  expect(paginar(itens, 0).pagina).toBe(1);
  expect(paginar(itens, -3).pagina).toBe(1);
  expect(paginar(itens, Number.NaN).pagina).toBe(1);
});

test("lista vazia tem uma página", () => {
  expect(paginar([], 4)).toEqual({ visiveis: [], pagina: 1, total: 1 });
});
