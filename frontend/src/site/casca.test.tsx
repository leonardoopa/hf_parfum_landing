import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import casca from "../../index.html?raw";
import { reais } from "../dominio/dinheiro";
import { catalogo } from "../testes/catalogo";
import { Cabecalho } from "./Cabecalho";
import { ProvedorDoCatalogo } from "./contexto";

/** Classe, destino e texto de cada controle, na ordem. */
function esqueleto(elemento: Element) {
  return [...elemento.querySelectorAll("a, button")].map((peca) => [
    peca.className,
    peca.getAttribute("href"),
    peca.textContent?.replace(/\s+/g, " ").trim(),
  ]);
}

test("a casca do index.html repete o cabeçalho e traz a abertura", () => {
  render(
    <ProvedorDoCatalogo catalogo={catalogo}>
      <Cabecalho />
    </ProvedorDoCatalogo>,
  );
  const pagina = new DOMParser().parseFromString(casca, "text/html");
  const daCasca = pagina.querySelector("#root > header")!;
  const daPagina = screen.getByRole("banner");
  daPagina.querySelector("dialog")?.remove();

  expect(daCasca.className).toBe(daPagina.className);
  expect(daCasca.querySelector("nav")?.className).toBe(daPagina.querySelector("nav")?.className);
  expect(esqueleto(daCasca)).toEqual(esqueleto(daPagina));
  expect(pagina.querySelector("h1")?.textContent).toBe(
    "Perfumes inspirados nos importados que você já conhece.",
  );
  expect(pagina.querySelector(".abertura-acao")?.getAttribute("href")).toBe("#perfumes");
});

// O servidor lê estas marcas para adaptar a casca a cada rota e aos preços do banco.
test("a casca tem as marcas que o servidor procura", () => {
  const abertura = /<!--abertura-->([^]*)<!--\/abertura-->/.exec(casca)![1]!;

  expect(abertura.trim()).toMatch(/^<section class="abertura">[^]*<\/section>$/);
  expect(abertura).toContain(`<span data-total>${catalogo.perfumes.length}</span>`);
  expect(abertura).toContain(`<span data-preco="100">${reais(catalogo.precos[100])}</span>`);
  expect(abertura).toContain(`<span data-preco="30">${reais(catalogo.precos[30])}</span>`);
  expect(casca).toContain('<a href="/" class="segmento" data-rota="/" aria-current="page">');
  expect(casca).toContain('<a href="/atacado" class="segmento" data-rota="/atacado">');
  expect(casca.match(/aria-current/g)).toHaveLength(1);
});
