import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import type { Item, Ml, Perfume } from "../../../modelo/tipos";
import { catalogo } from "../../../testes/catalogo";
import "../../../testes/dialogo";
import { ProvedorDoCatalogo } from "../../controle/contexto";
import { CHAVE, gravar, ler } from "../../modelo/guardado";
import { Sacola } from "../sacola/Sacola";
import { Catalogo } from "./Catalogo";

const BOTAO = "HF05, inspirado em Sauvage Dior. Escolher tamanho";

function abrirPagina(mudancas: Partial<Perfume> = {}) {
  const perfumes = catalogo.perfumes.map((p) =>
    p.codigo === "HF05" ? { ...p, foto: "/fotos/HF05-1.webp", ...mudancas } : p,
  );
  render(
    <ProvedorDoCatalogo catalogo={{ ...catalogo, perfumes }}>
      <Sacola />
      <Catalogo />
    </ProvedorDoCatalogo>,
  );
}

async function escolher(mudancas: Partial<Perfume> = {}) {
  abrirPagina(mudancas);
  await userEvent.click(screen.getByRole("button", { name: BOTAO }));
}

function guardar(itens: Item[]) {
  gravar(localStorage, { itens, enviado: null, rascunho: null });
  window.dispatchEvent(new StorageEvent("storage", { key: CHAVE }));
}

const folha = () => within(screen.getByRole("dialog", { name: "HF05 Inspirado em Sauvage Dior" }));
const tamanho = (ml: Ml) =>
  folha().getByRole<HTMLInputElement>("radio", { name: new RegExp(`^${ml} mL`) });
const porNaSacola = () => folha().getByRole<HTMLButtonElement>("button", { name: /Pôr na sacola/ });
const aumentar = (ml: Ml) =>
  userEvent.click(folha().getByRole("button", { name: `Aumentar HF05 de ${ml} mL` }));

test("abre com 100 mL, uma unidade, o frasco e a inspiração", async () => {
  await escolher();

  expect(tamanho(100).checked).toBe(true);
  expect(folha().getByRole("group", { name: "Tamanho" })).toBeTruthy();
  expect(folha().getByRole("radio", { name: "30 mL R$ 49,90" })).toBeTruthy();
  expect(folha().getByText("Sauvage Dior")).toBeTruthy();
  expect(folha().getByText("Fresco, versátil")).toBeTruthy();
  expect(porNaSacola().textContent).toBe("Pôr na sacola, R$ 129,90");
  const diminuir = folha().getByRole<HTMLButtonElement>("button", { name: /^Diminuir/ });
  expect(diminuir.disabled).toBe(true);
});

test("campo vazio ou zero voltam a uma unidade", async () => {
  await escolher();
  const campo = folha().getByRole<HTMLInputElement>("textbox");

  await userEvent.clear(campo);
  await userEvent.tab();
  expect(campo.value).toBe("1");

  await userEvent.clear(campo);
  await userEvent.type(campo, "0");
  await userEvent.tab();
  expect(campo.value).toBe("1");
});

test("sem foto, a folha mostra só o frasco HF", async () => {
  await escolher({ foto: null });

  expect(folha().queryByText("Sauvage Dior")).toBeNull();
  expect(screen.getByRole("dialog").querySelectorAll("img")).toHaveLength(1);
});

test("pôr 2 unidades de 30 mL: entra na sacola, o foco volta e o aviso diz", async () => {
  await escolher();

  await userEvent.click(tamanho(30));
  await aumentar(30);
  expect(porNaSacola().textContent).toBe("Pôr na sacola, R$ 99,80");
  await userEvent.click(porNaSacola());

  expect(ler(localStorage).itens).toEqual([{ codigo: "HF05", ml: 30, qtd: 2 }]);
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(screen.getByRole("button", { name: BOTAO }));
  expect(screen.getByText("2 unidades de HF05, 30 mL, na sacola.")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Ver sacola" })).toBeTruthy();
});

test("uma unidade tem a frase no singular", async () => {
  await escolher();

  await userEvent.click(porNaSacola());

  expect(screen.getByText("HF05 de 100 mL na sacola.")).toBeTruthy();
});

test("toque duplo põe uma vez só", async () => {
  await escolher();
  const botao = porNaSacola();

  await userEvent.dblClick(botao);
  fireEvent.click(botao);

  expect(ler(localStorage).itens).toEqual([{ codigo: "HF05", ml: 100, qtd: 1 }]);
});

test("reabrir começa de novo com 100 mL e uma unidade", async () => {
  await escolher();
  await userEvent.click(tamanho(30));
  await aumentar(30);
  await userEvent.keyboard("{Escape}");

  await userEvent.click(screen.getByRole("button", { name: BOTAO }));

  expect(tamanho(100).checked).toBe(true);
  expect(folha().getByRole<HTMLInputElement>("textbox").value).toBe("1");
});

test.each(["Esc", "Fechar"])("fechar com %s não põe nada e devolve o foco", async (como) => {
  await escolher();

  if (como === "Esc") await userEvent.keyboard("{Escape}");
  else await userEvent.click(folha().getByRole("button", { name: "Fechar" }));

  expect(screen.queryByRole("dialog")).toBeNull();
  expect(ler(localStorage).itens).toEqual([]);
  expect(document.activeElement).toBe(screen.getByRole("button", { name: BOTAO }));
  expect(screen.queryByRole("button", { name: "Ver sacola" })).toBeNull();
});

test("100 mL esgotado aparece escrito e o de 30 vem marcado", async () => {
  await escolher({ esgotado: [100] });

  expect(folha().getByRole<HTMLInputElement>("radio", { name: "100 mL Esgotado" }).disabled).toBe(
    true,
  );
  expect(tamanho(30).checked).toBe(true);
  expect(porNaSacola().textContent).toBe("Pôr na sacola, R$ 49,90");
});

test("os dois esgotados: o botão diz e não deixa pôr", async () => {
  await escolher({ esgotado: [100, 30] });

  const botao = folha().getByRole<HTMLButtonElement>("button", { name: "Esgotado" });
  expect(botao.disabled).toBe(true);
  expect(tamanho(100).disabled).toBe(true);
  expect(tamanho(30).disabled).toBe(true);
  expect(folha().queryByRole("textbox")).toBeNull();
});

test("no limite de 999, diz e desabilita", async () => {
  guardar([{ codigo: "HF05", ml: 100, qtd: 999 }]);
  await escolher();

  expect(porNaSacola().disabled).toBe(true);
  expect(folha().getByText("A sacola já tem 999 unidades deste tamanho, o limite.")).toBeTruthy();

  await userEvent.click(tamanho(30));
  expect(porNaSacola().disabled).toBe(false);
});

test("perto do limite, só entra o que cabe", async () => {
  guardar([{ codigo: "HF05", ml: 100, qtd: 998 }]);
  await escolher();

  await aumentar(100);

  expect(porNaSacola().textContent).toBe("Pôr na sacola, R$ 129,90");
  expect(folha().getByText("Cabe só mais 1: o limite é 999.")).toBeTruthy();
});

test("tocar fora da folha fecha sem pôr nada", async () => {
  await escolher();

  await userEvent.click(folha().getByRole("heading"));
  expect(screen.queryByRole("dialog")).toBeTruthy();
  // o toque no fundo escuro chega ao próprio diálogo
  await userEvent.click(screen.getByRole("dialog"));

  expect(screen.queryByRole("dialog")).toBeNull();
  expect(ler(localStorage).itens).toEqual([]);
});
