import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import "../../../testes/dialogo";
import { Folha } from "./Folha";

const original = HTMLDialogElement.prototype.close;

// no navegador, "close" chega depois, em outra tarefa
beforeEach(() => {
  HTMLDialogElement.prototype.close = function () {
    if (!this.open) return;
    this.open = false;
    setTimeout(() => this.dispatchEvent(new Event("close")));
  };
});
afterEach(() => {
  HTMLDialogElement.prototype.close = original;
});

const tarefas = () => act(async () => void (await new Promise((pronto) => setTimeout(pronto, 5))));

const folha = (aoFechar: () => void, ocupada = false) => (
  <Folha titulo="Conferir venda" aoFechar={aoFechar} ocupada={ocupada} rodape={null}>
    conteúdo
  </Folha>
);

test("um 'close' atrasado de antes de reabrir não fecha a folha", async () => {
  const aoFechar = vi.fn();
  render(folha(aoFechar), { reactStrictMode: true });
  await tarefas();

  expect(aoFechar).not.toHaveBeenCalled();
  expect(screen.getByRole<HTMLDialogElement>("dialog").open).toBe(true);
  expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Conferir venda" }));
});

test("fecha pelo botão e pelo teclado", async () => {
  const aoFechar = vi.fn();
  render(folha(aoFechar));

  await userEvent.click(screen.getByRole("button", { name: "Fechar" }));
  expect(aoFechar).toHaveBeenCalledOnce();
  screen.getByRole<HTMLDialogElement>("dialog").close();
  await tarefas();
  expect(aoFechar).toHaveBeenCalledTimes(2);
});

// o Chrome fecha na segunda vez seguida, mesmo com "cancel" impedido
test("ocupada, continua aberta mesmo que o navegador feche", async () => {
  const aoFechar = vi.fn();
  const { rerender } = render(folha(aoFechar, true));
  const dialogo = screen.getByRole<HTMLDialogElement>("dialog");
  expect(dialogo.getAttribute("closedby")).toBe("none");

  dialogo.close();
  await tarefas();
  expect(dialogo.open).toBe(true);
  expect(aoFechar).not.toHaveBeenCalled();

  rerender(folha(aoFechar));
  dialogo.close();
  await tarefas();
  expect(aoFechar).toHaveBeenCalledOnce();
});
