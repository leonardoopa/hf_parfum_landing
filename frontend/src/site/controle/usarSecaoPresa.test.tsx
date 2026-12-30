import { render, screen, waitFor, within } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { catalogo } from "../../testes/catalogo";
import { aproximar, mudarTela, ObservadorFalso, simularTela } from "../../testes/telaSimulada";
import { ProvedorDoCatalogo } from "./contexto";
import { ComoFunciona } from "../visao/secoes/ComoFunciona";
import { useSecaoPresa, type Cena } from "./usarSecaoPresa";

beforeEach(() => vi.stubGlobal("IntersectionObserver", ObservadorFalso));
afterEach(() => vi.unstubAllGlobals());

const mostrar = () =>
  render(
    <ProvedorDoCatalogo catalogo={catalogo}>
      <ComoFunciona />
    </ProvedorDoCatalogo>,
  );

const passos = () => within(screen.getByRole("list")).getAllByRole("listitem");
const estaPresa = () => document.getElementById("como-funciona")!.hasAttribute("data-presa");

test("tela alta e movimento permitido: a seção prende", () => {
  simularTela({ altura: 900 });
  mostrar();

  expect(estaPresa()).toBe(true);
});

test.each([
  ["movimento reduzido", { altura: 900, reduzido: true }],
  ["altura menor que 560 px", { altura: 559 }],
])("%s: conteúdo comum, sem prender", (_, tela) => {
  simularTela(tela);
  mostrar();

  expect(estaPresa()).toBe(false);
  for (const passo of passos()) {
    expect(within(passo).getAllByRole("img", { name: /^Exemplo/ })).toHaveLength(1);
  }
});

test("navegador sem IntersectionObserver: conteúdo comum, sem prender", () => {
  vi.stubGlobal("IntersectionObserver", undefined);
  simularTela({ altura: 900 });
  mostrar();

  expect(estaPresa()).toBe(false);
  expect(passos()).toHaveLength(3);
});

test("a barra do navegador que aparece no toque não solta a seção", () => {
  simularTela({ largura: 390, altura: 600, toque: true });
  mostrar();

  mudarTela({ altura: 540 });

  expect(estaPresa()).toBe(true);
});

test("girar o celular com a barra aberta solta a seção", () => {
  simularTela({ largura: 390, altura: 600, toque: true });
  mostrar();
  mudarTela({ altura: 540 });

  mudarTela({ largura: 844, altura: 330 });

  expect(estaPresa()).toBe(false);
});

test("janela que diminui no computador solta a seção, e a que cresce prende", () => {
  simularTela({ altura: 900 });
  mostrar();

  mudarTela({ altura: 500 });
  expect(estaPresa()).toBe(false);
  mudarTela({ altura: 900 });

  expect(estaPresa()).toBe(true);
});

test("ligar o movimento reduzido solta a seção na hora", () => {
  simularTela({ largura: 390, altura: 844, toque: true });
  mostrar();

  mudarTela({ reduzido: true });

  expect(estaPresa()).toBe(false);
});

function SecaoDeTeste({ carregar }: { carregar: () => Promise<Cena> }) {
  const secao = useRef<HTMLElement>(null);
  const presa = useSecaoPresa(secao, carregar);
  return <section ref={secao}>{presa ? "presa" : "comum"}</section>;
}

test("a cena só carrega quando a seção se aproxima, e é desfeita ao sair", async () => {
  simularTela({ altura: 900 });
  const desfazer = vi.fn();
  const cena = vi.fn(() => desfazer);
  const carregar = vi.fn(async () => cena);
  const { unmount } = render(<SecaoDeTeste carregar={carregar} />);
  aproximar(false);
  expect(carregar).not.toHaveBeenCalled();

  // o navegador pode juntar a saída e a volta em um aviso só
  aproximar(false, true);

  await waitFor(() => expect(cena).toHaveBeenCalledWith(screen.getByText("presa")));
  unmount();
  expect(desfazer).toHaveBeenCalledOnce();
});

test("cena que não carrega vira conteúdo comum e registra o motivo", async () => {
  simularTela({ altura: 900 });
  const registrar = vi.spyOn(console, "error").mockImplementation(() => {});
  const falha = new Error("sem rede");
  render(<SecaoDeTeste carregar={() => Promise.reject(falha)} />);

  aproximar(true);

  expect(await screen.findByText("comum")).toBeTruthy();
  expect(registrar).toHaveBeenCalledWith(expect.any(String), falha);
  registrar.mockRestore();
});
