import { act, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { MENSAGEM_DE_DUVIDA, MENSAGEM_DE_REVENDA } from "../dominio/mensagem";
import { catalogo } from "../testes/catalogo";
import { Baloes } from "./Baloes";
import { ProvedorDoCatalogo } from "./contexto";

const irPara = (caminho: string) =>
  act(() => {
    window.history.pushState(null, "", caminho);
    window.dispatchEvent(new PopStateEvent("popstate"));
  });

afterEach(() => window.history.replaceState(null, "", "/"));

const abrir = () =>
  render(
    <ProvedorDoCatalogo catalogo={{ ...catalogo, whatsapp: "5511988887777" }}>
      <Baloes />
    </ProvedorDoCatalogo>,
  );
const balao = (name: string) =>
  within(screen.getByRole("navigation", { name: "Falar com a loja" })).getByRole<HTMLAnchorElement>(
    "link",
    { name },
  );
const whatsapp = () => balao("Falar com a loja no WhatsApp (abre em outra aba)");

test.each([
  ["/", MENSAGEM_DE_DUVIDA],
  ["/atacado", MENSAGEM_DE_REVENDA],
])("em %s o WhatsApp leva o número do catálogo e a mensagem da aba", (caminho, mensagem) => {
  abrir();
  irPara(caminho);

  const endereco = new URL(whatsapp().href);
  expect(endereco.origin + endereco.pathname).toBe("https://wa.me/5511988887777");
  expect(endereco.searchParams.get("text")).toBe(mensagem);
});

test("os dois abrem em outra aba, com desenho escondido do leitor de tela", () => {
  abrir();
  const instagram = balao("Instagram da HF Parfum, @hfparfum_1 (abre em outra aba)");
  expect(instagram.href).toBe("https://www.instagram.com/hfparfum_1/");

  for (const link of [instagram, whatsapp()]) {
    expect(link.target).toBe("_blank");
    expect(link.rel).toContain("noopener");
    expect(link.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  }
});
