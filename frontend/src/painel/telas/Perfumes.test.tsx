import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { ApiFalsa } from "../../testes/apiFalsa";
import { perfumes } from "../../testes/catalogo";
import { abrirPainel, fecharPainel } from "../../testes/painel";
import { SENHA } from "../../testes/rotasFalsas";
import { botao, campo, dialogo, digitar, tocar } from "../../testes/tela";
import type { PerfumePainel } from "../api";

beforeEach(() => {
  // o jsdom não cria endereços de prévia
  URL.createObjectURL = vi.fn((arquivo: File) => `blob:${arquivo.name}`) as never;
  URL.revokeObjectURL = vi.fn();
});
afterEach(fecharPainel);

const comEstado = (mudancas: Record<string, Partial<PerfumePainel>>) =>
  perfumes.map((p) => ({ ...p, oculto: false, usado: false, ...mudancas[p.codigo] }));

const abrir = (mudancas: Record<string, Partial<PerfumePainel>> = {}) =>
  abrirPainel("/painel/perfumes", { perfumes: comEstado(mudancas) });
const linha = async (codigo: string) =>
  (await screen.findByRole("heading", { name: new RegExp(`^${codigo} `) })).closest("li")!;
const chave = (name: string) => screen.getByRole("switch", { name });
const ligada = (name: string) => chave(name).getAttribute("aria-checked");
const editar = async (codigo: string) => {
  await linha(codigo);
  await tocar(`Editar ${codigo}`);
  return dialogo("Editar perfume");
};
const semFormulario = () => waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
const doBanco = (api: ApiFalsa, codigo: string) =>
  api.banco.perfumes.find((p) => p.codigo === codigo);
const foto = (nome = "frasco.png", type = "image/png", bytes = 3) =>
  new File([new Uint8Array(bytes)], nome, { type });
const escolherFoto = (arquivo: File) =>
  userEvent.upload(campo(/^Foto do perfume original/), arquivo, { applyAccept: false });

async function preencherNovo(codigo: string) {
  await screen.findByRole("heading", { level: 1, name: "Perfumes" });
  await tocar("Novo perfume");
  await dialogo("Novo perfume");
  await digitar("Código", codigo);
  await digitar("Perfume original", "Ombré Leather");
  await digitar("Características", "Couro, floral");
  await tocar("Masculino");
}

test("lista os perfumes, e a busca é a mesma do site", async () => {
  abrir({ HF22: { oculto: true } });
  expect((await linha("HF22")).textContent).toContain("Oculto");
  expect((await linha("HF21")).textContent).not.toContain("Oculto");
  expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(52);

  await userEvent.type(campo("Procurar perfume"), "sauvaje");
  expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
    "HF05 Sauvage Dior",
    "HF06 Sauvage Elixir",
  ]);

  await digitar("Procurar perfume", "xyzw");
  expect(screen.getByText("Nenhum perfume com esse nome ou código.")).toBeTruthy();
});

test("esgotado por tamanho e oculto", async () => {
  const api = abrir({ HF05: { notas: "Fresco", genero: "m" } });
  await linha("HF05");
  expect(ligada("HF05 30 mL esgotado")).toBe("false");
  const soltar = api.segurar("PUT /perfumes/HF05");

  await userEvent.click(chave("HF05 30 mL esgotado"));
  // muda na hora, e espera a resposta antes de aceitar outra mudança
  expect(ligada("HF05 30 mL esgotado")).toBe("true");
  await userEvent.click(chave("HF05 100 mL esgotado"));
  await act(async () => soltar());
  await waitFor(() => expect(doBanco(api, "HF05")?.esgotado).toEqual([30]));
  expect(api.enviados("PUT /perfumes/HF05")).toEqual([
    { ref: "Sauvage Dior", notas: "Fresco", genero: "m", esgotado: [30], oculto: false },
  ]);

  await userEvent.click(chave("HF05 100 mL esgotado"));
  await waitFor(() => expect(doBanco(api, "HF05")?.esgotado).toEqual([30, 100]));
  await userEvent.click(chave("HF05 30 mL esgotado"));
  await waitFor(() => expect(doBanco(api, "HF05")?.esgotado).toEqual([100]));

  await editar("HF05");
  await userEvent.click(chave("Oculto no site"));
  await tocar("Salvar perfume");
  await semFormulario();
  expect((await linha("HF05")).textContent).toContain("Oculto");
  expect(doBanco(api, "HF05")).toMatchObject({ oculto: true, esgotado: [100] });
});

