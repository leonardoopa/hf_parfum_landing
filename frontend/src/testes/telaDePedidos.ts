import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { itensDePedido, novoPedido } from "./exemplos";

export const varejo = novoPedido();
export const atacado = novoPedido({
  id: 2,
  codigo: "M3XQ",
  criado_em: "2026-12-29T02:05:00Z",
  itens: itensDePedido([
    { codigo: "HF22", ml: 30, qtd: 8 },
    { codigo: "HF05", ml: 100, qtd: 4 },
  ]),
});

export const botao = (name: string | RegExp) =>
  screen.getByRole<HTMLButtonElement>("button", { name });
export const tocar = (name: string | RegExp) => userEvent.click(botao(name));
export const pedido = async (codigo: string) =>
  (await screen.findByRole("heading", { name: codigo })).closest("li")!;
export const noPedido = async (codigo: string, name: string) =>
  within(await pedido(codigo)).getByRole<HTMLButtonElement>("button", { name });
export const folha = () => screen.findByRole("dialog", { name: "Conferir venda" });
export const campo = (name: string) => screen.getByLabelText<HTMLInputElement>(name);

export async function conferir(codigo: string) {
  await userEvent.click(await noPedido(codigo, "Vendido"));
  await folha();
}

export async function digitar(name: string, texto: string) {
  await userEvent.clear(campo(name));
  await userEvent.type(campo(name), texto);
}
