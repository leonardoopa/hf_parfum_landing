import { screen } from "@testing-library/react";
import type { PerfumePainel } from "../painel/modelo/tipos";
import type { ApiFalsa } from "./apiFalsa";
import { perfumes } from "./catalogo";
import { abrirPainel } from "./painel";
import { dialogo, digitar, tocar } from "./tela";

type Mudancas = Record<string, Partial<PerfumePainel>>;

export const comEstado = (mudancas: Mudancas) =>
  perfumes.map((p) => ({ ...p, oculto: false, usado: false, ...mudancas[p.codigo] }));
export const abrir = (mudancas: Mudancas = {}) =>
  abrirPainel("/painel/perfumes", { perfumes: comEstado(mudancas) });
export const doBanco = (api: ApiFalsa, codigo: string) =>
  api.banco.perfumes.find((p) => p.codigo === codigo);

export const linha = async (codigo: string) =>
  (await screen.findByRole("heading", { name: new RegExp(`^${codigo} `) })).closest("li")!;

export async function editar(codigo: string) {
  await linha(codigo);
  await tocar(`Editar ${codigo}`);
  return dialogo("Editar perfume");
}

export async function preencherNovo(codigo: string) {
  await screen.findByRole("heading", { level: 1, name: "Perfumes" });
  await tocar("Novo perfume");
  await dialogo("Novo perfume");
  await digitar("Código", codigo);
  await digitar("Perfume original", "Ombré Leather");
  await digitar("Características", "Couro, floral");
  await tocar("Masculino");
}
