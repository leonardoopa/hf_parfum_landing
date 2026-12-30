import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { catalogo } from "../../testes/catalogo";
import { App } from "../visao/App";
import { ProvedorDoCatalogo, useCatalogo } from "./contexto";
import { Ligacao } from "../visao/Ligacao";
import { useRota } from "./rota";

const rolar = vi.fn();
beforeEach(() => {
  rolar.mockReset();
  vi.stubGlobal("scrollTo", rolar);
});

function Pagina() {
  return (
    <>
      <p>página {useRota()}</p>
      <Ligacao para="/atacado">Atacado</Ligacao>
      <Ligacao para="/">Cliente</Ligacao>
      <a href="#perfumes">Ver os perfumes</a>
      <main tabIndex={-1}>
        <span id="perfumes" />
      </main>
    </>
  );
}

const voltar = () =>
  act(async () => {
    const voltou = new Promise((ok) => window.addEventListener("popstate", ok, { once: true }));
    window.history.back();
    await voltou;
    // Voltar ainda rola no quadro seguinte: esperar evita que vaze para o próximo teste
    await new Promise((pronto) => requestAnimationFrame(pronto));
  });

test("Ligacao troca a rota sem recarregar, e Voltar funciona", async () => {
  render(<Pagina />);
  const link = screen.getByRole("link", { name: "Atacado" });
  expect(link.getAttribute("href")).toBe("/atacado");

  await userEvent.click(link);

  expect(screen.getByText("página atacado")).toBeTruthy();
  expect(window.location.pathname).toBe("/atacado");
  expect(rolar).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
  expect(document.activeElement).toBe(screen.getByRole("main"));
  await voltar();
  expect(screen.getByText("página cliente")).toBeTruthy();
});

test("âncora na mesma página não mexe na rolagem nem no foco", async () => {
  render(<Pagina />);

  await userEvent.click(screen.getByRole("link", { name: "Ver os perfumes" }));
  await act(async () => window.dispatchEvent(new PopStateEvent("popstate")));

  expect(rolar).not.toHaveBeenCalled();
});

test("link da rota atual volta ao topo sem repetir a entrada no histórico", async () => {
  render(<Pagina />);
  const entradas = window.history.length;

  await userEvent.click(screen.getByRole("link", { name: "Cliente" }));

  expect(window.history.length).toBe(entradas);
  expect(rolar).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
});

test("a rolagem só é manual na troca de página, para Voltar de uma âncora funcionar", async () => {
  const modos: string[] = [];
  const empilhar = window.history.pushState.bind(window.history);
  window.history.scrollRestoration = "auto";
  vi.spyOn(window.history, "pushState").mockImplementation((...args) => {
    modos.push(window.history.scrollRestoration);
    empilhar(...args);
  });
  render(<Pagina />);
  expect(window.history.scrollRestoration).toBe("auto");

  await userEvent.click(screen.getByRole("link", { name: "Atacado" }));
  expect(modos).toEqual(["manual"]);
  expect(window.history.scrollRestoration).toBe("auto");

  await voltar();
  expect(window.history.scrollRestoration).toBe("auto");
  expect(rolar.mock.calls.length).toBeGreaterThanOrEqual(3);
  vi.restoreAllMocks();
});

test("clique com tecla modificadora fica com o navegador", async () => {
  render(<Pagina />);
  const usuario = userEvent.setup();

  // o jsdom não navega; depois do React, o clique é cancelado só para não avisar isso
  window.addEventListener("click", (evento) => evento.preventDefault(), { once: true });

  await usuario.keyboard("{Control>}");
  await usuario.click(screen.getByRole("link", { name: "Atacado" }));

  expect(window.location.pathname).toBe("/");
});

function Contagem() {
  return <p>{useCatalogo().perfumes.length} perfumes</p>;
}

test("o catálogo chega pelo contexto", () => {
  render(
    <ProvedorDoCatalogo catalogo={catalogo}>
      <Contagem />
    </ProvedorDoCatalogo>,
  );

  expect(screen.getByText("52 perfumes")).toBeTruthy();
});

test("o App tem um main focável", () => {
  render(
    <ProvedorDoCatalogo catalogo={catalogo}>
      <App />
    </ProvedorDoCatalogo>,
  );

  expect(screen.getByRole("main").tabIndex).toBe(-1);
});
