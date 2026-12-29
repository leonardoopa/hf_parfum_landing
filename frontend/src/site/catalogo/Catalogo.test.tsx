import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import type { Perfume } from "../../dominio/tipos";
import { catalogo } from "../../testes/catalogo";
import { ProvedorDoCatalogo } from "../contexto";
import { CHAVE, gravar } from "../sacola/guardado";
import { Catalogo } from "./Catalogo";

const comFoto = (perfume: Perfume) => ({ ...perfume, foto: `/fotos/${perfume.codigo}-1.webp` });

function abrir(mudar: (perfume: Perfume) => Perfume = comFoto) {
  const perfumes = catalogo.perfumes.map(mudar);
  return render(
    <ProvedorDoCatalogo catalogo={{ ...catalogo, perfumes }}>
      <Catalogo />
    </ProvedorDoCatalogo>,
  );
}

const cartoes = () => screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
const cartao = (codigo: string) =>
  screen.getByRole("heading", { level: 3, name: codigo }).closest("li")!;
const imagem = (codigo: string) =>
  within(cartao(codigo)).getByRole("button", { name: /original/i });
const busca = () => screen.getByRole<HTMLInputElement>("searchbox");
const tocar = (alvo: Element) => userEvent.pointer([{ keys: "[TouchA]", target: alvo }]);

test("mostra 12 e depois todos", async () => {
  abrir();
  expect(cartoes()).toHaveLength(12);
  expect(cartoes()[0]).toBe("HF05");

  await userEvent.click(screen.getByRole("button", { name: "Ver todos os 52" }));

  expect(cartoes()).toHaveLength(52);
  expect(screen.queryByRole("button", { name: /^Ver todos/ })).toBeNull();
  expect(document.activeElement).toBe(cartao(cartoes()[12]!));
});

test("cartão usa frasco preto para m e branco para f", () => {
  abrir();

  const frasco = (codigo: string) => cartao(codigo).querySelector("img")!.getAttribute("srcset");
  expect(frasco("HF05")).toContain("frasco-preto");
  expect(frasco("HF21")).toContain("frasco-branco");
});

test("tocar na imagem mostra o original, e só um fica aberto", async () => {
  abrir();
  expect(within(cartao("HF05")).getByText("Original: Sauvage Dior")).toBeTruthy();
  expect(imagem("HF05").getAttribute("aria-pressed")).toBe("false");

  await tocar(imagem("HF05"));
  expect(imagem("HF05").getAttribute("aria-pressed")).toBe("true");
  await tocar(imagem("HF21"));
  expect(imagem("HF05").getAttribute("aria-pressed")).toBe("false");
  expect(imagem("HF21").getAttribute("aria-pressed")).toBe("true");
  await tocar(imagem("HF21"));
  expect(imagem("HF21").getAttribute("aria-pressed")).toBe("false");
});

test("Enter troca a imagem, e o cursor que sai devolve o frasco HF", async () => {
  abrir();
  imagem("HF05").focus();

  await userEvent.keyboard("{Enter}");
  expect(imagem("HF05").getAttribute("aria-pressed")).toBe("true");
  await userEvent.hover(imagem("HF05"));
  await userEvent.unhover(imagem("HF05"));

  expect(imagem("HF05").getAttribute("aria-pressed")).toBe("false");
});

test("sem foto, a imagem não é botão", () => {
  abrir((p) => (p.codigo === "HF05" ? p : comFoto(p)));

  expect(within(cartao("HF05")).queryByRole("button", { name: /original/i })).toBeNull();
  expect(within(cartao("HF05")).getByText("Sauvage Dior")).toBeTruthy();
});

test("foto que não carrega deixa só o frasco HF", () => {
  abrir();

  fireEvent.error(cartao("HF05").querySelector("img[src^='/fotos']")!);

  expect(within(cartao("HF05")).queryByRole("button", { name: /original/i })).toBeNull();
});

test("sem nenhuma foto, a página não fala em ver o original", () => {
  abrir((p) => p);

  expect(screen.queryByText(/para ver o perfume original/)).toBeNull();
});

test("esgotado aparece e não vende", () => {
  abrir((p) => (p.codigo === "HF05" ? { ...p, esgotado: [30] } : p));

  const sauvage = within(cartao("HF05"));
  expect(sauvage.getByText("Esgotado")).toBeTruthy();
  expect(sauvage.queryByRole("button", { name: /30 mL/ })).toBeNull();
  expect(sauvage.getByRole("button", { name: /100 mL/ })).toBeTruthy();
});

test("pôr na sacola anuncia e marca a quantidade no tamanho", async () => {
  abrir();
  const botao = within(cartao("HF05")).getByRole("button", { name: /100 mL.*R\$ 120/ });

  await userEvent.click(botao);
  await userEvent.click(botao);

  const avisos = screen.getAllByRole("status").map((aviso) => aviso.textContent);
  expect(avisos).toContain("HF05 de 100 mL na sacola. Total de 2 unidades.");
  expect(botao.textContent).toContain("100 mL (2)");
});

test("no limite de 999, avisa em vez de anunciar mais uma", async () => {
  const itens = [{ codigo: "HF05", ml: 100 as const, qtd: 999 }];
  gravar(localStorage, { itens, enviado: null, rascunho: null });
  window.dispatchEvent(new StorageEvent("storage", { key: CHAVE }));
  abrir();

  await userEvent.click(within(cartao("HF05")).getByRole("button", { name: /100 mL/ }));

  expect(screen.getByText("HF05 de 100 mL já está no limite de 999 unidades.")).toBeTruthy();
  expect(screen.queryByText(/1000/)).toBeNull();
});

test("busca filtra ao digitar, junto com o gênero, e anuncia a contagem", async () => {
  abrir();

  await userEvent.type(busca(), "doce");
  const todos = cartoes().length;
  expect(screen.getByText(`${todos} perfumes encontrados`)).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: /^Femininos/ }));

  expect(cartoes().length).toBeLessThan(todos);
  expect(screen.getByText(`${cartoes().length} perfumes encontrados`)).toBeTruthy();
  expect(cartoes()).toContain("HF20");
  expect(cartoes()).not.toContain("HF15");
});

test("sem resultado, explica e limpa a busca sem perder o gênero", async () => {
  abrir();
  await userEvent.click(screen.getByRole("button", { name: /^Femininos/ }));
  await userEvent.type(busca(), "xyzxyz");
  expect(screen.queryAllByRole("heading", { level: 3 })).toHaveLength(0);
  expect(screen.getByText("Nenhum perfume encontrado")).toBeTruthy();

  await userEvent.click(screen.getByRole("button", { name: "Limpar busca" }));

  expect(busca().value).toBe("");
  expect(document.activeElement).toBe(busca());
  expect(cartoes()).toHaveLength(12);
  expect(screen.getByRole("button", { name: "Femininos, 23", pressed: true })).toBeTruthy();
});