test("falha ao marcar esgotado volta a chave e explica na linha", async () => {
  const api = abrir();
  await linha("HF05");
  api.falhar("PUT /perfumes/HF05", "sem rede");

  await userEvent.click(chave("HF05 100 mL esgotado"));

  const aviso = await within(await linha("HF05")).findByRole("alert");
  expect(aviso.textContent).toContain("Não houve resposta");
  expect(ligada("HF05 100 mL esgotado")).toBe("false");
});

test("perfume novo entra na lista, com o código em maiúsculas", async () => {
  const api = abrir();
  await preencherNovo("hf54");
  await tocar("Salvar perfume");

  expect((await linha("HF54")).textContent).toContain("Ombré Leather");
  expect(await screen.findByText("Perfume HF54 incluído.")).toBeTruthy();
  expect(api.enviados("POST /perfumes")).toEqual([
    { codigo: "HF54", ref: "Ombré Leather", notas: "Couro, floral", genero: "m" },
  ]);
  expect(sessionStorage).toHaveLength(0);
});

test("código repetido mostra o erro no campo", async () => {
  const api = abrir();
  await preencherNovo("HF05");

  await tocar("Salvar perfume");

  expect(await screen.findByText("Já existe um perfume com este código.")).toBeTruthy();
  expect(campo("Código").getAttribute("aria-invalid")).toBe("true");
  expect(document.activeElement).toBe(campo("Código"));
  expect(campo("Perfume original").value).toBe("Ombré Leather");
  await digitar("Código", "HF55");
  expect(campo("Código").getAttribute("aria-invalid")).toBe("false");
  await tocar("Salvar perfume");
  await linha("HF55");
  expect(api.banco.perfumes).toHaveLength(53);
});

test("mostra os limites antes, e o que falta em cada campo", async () => {
  const api = abrir();
  await screen.findByRole("heading", { level: 1, name: "Perfumes" });
  await tocar("Novo perfume");
  const formulario = await dialogo("Novo perfume");
  expect(formulario.getByText("Até 60 caracteres.")).toBeTruthy();
  expect(formulario.getByText("Até 80 caracteres.")).toBeTruthy();
  expect(formulario.getByText("JPEG, PNG ou WebP, até 8 MB.")).toBeTruthy();
  expect(campo("Perfume original").maxLength).toBe(60);
  expect(campo("Características").maxLength).toBe(80);

  await digitar("Código", "54");
  await tocar("Salvar perfume");

  expect(formulario.getByText("Use HF e de 2 a 4 números, como HF54.")).toBeTruthy();
  expect(formulario.getByText("Escreva o nome do perfume original.")).toBeTruthy();
  expect(formulario.getByText("Escreva as características.")).toBeTruthy();
  expect(formulario.getByText("Escolha masculino ou feminino.")).toBeTruthy();
  expect(api.enviados("POST /perfumes")).toEqual([]);
});

test("recusa do servidor aparece no campo", async () => {
  const api = abrir();
  await editar("HF05");
  api.falhar("PUT /perfumes/HF05", 422, "ref");

  await tocar("Salvar perfume");

  await waitFor(() => expect(document.activeElement).toBe(campo("Perfume original")));
  expect(campo("Perfume original").getAttribute("aria-invalid")).toBe("true");
});

test("perfume com venda só pode ser ocultado, e a tela diz por quê", async () => {
  const api = abrir({ HF05: { usado: true } });
  const formulario = await editar("HF05");

  expect(formulario.queryByRole("button", { name: /Apagar/ })).toBeNull();
  const motivo = "Este perfume tem pedidos ou vendas, então não pode ser apagado.";
  expect(formulario.getByText(new RegExp(motivo))).toBeTruthy();
  await tocar("Ocultar em vez de apagar");
  expect(ligada("Oculto no site")).toBe("true");
  await tocar("Salvar perfume");

  await semFormulario();
  expect(doBanco(api, "HF05")?.oculto).toBe(true);
});

test("perfume sem venda é apagado depois de confirmar", async () => {
  const api = abrir();
  await editar("HF53");
  await tocar("Apagar perfume");
  await tocar("Cancelar");
  expect(api.enviados("DELETE /perfumes/HF53")).toEqual([]);

  await tocar("Apagar perfume");
  await tocar("Apagar HF53");

  await semFormulario();
  expect(await screen.findByText("Perfume HF53 apagado.")).toBeTruthy();
  expect(screen.queryByRole("heading", { name: /^HF53 / })).toBeNull();
  expect(doBanco(api, "HF53")).toBeUndefined();
});

test("se o perfume ganhou um pedido agora há pouco, a recusa vira a oferta de ocultar", async () => {
  const api = abrir();
  await editar("HF53");
  api.banco.perfumes = comEstado({ HF53: { usado: true } });

  await tocar("Apagar perfume");
  await tocar("Apagar HF53");

  expect(await screen.findByRole("button", { name: "Ocultar em vez de apagar" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: /Apagar/ })).toBeNull();
});

