import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import type { Perfume } from "../../../modelo/tipos";
import { catalogo } from "../../../testes/catalogo";
import "../../../testes/dialogo";
import { ProvedorDoCatalogo } from "../../controle/contexto";
import { CHAVE, gravar } from "../../modelo/guardado";
import { Catalogo } from "./Catalogo";

const rolar = vi.fn();

beforeEach(() => {
  rolar.mockClear();
  Element.prototype.scrollIntoView = rolar;
});

const comFoto = (perfume: Perfume) => ({ ...perfume, foto: `/fotos/${perfume.codigo}-1.webp` });

function abrir(mudar: (perfume: Perfume) => Perfume = comFoto) {
  const perfumes = catalogo.perfumes.map(mudar);
  return render(
    <ProvedorDoCatalogo catalogo={{ ...catalogo, perfumes }}>
      <Catalogo />
    </ProvedorDoCatalogo>,
  );
}

const titulos = () => screen.queryAllByRole("heading", { level: 3 });
const cartoes = () => titulos().map((h) => h.textContent);
const cartao = (codigo: string) =>
  titulos()
    .find((h) => h.textContent === codigo)!
    .closest("li")!;
const busca = () => screen.getByRole<HTMLInputElement>("searchbox");
const paginas = () => within(screen.getByRole("navigation", { name: "Páginas do catálogo" }));
const irPara = (nome: string) => userEvent.click(paginas().getByRole("link", { name: nome }));
const atual = () => paginas().getByRole("link", { current: "page" }).textContent;

test("12 cartões na primeira página e 4 na quinta", async () => {
  abrir();
  expect(cartoes()).toHaveLength(12);
  expect(cartoes()[0]).toBe("HF05");

  await irPara("Página 5");

  expect(cartoes()).toHaveLength(4);
  expect(atual()).toBe("5");
  expect(window.location.search).toBe("?pagina=5");
});

test("os números são links de verdade, com Anterior e Próxima nas pontas", async () => {
  abrir();
  const href = (nome: string) => paginas().getByRole("link", { name: nome }).getAttribute("href");

  expect(href("Página 2")).toBe("/?pagina=2");
  expect(href("Próxima")).toBe("/?pagina=2");
  expect(paginas().queryByRole("link", { name: "Anterior" })).toBeNull();
  await irPara("Próxima");
  expect(href("Anterior")).toBe("/");
  expect(href("Página 1")).toBe("/");

  await irPara("Anterior");
  expect(window.location.search).toBe("");
});

test("link com tecla modificadora fica com o navegador", () => {
  abrir();
  const link = paginas().getByRole("link", { name: "Página 2" });

  // o jsdom não navega: basta que ninguém tenha cancelado o clique
  expect(fireEvent.click(link, { ctrlKey: true })).toBe(true);
  expect(cartoes()[0]).toBe("HF05");
});

test("mudar de página leva a rolagem e o foco ao começo da lista", async () => {
  abrir();

  await irPara("Página 2");

  const lista = screen.getByRole("list", { name: "Perfumes, página 2 de 5" });
  expect(document.activeElement).toBe(lista);
  expect(rolar.mock.instances).toEqual([lista]);
  expect(rolar).toHaveBeenCalledWith({ behavior: "instant", block: "start" });
});

test("Voltar do navegador muda a página sem mexer no foco", async () => {
  abrir();
  await irPara("Página 3");
  busca().focus();
  rolar.mockClear();

  await act(async () => {
    window.history.back();
    await new Promise((pronto) => window.addEventListener("popstate", pronto, { once: true }));
  });

  expect(atual()).toBe("1");
  expect(cartoes()[0]).toBe("HF05");
  expect(document.activeElement).toBe(busca());
  expect(rolar).not.toHaveBeenCalled();
});

test.each([
  ["99", "5"],
  ["abc", "1"],
  ["0", "1"],
  ["2.5", "1"],
])("?pagina=%s mostra uma página que existe", (pedida, mostrada) => {
  window.history.replaceState(null, "", `/?pagina=${pedida}`);
  abrir();

  expect(atual()).toBe(mostrada);
  expect(cartoes().length).toBeGreaterThan(0);
});

test("buscar ou filtrar na página 3 volta à primeira, sem empilhar", async () => {
  abrir();
  await irPara("Página 3");
  const entradas = window.history.length;

  await userEvent.type(busca(), "a");
  expect(window.location.search).toBe("");
  expect(atual()).toBe("1");

  await irPara("Página 2");
  await userEvent.click(screen.getByRole("button", { name: /^Femininos/ }));
  expect(window.location.search).toBe("");
  expect(window.history.length).toBe(entradas + 1);
});

