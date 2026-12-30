import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { MENSAGEM_DE_DUVIDA, MENSAGEM_DE_REVENDA } from "../../modelo/mensagem";
import { catalogo } from "../../testes/catalogo";
import { Baloes } from "./Baloes";
import { ProvedorDoCatalogo } from "../controle/contexto";

const irPara = (caminho: string) =>
  act(() => {
    window.history.pushState(null, "", caminho);
    window.dispatchEvent(new PopStateEvent("popstate"));
  });

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});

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

test("saem da frente ao descer pela lista de perfumes e voltam ao subir ou no fim dela", () => {
  // os balões ficam de 580 a 632 px da tela, e a lista vai de 1000 a 3000 px da página
  vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockReturnValue(580);
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(52);
  const lista = document.body.appendChild(document.createElement("ul"));
  lista.className = "catalogo-lista";
  lista.getBoundingClientRect = () => new DOMRect(0, 1000 - window.scrollY, 390, 2000);
  abrir();
  const recolhidos = () =>
    screen.getByRole("navigation", { hidden: true }).className.includes("baloes-recolhidos");
  const rolarAte = (y: number) => {
    vi.stubGlobal("scrollY", y);
    fireEvent.scroll(window);
    return recolhidos();
  };

  expect(recolhidos()).toBe(false);
  expect(rolarAte(200)).toBe(false);
  expect(rolarAte(900)).toBe(true);
  // um tremor do dedo não muda o sentido
  expect(rolarAte(897)).toBe(true);
  expect(rolarAte(800)).toBe(false);
  expect(rolarAte(1500)).toBe(true);
  expect(rolarAte(2600)).toBe(false);
  lista.remove();
});
