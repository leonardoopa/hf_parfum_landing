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
  visaoDoTexto,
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

test("em pé, o texto some na metade do caminho", () => {
  expect(visaoDoTexto(0, true)).toBe(1);
  expect(visaoDoTexto(0.31, false)).toBeCloseTo(0.5);
  expect(visaoDoTexto(0.31, true)).toBeCloseTo(0);
  expect(visaoDoTexto(0.4, true)).toBe(0);
  expect(visaoDoTexto(0.5, false)).toBe(0);
});

/** Em qual quadro sai o primeiro aviso de lentidão; -1 se não sai. */
function primeiroAviso(duracoes: number[]) {
  const lento = criarMedidor();
  return duracoes.map((ms) => lento(ms)).indexOf(true);
}
const quadros = (quantos: number, ms: number) => Array.from({ length: quantos }, () => ms);

test("só acusa lentidão com média acima de 24 ms em 60 quadros", () => {
  expect(primeiroAviso(quadros(600, 16))).toBe(-1);
  expect(primeiroAviso(quadros(600, 24))).toBe(-1);
  expect(primeiroAviso(quadros(60, 25))).toBeGreaterThan(50);
});

test("quadros muito longos contam, e o aviso não espera os 60", () => {
  expect(primeiroAviso(quadros(60, 300))).toBeGreaterThan(5);
  expect(primeiroAviso(quadros(60, 300))).toBeLessThan(20);
});

test("um tranco isolado não decide sozinho", () => {
  expect(primeiroAviso([8000, ...quadros(59, 16)])).toBe(-1);
});

test("30 quadros por segundo firmes são o ritmo da tela, não lentidão", () => {
  expect(primeiroAviso(quadros(600, 1000 / 30))).toBe(-1);
  const oscilando = quadros(300, 0).map((_, i) => (i % 2 ? 50 : 1000 / 60));
  expect(primeiroAviso(oscilando)).toBeGreaterThan(0);
});
