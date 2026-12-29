import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect } from "vitest";

export const botao = (name: string | RegExp) =>
  screen.getByRole<HTMLButtonElement>("button", { name });
export const tocar = (name: string | RegExp) => userEvent.click(botao(name));
export const campo = (name: string | RegExp) => screen.getByLabelText<HTMLInputElement>(name);
export const dialogo = async (name: string) => within(await screen.findByRole("dialog", { name }));
export const semFormulario = () => waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

export async function digitar(name: string, texto: string) {
  await userEvent.clear(campo(name));
  await userEvent.type(campo(name), texto);
}
