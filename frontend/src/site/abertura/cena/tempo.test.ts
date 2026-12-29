import { expect, test } from "vitest";
import {
  PERIODO,
  cenaNaTela,
  clareira,
  cobertura,
  criarMedidor,
  estado,
  mergulho,
  saidaDoTexto,
} from "./tempo";

test("ciclo de 3,6 s sem emenda", () => {
  expect(PERIODO).toBe(3.6);
  expect(estado(0)).toEqual(estado(3.6));
  expect(estado(1.05).aperto).toBeCloseTo(estado(1.05 + 3.6 * 50).aperto);
  expect(estado(3.5999).aperto).toBeCloseTo(estado(3.6).aperto);
});

test("a válvula desce, segura e volta", () => {
  expect(estado(0).aperto).toBe(0);
  expect(estado(0.05).aperto).toBeGreaterThan(0);
  expect(estado(0.05).aperto).toBeLessThan(1);
  expect(estado(0.11).aperto).toBe(1);
  expect(estado(1.2).aperto).toBe(1);
  expect(estado(1.4).aperto).toBeCloseTo(0.5);
  expect(estado(1.6).aperto).toBe(0);
  expect(estado(3).aperto).toBe(0);
});

test("névoa cobre entre .42 e .98 e abre entre 1.12 e 1.82 da tela", () => {
  expect(cobertura(0.42)).toBe(0);
  expect(cobertura(0.7)).toBeCloseTo(0.5);
  expect(cobertura(0.98)).toBe(1);
  expect(clareira(1.12)).toBe(0);
  expect(clareira(1.47)).toBeCloseTo(0.5);
  expect(clareira(1.82)).toBe(1);
});

test("o texto sai antes de a névoa fechar, e a cena só dorme depois de abrir", () => {
  expect(saidaDoTexto(0)).toBe(0);
  expect(saidaDoTexto(0.5)).toBe(1);
  expect(cobertura(0.5)).toBeLessThan(0.1);
  expect(mergulho(0)).toBe(0);
  expect(mergulho(0.98)).toBe(1);
  expect(cenaNaTela(1.82)).toBe(true);
  expect(cenaNaTela(1.9)).toBe(false);
});

test("só acusa lentidão com média acima de 24 ms em 60 quadros", () => {
  const medir = (ms: number) => {
    const lento = criarMedidor();
    return Array.from({ length: 60 }, () => lento(ms));
  };
  expect(medir(16)).not.toContain(true);
  expect(medir(24)).not.toContain(true);
  expect(medir(30).indexOf(true)).toBe(59);
});

test("a volta de uma pausa não conta como quadro lento", () => {
  const lento = criarMedidor();
  lento(8000);
  expect(Array.from({ length: 60 }, () => lento(16))).not.toContain(true);
});