test("com uma página só, não há navegação de páginas", async () => {
  abrir();

  await userEvent.type(busca(), "sauvage");

  expect(screen.queryByRole("navigation", { name: "Páginas do catálogo" })).toBeNull();
});

test("o cartão tem um só botão, e mostra os dois tamanhos com preço", () => {
  abrir();
  const dentro = within(cartao("HF05"));

  const botoes = dentro.getAllByRole("button");
  expect(botoes).toHaveLength(1);
  expect(botoes[0]!.getAttribute("aria-label")).toBe(
    "HF05, inspirado em Sauvage Dior. Escolher tamanho",
  );
  expect(dentro.queryByRole("link")).toBeNull();
  const texto = cartao("HF05").textContent;
  expect(texto).toContain("Inspirado em Sauvage Dior");
  expect(texto).toContain("100 mL R$ 129,90");
  expect(texto).toContain("30 mL R$ 49,90");
  expect(dentro.getByText("Escolher tamanho")).toBeTruthy();
});

test("o cartão diz o que está esgotado", () => {
  abrir((p) => (p.codigo === "HF05" ? { ...p, esgotado: [30] } : p));

  expect(cartao("HF05").textContent).toContain("30 mL Esgotado");
});

test("com unidade na sacola, o cartão diz quantas", () => {
  const itens = [
    { codigo: "HF05", ml: 100 as const, qtd: 1 },
    { codigo: "HF05", ml: 30 as const, qtd: 1 },
  ];
  gravar(localStorage, { itens, enviado: null, rascunho: null });
  window.dispatchEvent(new StorageEvent("storage", { key: CHAVE }));
  abrir();

  expect(within(cartao("HF05")).getByText("2 na sacola")).toBeTruthy();
  expect(cartao("HF05").classList.contains("cartao-na-sacola")).toBe(true);
  expect(cartao("HF21").classList.contains("cartao-na-sacola")).toBe(false);
});

test("cartão usa frasco preto para m e branco para f", () => {
  abrir();

  const frasco = (codigo: string) => cartao(codigo).querySelector("img")!.getAttribute("srcset");
  expect(frasco("HF05")).toContain("frasco-preto");
  expect(frasco("HF21")).toContain("frasco-branco");
});

test("foto que não carrega deixa só o frasco HF", () => {
  abrir();

  fireEvent.error(cartao("HF05").querySelector("img[src^='/fotos']")!);

  expect(cartao("HF05").querySelectorAll("img")).toHaveLength(1);
});

test("a dica fala do cursor só quando há foto", () => {
  abrir((p) => p);

  expect(screen.queryByText(/Passe o cursor/)).toBeNull();
  expect(screen.getByText("Toque no perfume para escolher o tamanho.")).toBeTruthy();
});

test('a palavra "original" não aparece, nem em rótulo nem em classe', async () => {
  const { container } = abrir();
  expect(screen.getByText(/em qual perfume ele foi inspirado/)).toBeTruthy();

  await userEvent.click(within(cartao("HF05")).getByRole("button"));

  expect(container.innerHTML).not.toMatch(/original/i);
});

test("busca filtra ao digitar, junto com o gênero, e anuncia a contagem", async () => {
  abrir();

  await userEvent.type(busca(), "doce");
  expect(screen.getByRole("status").textContent).toMatch(/^\d+ perfumes encontrados$/);
  const todos = Number.parseInt(screen.getByRole("status").textContent!);
  await userEvent.click(screen.getByRole("button", { name: /^Femininos/ }));

  expect(Number.parseInt(screen.getByRole("status").textContent!)).toBeLessThan(todos);
  expect(cartoes()).toContain("HF20");
  expect(cartoes()).not.toContain("HF15");
});

test("sem resultado, explica e limpa a busca sem perder o gênero", async () => {
  abrir();
  await userEvent.click(screen.getByRole("button", { name: /^Femininos/ }));
  await userEvent.type(busca(), "xyzxyz");
  expect(titulos()).toHaveLength(0);
  expect(screen.getByText("Nenhum perfume encontrado")).toBeTruthy();

  await userEvent.click(screen.getByRole("button", { name: "Limpar busca" }));

  expect(busca().value).toBe("");
  expect(document.activeElement).toBe(busca());
  expect(cartoes()).toHaveLength(12);
  expect(screen.getByRole("button", { name: "Femininos, 23", pressed: true })).toBeTruthy();
});
