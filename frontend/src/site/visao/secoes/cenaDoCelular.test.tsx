import { act, render, waitFor } from "@testing-library/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
// @ts-expect-error: os testes rodam no Node, e o projeto não instala os tipos dele
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { catalogo } from "../../../testes/catalogo";
import {
  gatilho,
  mudarAltura,
  parouDeObservar,
  quadros,
  rolarDevagar,
  saltarAte,
  simularRolagem,
} from "../../../testes/rolagemSimulada";
import { aproximar } from "../../../testes/telaSimulada";
import { ProvedorDoCatalogo } from "../../controle/contexto";
import { ComoFunciona } from "./ComoFunciona";

// o Vitest esvazia os CSS importados, e o estado inicial da cena está nestes dois
const ESTILO = ["TelasDoCelular", "SecaoPresa"]
  .map((nome) => readFileSync(`src/site/visao/secoes/${nome}.css`, "utf8"))
  .join("");

beforeEach(() => simularRolagem(ESTILO));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function montarSecao() {
  const montada = render(
    <ProvedorDoCatalogo catalogo={catalogo}>
      <ComoFunciona />
    </ProvedorDoCatalogo>,
  );
  await act(async () => aproximar(true));
  return montada;
}

async function montarCena() {
  const montada = await montarSecao();
  await waitFor(() => expect(gatilho().end).toBeGreaterThan(0));
  return montada;
}

function aparece(elemento: Element | null): boolean {
  if (!elemento || elemento.classList.contains("celular")) return true;
  const { opacity, display } = getComputedStyle(elemento);
  return opacity !== "0" && display !== "none" && aparece(elemento.parentElement);
}

/** O que se lê no vidro do celular, com um texto por elemento. */
function lido(): string[] {
  const folhas = [...document.querySelectorAll(".celular-vidro *")].filter(
    (elemento) => !elemento.children.length && elemento.textContent,
  );
  return folhas
    .filter((folha) => getComputedStyle(folha).visibility !== "hidden" && aparece(folha))
    .map((folha) => folha.textContent!);
}

function conferirBusca() {
  const nome = ["s", "a", "u", "v", "a", "g", "e"];
  expect(lido()).toEqual([
    ...nome,
    "HF05",
    "Sauvage Dior",
    "Fresco, versátil",
    "R$ 129,90",
    "R$ 49,90",
    "HF06",
  ]);
}

function conferirComecoDaSacola() {
  expect(lido()).toEqual([
    "Sacola",
    ...["HF05", "Sauvage Dior", "1 un.", "R$ 129,90"],
    ...["Faltam 9 para o preço de atacado", "1 perfume", "R$ 129,90"],
    "Enviar pelo WhatsApp",
  ]);
}

function conferirFimDaSacola() {
  expect(lido()).toEqual([
    "Sacola",
    ...["HF05", "Sauvage Dior", "2 un.", "R$ 259,80"],
    ...["HF22", "Scandal", "1 un.", "R$ 49,90"],
    ...["Faltam 7 para o preço de atacado", "3 perfumes", "R$ 309,70"],
    "Enviar pelo WhatsApp",
  ]);
}

function conferirConversa() {
  // o parágrafo tem trechos em negrito: na lista de folhas entram só eles
  expect(lido()).toEqual(["100 mL", "30 mL", "Total: R$ 309,70", "Mensagem"]);
}

const PARADAS = [
  [3, conferirBusca],
  [5, conferirComecoDaSacola],
  [6.6, conferirFimDaSacola],
  [10.5, conferirConversa],
] as const;

test("descer e voltar devagar mostra em cada passo a tela e os valores certos", async () => {
  await montarCena();

  let atual = 0;
  for (const [parte, conferir] of [...PARADAS, ...[...PARADAS].reverse()]) {
    await rolarDevagar(atual, parte);
    conferir();
    atual = parte;
  }
});

test.each(PARADAS)(
  "saltar para depois da seção e voltar à parte %d mostra os valores certos",
  async (parte, conferir) => {
    await montarCena();

    await saltarAte(14);
    await saltarAte(parte);
    conferir();
    await saltarAte(-3);
    await saltarAte(parte);

    conferir();
  },
);

test.each([
  ["das telas", 4.685, conferirBusca],
  ["dos valores", 5.305, conferirComecoDaSacola],
] as const)("parar no meio da troca %s não mostra as duas juntas", async (_, parte, conferir) => {
  await montarCena();

  await saltarAte(parte);

  conferir();
});

test.each([
  ["cresce, em Ver todos", 6000],
  ["encolhe, na busca", 500],
])("quando o catálogo acima %s, os passos continuam no lugar", async (_, acima) => {
  await montarCena();

  mudarAltura(acima);
  await quadros(3);

  for (const [parte, conferir] of PARADAS) {
    await saltarAte(parte);
    conferir();
  }
});

test("altura que muda aos poucos é medida uma vez, quando assenta", async () => {
  await montarCena();
  const medirDeNovo = vi.spyOn(gatilho(), "refresh");

  for (let i = 0; i < 8; i++) {
    mudarAltura();
    await quadros(1);
  }
  expect(medirDeNovo).not.toHaveBeenCalled();
  await quadros(3);

  expect(medirDeNovo).toHaveBeenCalledOnce();
});

test("sem ResizeObserver a cena funciona igual", async () => {
  vi.stubGlobal("ResizeObserver", undefined);
  await montarCena();

  await saltarAte(6.6);

  conferirFimDaSacola();
});

test("sair da página desfaz a cena e para de observar a altura", async () => {
  const { unmount } = await montarCena();
  mudarAltura();

  unmount();
  await quadros(3);

  expect(ScrollTrigger.getAll()).toEqual([]);
  expect(parouDeObservar).toHaveBeenCalledOnce();
});

test("cena que quebra no meio vira conteúdo comum, sem deixar estilo para trás", async () => {
  const registrar = vi.spyOn(console, "error").mockImplementation(() => {});
  const quebra = new Error("quebrou");
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor() {
        throw quebra;
      }
    },
  );

  const { container } = await montarSecao();
  await waitFor(() => expect(container.querySelector("[data-presa]")).toBeNull());

  expect(registrar).toHaveBeenCalledWith(expect.any(String), quebra);
  expect(ScrollTrigger.getAll()).toEqual([]);
  const mexidos = [...container.querySelectorAll(".como-passo, .celular")];
  expect(mexidos.filter((elemento) => elemento.getAttribute("style"))).toEqual([]);
});