test("troca de foto mostra prévia e erro de formato", async () => {
  const api = abrir({ HF05: { foto: "/fotos/HF05-1a2b.webp" } });
  const formulario = await editar("HF05");
  expect(formulario.getByAltText("Foto atual").getAttribute("src")).toBe("/fotos/HF05-1a2b.webp");

  await escolherFoto(foto("tabela.pdf", "application/pdf"));
  expect(formulario.getByText("Envie uma foto em JPEG, PNG ou WebP.")).toBeTruthy();
  await escolherFoto(foto("grande.png", "image/png", 8 * 1024 * 1024 + 1));
  expect(formulario.getByText("Esta foto é grande demais. O máximo é 8 MB.")).toBeTruthy();
  expect(formulario.getByAltText("Foto atual")).toBeTruthy();

  await escolherFoto(foto());
  const previa = formulario.getByAltText("Prévia da foto escolhida");
  expect(previa.getAttribute("src")).toBe("blob:frasco.png");
  expect(formulario.queryByText(/grande demais/)).toBeNull();
  expect(api.enviados("PUT /perfumes/HF05/foto")).toEqual([]);
  await tocar("Salvar perfume");

  await semFormulario();
  expect(doBanco(api, "HF05")?.foto).toBe("/fotos/HF05-3.webp");
  expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:frasco.png");
});

test("arquivo que o navegador não consegue mostrar é recusado antes de enviar", async () => {
  const api = abrir();
  const formulario = await editar("HF05");
  await escolherFoto(foto("texto.jpg", "image/jpeg"));

  fireEvent.error(formulario.getByAltText("Prévia da foto escolhida"));

  expect(formulario.getByText("Envie uma foto em JPEG, PNG ou WebP.")).toBeTruthy();
  expect(formulario.getByText("Sem foto")).toBeTruthy();
  await tocar("Salvar perfume");
  await semFormulario();
  expect(api.enviados("PUT /perfumes/HF05/foto")).toEqual([]);
});

test.each([413, 422, 409])("foto recusada com %i explica no campo da foto", async (status) => {
  const api = abrir();
  const formulario = await editar("HF05");
  api.falhar("PUT /perfumes/HF05/foto", status);
  await escolherFoto(foto());

  await tocar("Salvar perfume");

  const frase = "Não foi possível concluir. Tente de novo. O resto já foi salvo.";
  expect(await formulario.findByText(frase)).toBeTruthy();
  expect(document.activeElement).toBe(campo(/^Foto do perfume original/));
  await tocar("Salvar perfume");
  await semFormulario();
  expect(doBanco(api, "HF05")?.foto).toBe("/fotos/HF05-3.webp");
});

test("perfume novo cuja foto falhou não é incluído de novo", async () => {
  const api = abrir();
  await preencherNovo("HF54");
  await escolherFoto(foto());
  api.falhar("PUT /perfumes/HF54/foto", 422);
  await tocar("Salvar perfume");
  await screen.findByText(/O resto já foi salvo/);

  await tocar("Salvar perfume");

  await semFormulario();
  expect(api.enviados("POST /perfumes")).toHaveLength(1);
  expect(api.enviados("PUT /perfumes/HF54")).toHaveLength(1);
  expect(doBanco(api, "HF54")?.foto).toBe("/fotos/HF54-3.webp");
});

test("tira a foto", async () => {
  const api = abrir({ HF05: { foto: "/fotos/HF05-1a2b.webp" } });
  const formulario = await editar("HF05");

  await tocar("Tirar foto");
  expect(formulario.getByText("Sem foto")).toBeTruthy();
  expect(document.activeElement).toBe(campo(/^Foto do perfume original/));
  await tocar("Salvar perfume");

  await semFormulario();
  expect(doBanco(api, "HF05")?.foto).toBeNull();
});

test("sessão vencida e recarregar a página não perdem o que foi digitado", async () => {
  const api = abrir();
  await editar("HF05");
  await digitar("Características", "Fresco, para o dia");
  api.banco.dentro = false;
  await tocar("Salvar perfume");
  await userEvent.type(await screen.findByLabelText("Senha"), SENHA);
  await tocar("Entrar");
  await dialogo("Editar perfume");
  expect(campo("Características").value).toBe("Fresco, para o dia");

  cleanup();
  abrirPainel("/painel/perfumes", api.banco);
  await dialogo("Editar perfume");
  expect(campo("Características").value).toBe("Fresco, para o dia");

  await tocar("Fechar");
  expect(sessionStorage).toHaveLength(0);
  await editar("HF05");
  expect(campo("Características").value).toBe("Fresco, versátil");
  expect(botao("Salvar perfume")).toBeTruthy();
});
