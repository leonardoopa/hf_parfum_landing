import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

export const linha = async (valor: string) =>
  (await screen.findByRole("heading", { level: 2, name: valor })).closest("li")!;
export const naLinha = async (valor: string, name: string) =>
  userEvent.click(within(await linha(valor)).getByRole("button", { name }));
export const valores = () => {
  const lista = within(screen.getByRole("list", { name: "Vendas" }));
  return lista.queryAllByRole("heading").map((titulo) => titulo.textContent);
};
