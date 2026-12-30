import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { mensagemDoPedido } from "../../dominio/mensagem";
import type { Catalogo } from "../../dominio/tipos";
import { catalogo } from "../../testes/catalogo";
import { ObservadorFalso, simularTela } from "../../testes/telaSimulada";
import { ProvedorDoCatalogo } from "../contexto";
import { ALoja } from "./ALoja";
import { ChamadaAtacado } from "./ChamadaAtacado";
import { ComoFunciona } from "./ComoFunciona";
import { Duvidas } from "./Duvidas";

beforeEach(() => vi.stubGlobal("IntersectionObserver", ObservadorFalso));
afterEach(() => vi.unstubAllGlobals());

const mostrar = (secao: ReactNode, dados: Catalogo = catalogo) =>
  render(<ProvedorDoCatalogo catalogo={dados}>{secao}</ProvedorDoCatalogo>);

const passos = () => within(screen.getByRole("list")).getAllByRole("listitem");
const telas = () => screen.getAllByRole("img", { name: /^Exemplo/ });

test("três passos em lista, todos no HTML", () => {
  simularTela({ altura: 900 });
  mostrar(<ComoFunciona />);

  const [procurar, escolher, enviar, ...outros] = passos();

  expect(procurar!.textContent).toContain("Procure pelo nome que você conhece.");
  expect(escolher!.textContent).toContain("Escolha o tamanho e a quantidade.");
  expect(enviar!.textContent).toContain("Envie o pedido pronto.");
  expect(outros).toEqual([]);
  expect(telas()).toHaveLength(3);
});

test("as telas do celular seguem as regras de verdade", () => {
  mostrar(<ComoFunciona />);

  const [busca, sacola, conversa] = telas();

  expect(busca!.textContent).toContain("sauvage");
  expect(busca!.textContent).toContain("HF05");
  expect(sacola!.textContent).toContain("R$ 310");
  expect(sacola!.textContent).toContain("Faltam 7");
  const pedido = [
    { codigo: "HF05", ml: 100 as const, qtd: 2 },
    { codigo: "HF22", ml: 30 as const, qtd: 1 },
  ];
  expect(conversa!.textContent).toContain(mensagemDoPedido(pedido, catalogo, "K7P2"));
});

test("o exemplo continua de pé quando o dono oculta os perfumes dele", () => {
  const perfumes = catalogo.perfumes.filter(({ codigo }) => !["HF05", "HF22"].includes(codigo));
  mostrar(<ComoFunciona />, { ...catalogo, perfumes });

  const [busca, , conversa] = telas();

  expect(busca!.textContent).toContain("one million");
  expect(busca!.textContent).toContain("HF01");
  expect(conversa!.textContent).toContain("HF01 (ref. One Million), 100 mL: 2");
});

test("chamada tem uma frase e leva a /atacado", async () => {
  vi.stubGlobal("scrollTo", vi.fn());
  mostrar(<ChamadaAtacado />);
  expect(screen.getByRole("heading", { name: "Compra para revender?" })).toBeTruthy();
  const frase = screen.getByText(/A partir de 10 unidades/).textContent;
  expect(frase).toMatch(/^[^.]+\.$/);
  expect(frase).not.toContain("R$");

  await userEvent.click(screen.getByRole("link", { name: "Ir para o atacado" }));

  expect(window.location.pathname).toBe("/atacado");
});

test("a loja traz só fatos confirmados e o link do Instagram", () => {
  mostrar(<ALoja />);

  const texto = screen.getByRole("region").textContent;
  expect(texto).toContain("+20 mil clientes atendidos");
  expect(texto).toContain("varejo e no atacado");
  expect(texto).toContain("todo o Brasil");
  expect(texto).toContain("Hairnor 2026");
  const instagram = screen.getByRole("link", { name: /Instagram.*abre em outra aba/ });
  expect(instagram.getAttribute("href")).toBe("https://www.instagram.com/hfparfum_1/");
  expect(instagram.getAttribute("target")).toBe("_blank");
  expect(instagram.getAttribute("rel")).toContain("noopener");
});

test("dúvidas usam os preços e o mínimo do catálogo", () => {
  mostrar(<Duvidas />, {
    ...catalogo,
    minimo_atacado: 12,
    precos: { 100: 13000, 30: 5550 },
  });

  const precos = screen.getByText("Quais são os tamanhos e os preços?").closest("details")!;
  expect(precos.textContent).toContain("100 mL por R$ 130");
  expect(precos.textContent).toContain("30 mL por R$ 55,50");
  const atacado = screen.getByText("Como funciona o atacado?").closest("details")!;
  expect(atacado.textContent).toContain("A partir de 12 unidades");
  expect(atacado.textContent).not.toContain("R$");
});

// Enter e espaço num summary viram clique no navegador; o jsdom só faz a parte do clique
test("dúvidas abrem por teclado, com details e summary", async () => {
  mostrar(<Duvidas />);
  const pergunta = screen.getByText("É o perfume original?");
  const duvida = pergunta.closest("details")!;
  expect(duvida.firstElementChild!.tagName).toBe("SUMMARY");
  expect(duvida.open).toBe(false);

  await userEvent.click(pergunta);

  expect(duvida.open).toBe(true);
});
