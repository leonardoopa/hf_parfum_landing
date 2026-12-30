import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import casca from "../../../../index.html?raw";
import { catalogo } from "../../../testes/catalogo";
import type { Catalogo } from "../../../modelo/tipos";
import { ProvedorDoCatalogo } from "../../controle/contexto";
import { Abertura } from "./Abertura";
import type { OpcoesDaCena } from "./cena/iniciar";

const cena = { pausar: vi.fn(), continuar: vi.fn(), quadro: vi.fn(), encerrar: vi.fn() };
const iniciarCena = vi.fn((canvas: HTMLCanvasElement, opcoes: OpcoesDaCena) => {
  void canvas;
  void opcoes;
  return cena;
});
vi.mock("./cena/iniciar", () => ({
  iniciarCena: (canvas: HTMLCanvasElement, opcoes: OpcoesDaCena) => iniciarCena(canvas, opcoes),
}));

let mudarMovimento = () => {};

function prepararNavegador({ movimento = true, webgl = true } = {}) {
  const consulta = {
    matches: movimento,
    addEventListener: (_: string, avisar: () => void) => {
      mudarMovimento = avisar;
    },
    removeEventListener: () => {},
  };
  vi.stubGlobal("matchMedia", () => consulta);
  vi.stubGlobal("WebGL2RenderingContext", class {});
  const contexto = webgl ? { getExtension: () => null } : null;
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(contexto as never);
  return consulta;
}

