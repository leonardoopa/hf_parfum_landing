import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "vitest";
import { abrirPainel, fecharPainel } from "../../../testes/painel";
import { SENHA } from "../../../testes/rotasFalsas";
import { botao, campo, digitar, tocar } from "../../../testes/tela";

afterEach(fecharPainel);

const NOVA = "uma-senha-bem-nova";
const preco = (ml: number) => screen.findByLabelText<HTMLInputElement>(`Preço de ${ml} mL`);
const parte = (name: string) => within(screen.getByRole("form", { name }));

async function preencherSenhas(atual: string, nova: string, repetida = nova) {
  await screen.findByLabelText("Senha atual");
  const colar = (name: string, value: string) =>
    fireEvent.change(campo(name), { target: { value } });
  colar("Senha atual", atual);
  colar("Senha nova", nova);
  colar("Repita a senha nova", repetida);
  await tocar("Trocar senha");
}

test("preço padrão muda e avisa que vale para novos pedidos", async () => {
  const api = abrirPainel("/painel/ajustes");
  expect((await preco(100)).value).toBe("120");
  expect((await preco(30)).value).toBe("50");
  const formulario = parte("Preços");
  expect(formulario.getByText(/Vale só para pedidos novos/)).toBeTruthy();
  expect(formulario.getAllByText("De R$ 1 a R$ 100.000.")).toHaveLength(2);

  await digitar("Preço de 100 mL", "129,90");
  expect(formulario.getByText("Preço atual: R$ 120.")).toBeTruthy();
  await tocar("Salvar preços");

  expect(await formulario.findByText("Preços salvos. Valem para os pedidos novos.")).toBeTruthy();
  expect(api.enviados("PUT /precos")).toEqual([{ 100: 12990, 30: 5000 }]);
  expect((await preco(100)).value).toBe("129,90");
  expect(formulario.queryByText(/Preço atual/)).toBeNull();
  expect(sessionStorage).toHaveLength(0);
});

test("preço fora do limite é recusado no campo, antes de enviar", async () => {
  const api = abrirPainel("/painel/ajustes");
  await preco(30);
  await digitar("Preço de 30 mL", "0,50");
  await tocar("Salvar preços");

  expect(screen.getByText("Digite um preço de R$ 1 a R$ 100.000.")).toBeTruthy();
  expect(document.activeElement).toBe(campo("Preço de 30 mL"));
  expect(api.enviados("PUT /precos")).toEqual([]);

  await digitar("Preço de 30 mL", "55");
  api.falhar("PUT /precos", 422, "30");
  await tocar("Salvar preços");
  await waitFor(async () => expect((await preco(30)).getAttribute("aria-invalid")).toBe("true"));
});

test("preço digitado sobrevive a recarregar, e dá para voltar ao atual", async () => {
  const api = abrirPainel("/painel/ajustes");
  await preco(100);
  await digitar("Preço de 100 mL", "140");

  cleanup();
  abrirPainel("/painel/ajustes", api.banco);
  expect((await preco(100)).value).toBe("140");
  await tocar("Voltar aos preços atuais");

  expect((await preco(100)).value).toBe("120");
  expect(sessionStorage).toHaveLength(0);
});

test("o rascunho guarda só o preço digitado, e o outro acompanha o servidor", async () => {
  const api = abrirPainel("/painel/ajustes");
  await preco(100);
  await digitar("Preço de 100 mL", "140");

  cleanup();
  api.banco.precos = { ...api.banco.precos, 30: 6000 };
  abrirPainel("/painel/ajustes", api.banco);

  expect((await preco(100)).value).toBe("140");
  expect((await preco(30)).value).toBe("60");
});

test("voltar aos preços atuais tira o erro e não perde o foco", async () => {
  abrirPainel("/painel/ajustes");
  await preco(30);
  await digitar("Preço de 30 mL", "0,50");
  await tocar("Salvar preços");

  await tocar("Voltar aos preços atuais");

  expect((await preco(30)).value).toBe("50");
  expect((await preco(30)).getAttribute("aria-invalid")).toBe("false");
  expect(document.activeElement).toBe(botao("Salvar preços"));
  expect(sessionStorage).toHaveLength(0);
});

test("sem resposta ao abrir, os preços podem ser buscados de novo", async () => {
  abrirPainel("/painel/ajustes", {}, (api) => api.falhar("GET /perfumes", "sem rede"));

  await userEvent.click(await screen.findByRole("button", { name: "Tentar de novo" }));

  expect((await preco(100)).value).toBe("120");
});

test("trocar senha pede a atual e confirma a nova", async () => {
  const api = abrirPainel("/painel/ajustes");
  await preencherSenhas("", "curta", "outra");
  expect(screen.getByText("Digite a senha atual.")).toBeTruthy();
  expect(screen.getByText("Use de 10 a 200 caracteres.")).toBeTruthy();
  expect(document.activeElement).toBe(campo("Senha atual"));

  await preencherSenhas(SENHA, NOVA, "uma-senha-bem-nov");
  expect(screen.getByText("As duas senhas novas não são iguais.")).toBeTruthy();
  expect(document.activeElement).toBe(campo("Repita a senha nova"));
  expect(api.enviados("POST /senha")).toEqual([]);

  await preencherSenhas("senha-errada", NOVA);
  expect(await screen.findByText("A senha atual não confere.")).toBeTruthy();
  expect(document.activeElement).toBe(campo("Senha atual"));

  await preencherSenhas(SENHA, NOVA);
  const pronto = "Senha trocada. Nos outros aparelhos, entre de novo.";
  expect(await screen.findByText(pronto)).toBeTruthy();
  expect(api.banco.senha).toBe(NOVA);
  expect(campo("Senha atual").value).toBe("");
  expect(campo("Senha nova").value).toBe("");
});

test("limite de tentativas da senha é explicado", async () => {
  abrirPainel("/painel/ajustes", { erros: 10 });
  await preencherSenhas(SENHA, NOVA);

  const frase = "Muitas tentativas. Espere 15 minutos e tente de novo.";
  expect(await screen.findByText(frase)).toBeTruthy();
});

test("a senha digitada nunca é guardada no navegador", async () => {
  const api = abrirPainel("/painel/ajustes");
  api.falhar("POST /senha", "sem rede");
  await preencherSenhas(SENHA, NOVA);
  await screen.findByText(/Não houve resposta/);

  expect(campo("Senha nova").type).toBe("password");
  await tocar("Mostrar senhas");
  expect(campo("Senha nova").type).toBe("text");
  expect(sessionStorage).toHaveLength(0);
  expect(localStorage).toHaveLength(0);
});

test("sair encerra a sessão e apaga os rascunhos", async () => {
  const api = abrirPainel("/painel/ajustes");
  await preco(100);
  await digitar("Preço de 100 mL", "140");
  expect(sessionStorage).toHaveLength(1);
  const conteudo = within(screen.getByRole("main"));

  await userEvent.click(conteudo.getByRole("button", { name: "Sair" }));

  expect(await screen.findByLabelText("Senha")).toBeTruthy();
  expect(botao("Entrar")).toBeTruthy();
  expect(api.banco.dentro).toBe(false);
  expect(sessionStorage).toHaveLength(0);
});
