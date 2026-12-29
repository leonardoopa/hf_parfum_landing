import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Item } from "../../dominio/tipos";
import { catalogo } from "../../testes/catalogo";
import "../../testes/dialogo";
import { ProvedorDoCatalogo } from "../contexto";
import { CHAVE, gravar } from "./guardado";
import { Sacola } from "./Sacola";

const DE_100 = { codigo: "HF05", ml: 100 } as const;
const DE_30 = { codigo: "HF22", ml: 30 } as const;

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("{}", { status: 201 })),
  );
});

afterEach(() => vi.unstubAllGlobals());

const botaoDaSacola = () => screen.getByRole("button", { name: /^Sacola/ });
const painel = () => within(screen.getByRole("dialog", { name: "Sacola" }));

async function abrirCom(itens: Item[], dados = catalogo) {
  gravar(localStorage, { itens, enviado: null, rascunho: null });
  window.dispatchEvent(new StorageEvent("storage", { key: CHAVE }));
  render(
    <ProvedorDoCatalogo catalogo={dados}>
      <Sacola />
    </ProvedorDoCatalogo>,
  );
  await userEvent.click(botaoDaSacola());
}

test("o contador soma as unidades", async () => {
  await abrirCom([
    { ...DE_100, qtd: 2 },
    { ...DE_30, qtd: 1 },
  ]);

  await userEvent.click(painel().getByRole("button", { name: "Fechar" }));

  expect(botaoDaSacola().textContent).toBe("Sacola 3 unidades");
});

test("cada linha mostra frasco do gênero, código, referência, tamanho e preço", async () => {
  await abrirCom([{ ...DE_30, qtd: 3 }]);

  const linha = within(painel().getByRole("listitem"));
  expect(linha.getByText("HF22")).toBeTruthy();
  expect(linha.getByText("Scandal")).toBeTruthy();
  expect(linha.getByText("30 mL")).toBeTruthy();
  expect(linha.getByText("R$ 150")).toBeTruthy();
  const frasco = painel().getByRole("listitem").querySelector("img")!;
  expect(frasco.getAttribute("srcset")).toContain("frasco-branco");
});

test("9 unidades mostra total e 'Falta 1'; 10 mostra 'Atacado' sem preço algum", async () => {
  await abrirCom([{ ...DE_100, qtd: 9 }]);
  const dialogo = screen.getByRole("dialog");
  expect(painel().getByText("Falta 1 para o preço de atacado.")).toBeTruthy();
  expect(painel().getAllByText("R$ 1.080")).toHaveLength(2);

  await userEvent.click(painel().getByRole("button", { name: "Aumentar HF05 de 100 mL" }));

  expect(painel().getByText("Atacado")).toBeTruthy();
  expect(painel().getByText(/preço de atacado é melhor/).textContent).toContain("WhatsApp");
  expect(dialogo.textContent).not.toContain("R$");
});

test("depois do envio a sacola continua, com 'Pedido K7P2 aberto no WhatsApp' e 'Esvaziar sacola'", async () => {
  await abrirCom([{ ...DE_100, qtd: 1 }]);
  expect(painel().queryByRole("button", { name: "Esvaziar sacola" })).toBeNull();
  const link = painel().getByRole<HTMLAnchorElement>("link", { name: /WhatsApp/ });
  const codigo = /Pedido (\w{4})$/.exec(new URL(link.href).searchParams.get("text")!)![1];

  await userEvent.click(link);

  expect(painel().getByText(`Pedido ${codigo} aberto no WhatsApp`)).toBeTruthy();
  expect(painel().getAllByRole("listitem")).toHaveLength(1);
  await userEvent.click(painel().getByRole("button", { name: "Esvaziar sacola" }));
  expect(painel().getByText(/sacola está vazia/)).toBeTruthy();
  expect(painel().queryByText(/aberto no WhatsApp/)).toBeNull();
});

test("os avisos entram em regiões que já estavam na página", async () => {
  await abrirCom([{ ...DE_100, qtd: 1 }]);
  const regioes = () => painel().getAllByRole("status");
  const antes = regioes();

  await userEvent.click(painel().getByRole("link", { name: /WhatsApp/ }));
  expect(regioes().every((regiao, i) => regiao === antes[i])).toBe(true);
  expect(antes.some((regiao) => /aberto no WhatsApp/.test(regiao.textContent!))).toBe(true);

  await userEvent.click(painel().getByRole("button", { name: "Fechar" }));
  gravar(localStorage, {
    itens: [{ codigo: "HF99", ml: 100, qtd: 1 }],
    enviado: null,
    rascunho: null,
  });
  window.dispatchEvent(new StorageEvent("storage", { key: CHAVE }));
  await userEvent.click(botaoDaSacola());
  expect(antes.some((regiao) => /HF99 de 100 mL/.test(regiao.textContent!))).toBe(true);
});

test("mudar a sacola depois do envio tira o aviso, porque já é outro pedido", async () => {
  await abrirCom([{ ...DE_100, qtd: 1 }]);
  await userEvent.click(painel().getByRole("link", { name: /WhatsApp/ }));

  await userEvent.click(painel().getByRole("button", { name: "Aumentar HF05 de 100 mL" }));

  expect(painel().queryByText(/aberto no WhatsApp/)).toBeNull();
});

test("item que saiu do catálogo é retirado com aviso ao abrir a sacola", async () => {
  const perfumes = catalogo.perfumes.map((p) =>
    p.codigo === "HF22" ? { ...p, esgotado: [30 as const] } : p,
  );
  const fora: Item = { codigo: "HF99", ml: 100, qtd: 1 };
  await abrirCom([{ ...DE_100, qtd: 1 }, { ...DE_30, qtd: 2 }, fora], { ...catalogo, perfumes });

  expect(painel().getAllByRole("listitem")).toHaveLength(1);
  expect(painel().getByText(/HF22 de 30 mL/).textContent).toContain("HF99 de 100 mL");
  await userEvent.click(painel().getByRole("button", { name: "Fechar" }));
  await userEvent.click(botaoDaSacola());
  expect(painel().queryByText(/HF22 de 30 mL/)).toBeNull();
});

test("remover tira a linha e o foco continua no diálogo", async () => {
  await abrirCom([
    { ...DE_100, qtd: 24 },
    { ...DE_30, qtd: 1 },
  ]);

  await userEvent.click(painel().getByRole("button", { name: "Remover HF05 de 100 mL" }));

  expect(painel().getAllByRole("listitem")).toHaveLength(1);
  expect(screen.getByRole("dialog").contains(document.activeElement)).toBe(true);
});

test("foco entra no diálogo e volta ao botão ao fechar com Esc", async () => {
  await abrirCom([]);
  expect(screen.getByRole("dialog").contains(document.activeElement)).toBe(true);
  expect(painel().getByText(/sacola está vazia/)).toBeTruthy();
  expect(painel().queryByRole("link", { name: /WhatsApp/ })).toBeNull();

  await userEvent.keyboard("{Escape}");

  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(botaoDaSacola());
});
