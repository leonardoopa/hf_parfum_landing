import { expect, test } from "vitest";
import { escreverValor, lerValor } from "./valor";

test.each([
  ["950", 95000],
  ["R$ 950", 95000],
  ["1.250,50", 125050],
  ["1250,5", 125050],
  ["1.250", 125000],
  ["1250.50", 125050],
  ["", null],
  ["abc", null],
  ["-5", null],
  ["0", null],
  ["0,01", 1],
  ["12,345", null],
  ["1.25.0", null],
  ["1.000.000", 100_000_000],
  ["1.000.000,01", null],
])("valor %s", (texto, centavos) => {
  expect(lerValor(texto)).toBe(centavos);
});

test.each([95000, 125050, 1, 100_000_000])("o que o painel escreve, ele lê: %s", (centavos) => {
  expect(lerValor(escreverValor(centavos))).toBe(centavos);
});
