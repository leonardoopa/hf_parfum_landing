import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import { diaDe, periodoDe, porExtenso, problemaDoPeriodo, quando } from "./periodo";

const viradaDoAno = new Date("2027-01-01T02:30:00Z");

// o dono pode viajar, e o servidor de testes não fica em São Paulo
describe.each([
  ["America/Los_Angeles", 31],
  ["Asia/Tokyo", 1],
])("com o aparelho em %s", (fuso, diaNoAparelho) => {
  beforeAll(() => void vi.stubEnv("TZ", fuso));
  afterAll(() => void vi.unstubAllEnvs());

  test("o fuso do aparelho mudou mesmo", () => {
    expect(new Date("2027-01-01T03:00:00Z").getDate()).toBe(diaNoAparelho);
  });

  test("mês atual em São Paulo", () => {
    expect(periodoDe("mes", viradaDoAno)).toEqual({ de: "2026-12-01", ate: "2026-12-31" });
  });

  test("hoje e 7 dias seguem o dia de São Paulo", () => {
    expect(periodoDe("hoje", viradaDoAno)).toEqual({ de: "2026-12-31", ate: "2026-12-31" });
    expect(periodoDe("7dias", new Date("2027-01-03T12:00:00Z"))).toEqual({
      de: "2026-12-28",
      ate: "2027-01-03",
    });
    expect(diaDe(new Date("2027-01-01T03:00:00Z"))).toBe("2027-01-01");
  });

  test.each([
    ["2026-12-29T17:32:00Z", "Hoje, 14:32"],
    ["2026-12-29T02:05:00Z", "Ontem, 23:05"],
    ["2026-12-20T03:00:00Z", "20/12, 00:00"],
    ["2025-12-20T15:00:00Z", "20/12/2025, 12:00"],
  ])("hora do pedido em São Paulo: %s", (criadoEm, texto) => {
    expect(quando(criadoEm, new Date("2026-12-29T18:00:00Z"))).toBe(texto);
  });
});

test.each([
  ["2026-12-29", "2026-12-29", "29 de dezembro de 2026"],
  ["2026-12-01", "2026-12-29", "1 a 29 de dezembro de 2026"],
  ["2026-11-28", "2026-12-04", "28 de novembro a 4 de dezembro de 2026"],
  ["2026-12-28", "2027-01-03", "28 de dezembro de 2026 a 3 de janeiro de 2027"],
])("período por extenso: %s a %s", (de, ate, texto) => {
  expect(porExtenso({ de, ate })).toBe(texto);
});

test.each([
  ["2026-12-01", "2026-12-29", null],
  ["2020-01-01", "2020-01-01", null],
  ["", "2026-12-29", "Escolha as duas datas."],
  ["2026-12-29", "2026-12-01", "A primeira data precisa vir antes da última."],
  ["0002-12-01", "2026-12-29", "Escolha datas de 2020 até hoje."],
  ["2026-12-01", "2026-12-30", "Escolha datas de 2020 até hoje."],
])("período que não vale: %s a %s", (de, ate, problema) => {
  expect(problemaDoPeriodo({ de, ate }, "2026-12-29")).toBe(problema);
});