beforeEach(() => {
  vi.clearAllMocks();
  prepararNavegador();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function abrir(dados: Catalogo = catalogo) {
  const pagina = render(
    <ProvedorDoCatalogo catalogo={dados}>
      <Abertura />
      <section aria-label="Catálogo">
        <input aria-label="Buscar" />
      </section>
    </ProvedorDoCatalogo>,
  );
  return { ...pagina, secao: pagina.container.querySelector(".abertura")! };
}

async function abrirComCena() {
  const pagina = abrir();
  await waitFor(() => expect(iniciarCena).toHaveBeenCalledOnce());
  const opcoes = iniciarCena.mock.calls[0]![1];
  act(() => opcoes.aoRolar(0));
  return { ...pagina, opcoes };
}

const esperarCarga = () => act(() => new Promise((pronto) => setTimeout(pronto, 60)));

test("título, contagem e preços do catálogo, e o botão leva aos perfumes", () => {
  abrir({ ...catalogo, perfumes: catalogo.perfumes.slice(0, 7), precos: { 100: 13550, 30: 6000 } });

  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
    "Perfumes inspirados nos importados que você já conhece.",
  );
  expect(
    screen.getByText("São 7 cheiros em frasco HF. 100 mL por R$ 135,50, 30 mL por R$ 60."),
  ).toBeTruthy();
  expect(screen.getByText("+50 mil clientes atendidos.")).toBeTruthy();
  expect(screen.getByRole("link", { name: "Ver os perfumes" }).getAttribute("href")).toBe(
    "#perfumes",
  );
});

test("a abertura estática do index.html é igual à da página", () => {
  const { secao } = abrir();
  const estatica = new DOMParser().parseFromString(casca, "text/html").querySelector(".abertura")!;
  const pecas = (raiz: Element) =>
    [...raiz.querySelectorAll(".abertura-texto > *")].map((peca) => [
      peca.tagName,
      peca.className,
      peca.getAttribute("href"),
      peca.textContent?.replace(/\s+/g, " ").trim(),
    ]);

  expect(pecas(secao)).toEqual(pecas(estatica));
  expect(pecas(secao)).toHaveLength(4);
});

test("mostra a imagem parada antes da cena e sem WebGL", async () => {
  prepararNavegador({ webgl: false });
  const semWebGL = abrir();
  await esperarCarga();
  expect(semWebGL.secao.className).toBe("abertura abertura-parada");
  expect(semWebGL.container.querySelector("canvas")).toBeNull();
  expect(iniciarCena).not.toHaveBeenCalled();
  semWebGL.unmount();

  prepararNavegador();
  const comWebGL = abrir();
  expect(comWebGL.secao.className).toBe("abertura abertura-carregando");
  await waitFor(() => expect(iniciarCena).toHaveBeenCalledOnce());
  expect(comWebGL.secao.className).toBe("abertura abertura-carregando");
  act(() => iniciarCena.mock.calls[0]![1].aoRolar(0));
  expect(comWebGL.secao.className).toBe("abertura abertura-viva");
});

test("movimento reduzido não carrega a cena nem cobre a tela", async () => {
  prepararNavegador({ movimento: false });
  const { container, secao } = abrir();
  await esperarCarga();

  expect(iniciarCena).not.toHaveBeenCalled();
  expect(container.querySelector("canvas")).toBeNull();
  expect(secao.className).toBe("abertura abertura-parada");
  expect(screen.queryByRole("button")).toBeNull();
});

test("pedir menos movimento com a cena aberta a encerra e devolve o texto", async () => {
  const consulta = prepararNavegador();
  const { container, secao, opcoes } = await abrirComCena();
  act(() => opcoes.aoRolar(0.8));

  consulta.matches = false;
  act(() => mudarMovimento());

  expect(cena.encerrar).toHaveBeenCalledOnce();
  expect(container.querySelector("canvas")).toBeNull();
  expect((secao as HTMLElement).style.getPropertyValue("--visao")).toBe("1");
});

test("falha com o leitor no catálogo guarda a altura até ele voltar ao topo", async () => {
  const { container, secao, opcoes } = await abrirComCena();
  vi.stubGlobal("scrollY", 1500);
  act(() => opcoes.aoFalhar?.());
  await esperarCarga();
  expect(secao.className).toBe("abertura abertura-apagada");
  expect(container.querySelector("canvas")).toBeNull();
  expect(screen.queryByRole("button")).toBeNull();

  act(() => window.dispatchEvent(new Event("scroll")));
  expect(secao.className).toBe("abertura abertura-apagada");

  vi.stubGlobal("scrollY", 0);
  act(() => window.dispatchEvent(new Event("scroll")));
  expect(secao.className).toBe("abertura abertura-parada");
});

test("falha ao iniciar ou contexto perdido voltam à imagem parada", async () => {
  iniciarCena.mockImplementationOnce(() => {
    throw new Error("sem contexto");
  });
  const quebrada = abrir();
  await waitFor(() => expect(quebrada.secao.className).toBe("abertura abertura-parada"));
  quebrada.unmount();
  iniciarCena.mockClear();

  const { container, secao, opcoes } = await abrirComCena();
  act(() => opcoes.aoFalhar?.());
  await waitFor(() => expect(secao.className).toBe("abertura abertura-parada"));
  expect(container.querySelector("canvas")).toBeNull();
  expect(cena.encerrar).toHaveBeenCalledOnce();
});

test("Pausar e Continuar", async () => {
  await abrirComCena();

  await userEvent.click(screen.getByRole("button", { name: "Pausar o spray" }));
  expect(cena.pausar).toHaveBeenCalledOnce();

  await userEvent.click(screen.getByRole("button", { name: "Continuar o spray" }));
  expect(cena.continuar).toHaveBeenCalledOnce();
  expect(screen.getByRole("button", { name: "Pausar o spray" })).toBeTruthy();
});

test("com a tela em pé, os controles deixam de receber toque quando o texto some", async () => {
  const { secao, opcoes } = await abrirComCena();
  const visao = () => (secao as HTMLElement).style.getPropertyValue("--visao");

  act(() => opcoes.aoRolar(0.35));
  expect(Number(visao())).toBeGreaterThan(0);
  expect(secao.hasAttribute("data-saiu")).toBe(false);

  vi.stubGlobal("innerWidth", 390);
  act(() => opcoes.aoRolar(0.35));
  expect(visao()).toBe("0");
  expect(secao.hasAttribute("data-saiu")).toBe(true);
});

test("com a cena viva, o foco do teclado no catálogo o tira de baixo da névoa", async () => {
  const { opcoes } = await abrirComCena();
  const secaoSeguinte = screen.getByRole("region", { name: "Catálogo" });
  const trazer = vi.fn();
  secaoSeguinte.scrollIntoView = trazer;
  const busca = screen.getByLabelText("Buscar");
  busca.scrollIntoView = vi.fn();
  vi.spyOn(secaoSeguinte, "getBoundingClientRect").mockReturnValue({ top: 700 } as DOMRect);

  await userEvent.click(screen.getByRole("button", { name: "Pausar o spray" }));
  await userEvent.tab();
  expect(document.activeElement).toBe(busca);
  expect(trazer).toHaveBeenCalledOnce();

  act(() => opcoes.aoFalhar?.());
  fireEvent.focusIn(busca);
  expect(trazer).toHaveBeenCalledOnce();
});

test("o texto sai com a rolagem, e o foco do teclado traz a abertura de volta", async () => {
  const { secao, opcoes } = await abrirComCena();
  const voltar = vi.fn();
  secao.scrollIntoView = voltar;
  const link = screen.getByRole("link", { name: "Ver os perfumes" });

  fireEvent.focus(link);
  expect(voltar).not.toHaveBeenCalled();

  act(() => opcoes.aoRolar(0.6));
  expect((secao as HTMLElement).style.getPropertyValue("--visao")).toBe("0");
  fireEvent.focus(link);
  expect(voltar).toHaveBeenCalledOnce();
});

test("sair da página de Cliente encerra a cena", async () => {
  const { unmount } = await abrirComCena();
  unmount();
  expect(cena.encerrar).toHaveBeenCalledOnce();
});

test("sair antes de a cena carregar não inicia nada", async () => {
  abrir().unmount();
  await esperarCarga();
  expect(iniciarCena).not.toHaveBeenCalled();
});
