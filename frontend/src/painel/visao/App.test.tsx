import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "vitest";
import { abrirPainel, fecharPainel } from "../../testes/painel";
import { SENHA } from "../../testes/rotasFalsas";

afterEach(fecharPainel);

const campoDaSenha = () => screen.findByLabelText<HTMLInputElement>("Senha");
const botao = (name: string) => screen.getByRole<HTMLButtonElement>("button", { name });

async function entrarCom(senha: string) {
  const campo = await campoDaSenha();
  await userEvent.clear(campo);
  await userEvent.type(campo, senha);
  await userEvent.click(botao("Entrar"));
}

test("sem sessão pede a senha, e com a certa abre o resumo", async () => {
  abrirPainel("/painel", { dentro: false });

  await entrarCom(SENHA);

  expect(await screen.findByRole("heading", { level: 1, name: "Resumo" })).toBeTruthy();
  expect(screen.queryByLabelText("Senha")).toBeNull();
});

test("senha errada e limite têm mensagens próprias", async () => {
  const api = abrirPainel("/painel", { dentro: false });

  await entrarCom("errada");
  expect((await screen.findByRole("alert")).textContent).toBe(
    "Senha errada. Confira e tente de novo.",
  );
  expect((await campoDaSenha()).value).toBe("errada");
  expect(document.activeElement).toBe(await campoDaSenha());

  api.banco.erros = 10;
  await entrarCom("errada de novo");
  await waitFor(() =>
    expect(screen.getByRole("alert").textContent).toBe(
      "Foram muitas tentativas. Espere 15 minutos e tente de novo.",
    ),
  );
});

test("a senha pode ser mostrada para conferir no celular", async () => {
  abrirPainel("/painel", { dentro: false });
  const campo = await campoDaSenha();
  expect(campo.type).toBe("password");

  await userEvent.click(botao("Mostrar senha"));

  expect(campo.type).toBe("text");
  expect(botao("Mostrar senha").getAttribute("aria-pressed")).toBe("true");
});

test("sem resposta ao abrir, oferece tentar de novo", async () => {
  abrirPainel("/painel", {}, (api) => api.falhar("GET /eu", "sem rede"));

  await userEvent.click(await screen.findByRole("button", { name: "Tentar de novo" }));

  expect(await screen.findByRole("heading", { level: 1, name: "Resumo" })).toBeTruthy();
});

test("a navegação mostra as cinco telas e marca a atual", async () => {
  abrirPainel("/painel");
  await screen.findByRole("heading", { level: 1, name: "Resumo" });
  const nav = screen.getByRole("navigation", { name: "Painel" });
  const links = [...nav.querySelectorAll("a")];
  expect(links.map((a) => a.textContent)).toEqual([
    "Resumo",
    "Pedidos",
    "Vendas",
    "Perfumes",
    "Ajustes",
  ]);

  await userEvent.click(screen.getByRole("link", { name: "Pedidos" }));

  expect(await screen.findByRole("heading", { level: 1, name: "Pedidos" })).toBeTruthy();
  expect(window.location.pathname).toBe("/painel/pedidos");
  expect(nav.querySelector("[aria-current=page]")?.textContent).toBe("Pedidos");
  expect(document.title).toBe("Pedidos, Painel HF Parfum");
  expect(document.activeElement).toBe(screen.getByRole("main"));

  await act(async () => {
    const voltou = new Promise((ok) => window.addEventListener("popstate", ok, { once: true }));
    window.history.back();
    await voltou;
  });
  expect(await screen.findByRole("heading", { level: 1, name: "Resumo" })).toBeTruthy();
});

test("sair encerra a sessão, e falha ao sair é avisada", async () => {
  const api = abrirPainel("/painel");
  await screen.findByRole("heading", { level: 1, name: "Resumo" });
  api.falhar("POST /sair");

  await userEvent.click(botao("Sair"));
  expect((await screen.findByRole("alert")).textContent).toContain("Não foi possível concluir");
  await userEvent.click(botao("Sair"));

  expect(await campoDaSenha()).toBeTruthy();
  expect(screen.queryByRole("status")).toBeNull();
  expect(api.banco.dentro).toBe(false);
});
