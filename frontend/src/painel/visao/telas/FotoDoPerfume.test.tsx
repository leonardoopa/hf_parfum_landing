import { cleanup, fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { abrirPainel, fecharPainel } from "../../../testes/painel";
import { campo, dialogo, semFormulario, tocar } from "../../../testes/tela";
import { abrir, doBanco, editar, linha, preencherNovo } from "../../../testes/telaDePerfumes";

beforeEach(() => {
  // o jsdom não cria endereços de prévia
  URL.createObjectURL = vi.fn((arquivo: File) => `blob:${arquivo.name}`) as never;
  URL.revokeObjectURL = vi.fn();
});
afterEach(fecharPainel);

const foto = (nome = "frasco.png", type = "image/png", bytes = 3) =>
  new File([new Uint8Array(bytes)], nome, { type });
const escolherFoto = (arquivo: File) =>
  userEvent.upload(campo(/^Foto do perfume original/), arquivo, { applyAccept: false });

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

test("recarregar depois de a foto falhar não oferece incluir de novo o que já foi salvo", async () => {
  const api = abrir();
  await preencherNovo("HF54");
  await escolherFoto(foto());
  api.falhar("PUT /perfumes/HF54/foto", 422);
  await tocar("Salvar perfume");
  await screen.findByText(/O resto já foi salvo/);

  cleanup();
  abrirPainel("/painel/perfumes", api.banco);

  await linha("HF54");
  await dialogo("Novo perfume");
  expect(campo("Código").value).toBe("");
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
