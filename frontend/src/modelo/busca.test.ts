import { describe, expect, test } from "vitest";
import { perfumes } from "../testes/catalogo";
import { emDestaque, filtrar, normalizar } from "./busca";

const buscar = (texto: string) => filtrar(perfumes, { texto, genero: null }).map((p) => p.codigo);

test("normalizar tira acento, maiúscula e pontuação", () => {
  expect(normalizar("  J'adore, Chanel Nº 5! ")).toBe("jadore chanel no 5");
  expect(normalizar("L’Interdit Sì")).toBe("linterdit si");
});

test.each([
  ["sauvage", "HF05"],
  ["SAUVAGE", "HF05"],
  ["jadore", "HF29"],
  ["chanel n 5", "HF32"],
  ["chanel no 5", "HF32"],
  ["hf05", "HF05"],
  ["hf 5", "HF05"],
  ["5", "HF05"],
  ["dior sauvage", "HF05"],
  ["savage", "HF05"],
  ["sovage", "HF05"],
  ["one milion", "HF01"],
  ["la vie e bela", "HF20"],
  ["invictos", "HF12"],
  ["good gril", "HF21"],
  ["interdit", "HF26"],
  ["Chanel Nº5", "HF32"],
  ["chanel n5", "HF32"],
  ["no5", "HF32"],
  ["212vip", "HF02"],
  ["hf05", "HF05"],
  ["1 million", "HF01"],
])("busca %s acha %s", (texto, codigo) => {
  expect(buscar(texto)[0]).toBe(codigo);
});

describe("código", () => {
  test.each(["5", "hf 5", "HF-5"])("%s põe o HF05 antes de HF50 a HF53", (texto) => {
    const [primeiro, ...resto] = buscar(texto);

    expect(primeiro).toBe("HF05");
    expect(resto).toEqual(expect.arrayContaining(["HF50", "HF51", "HF52", "HF53"]));
  });

  test("com zero na frente aponta um só", () => {
    expect(buscar("hf05")).toEqual(["HF05"]);
  });

  test("código que não existe não vira outro por aproximação", () => {
    expect(buscar("hf99")).toEqual([]);
  });
});

test.each(["savage", "sovage", "one milion", "invictos", "good gril", "la vie e bela"])(
  "erro de digitação %s não traz o catálogo junto",
  (texto) => {
    expect(buscar(texto).length).toBeLessThanOrEqual(3);
  },
);

test("doce acha pela característica", () => {
  expect(buscar("doce")).toEqual(expect.arrayContaining(["HF11", "HF15", "HF19", "HF20"]));
});

test("aproximação só vale quando nada bate exatamente", () => {
  expect(buscar("sauvage")).toEqual(["HF05", "HF06"]);
});

test("texto sem relação não acha nada", () => {
  expect(buscar("xyzabc")).toEqual([]);
});

test("a aproximação mais larga olha só o nome: natura não vira noturno", () => {
  expect(buscar("natura")).toEqual([]);
});

test("sovage acha os dois Sauvage", () => {
  expect(buscar("sovage")).toEqual(["HF05", "HF06"]);
});

test.each([
  ["goodgirl", "HF21"],
  ["onemillion", "HF01"],
  ["lavieestbelle", "HF20"],
  ["bleudechanel", "HF04"],
  ["godgirl", "HF21"],
])("nome digitado junto: %s acha %s", (texto, codigo) => {
  const achados = buscar(texto);
  expect(achados).toContain(codigo);
  expect(achados.length).toBeLessThanOrEqual(3);
});

test.each(["canela", "vanila"])("%s é cheiro, não um nome digitado errado", (texto) => {
  expect(buscar(texto)).toEqual([]);
});

test("vazio devolve todos; gênero filtra", () => {
  expect(filtrar(perfumes, { texto: "  ", genero: null })).toHaveLength(52);
  expect(filtrar(perfumes, { texto: "", genero: "m" })).toHaveLength(29);
  expect(filtrar(perfumes, { texto: "", genero: "f" })).toHaveLength(23);
});

test("destaques vêm primeiro e o resto por código", () => {
  const codigos = emDestaque([...perfumes].reverse()).map((p) => p.codigo);

  expect(codigos.slice(0, 12).join()).toBe(
    "HF05,HF21,HF01,HF20,HF13,HF45,HF44,HF25,HF12,HF33,HF48,HF31",
  );
  expect(codigos.slice(12, 16)).toEqual(["HF02", "HF03", "HF04", "HF06"]);
  expect(codigos).toHaveLength(52);
});
