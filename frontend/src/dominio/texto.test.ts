import { expect, test } from "vitest";
import { precosEscritos } from "./texto";

test("o tamanho e o preço nunca se partem no fim da linha", () => {
  expect(precosEscritos({ 100: 5990, 30: 3490 })).toBe(
    "100\u00a0mL por R$\u00a059,90 e 30\u00a0mL por R$\u00a034,90",
  );
});
