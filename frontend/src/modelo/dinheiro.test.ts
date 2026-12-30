import { expect, test } from "vitest";
import { reais } from "./dinheiro";

test.each([
  [12000, "R$ 120"],
  [108000, "R$ 1.080"],
  [4990, "R$ 49,90"],
  [0, "R$ 0"],
])("%i centavos viram %s", (centavos, texto) => {
  expect(reais(centavos)).toBe(texto);
});
