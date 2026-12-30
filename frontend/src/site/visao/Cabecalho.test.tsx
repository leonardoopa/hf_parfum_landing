import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { catalogo } from "../../testes/catalogo";
import "../../testes/dialogo";
import { Cabecalho } from "./Cabecalho";
import { Catalogo } from "./catalogo/Catalogo";
import { ProvedorDoCatalogo } from "../controle/contexto";
import { Rodape } from "./Rodape";

beforeEach(() => void vi.stubGlobal("scrollTo", vi.fn()));

const abrir = () =>
  render(
    <ProvedorDoCatalogo catalogo={catalogo}>
      <Cabecalho />
      <Catalogo />
      <Rodape />
    </ProvedorDoCatalogo>,
  );

test("as abas trocam de página e marcam a atual", async () => {
  abrir();
  const abas = within(screen.getByRole("navigation", { name: "Tipo de compra" }));
  expect(abas.getByRole("link", { name: "Cliente", current: "page" })).toBeTruthy();

  await userEvent.click(abas.getByRole("link", { name: "Atacado" }));

  expect(window.location.pathname).toBe("/atacado");
  expect(abas.getByRole("link", { name: "Atacado", current: "page" })).toBeTruthy();
});

test("pôr na sacola atualiza o contador", async () => {
  abrir();
  const sacola = screen.getByRole("button", { name: "Sacola 0 unidades" });

  await userEvent.click(screen.getAllByRole("button", { name: /Escolher tamanho/ })[0]!);
  await userEvent.click(screen.getByRole("button", { name: /^Pôr na sacola/ }));

  expect(sacola.textContent).toBe("Sacola 1 unidade");
});

test("o rodapé avisa que não há vínculo com as marcas", () => {
  abrir();

  const rodape = screen.getByRole("contentinfo");
  expect(rodape.textContent).toContain("não tem vínculo com as marcas citadas");
});
