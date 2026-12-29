import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef, type ReactNode } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { mensagemDoPedido } from "../../dominio/mensagem";
import type { Catalogo } from "../../dominio/tipos";
import { catalogo } from "../../testes/catalogo";
import { ProvedorDoCatalogo } from "../contexto";
import { ALoja } from "./ALoja";
import { ChamadaAtacado } from "./ChamadaAtacado";
import { ComoFunciona } from "./ComoFunciona";
import { Duvidas } from "./Duvidas";
import { useSecaoPresa, type Cena } from "./usarSecaoPresa";

type Tela = { altura: number; reduzido?: boolean; toque?: boolean };

let avisarTela = () => {};

function simularTela({ altura, reduzido = false, toque = false }: Tela) {
  vi.stubGlobal("matchMedia", (consulta: string) => {
    const minima = Number(/min-height: (\d+)px/.exec(consulta)?.[1] ?? 0);
    const recusada =
      (consulta.includes("no-preference") && reduzido) || (consulta.includes("coarse") && !toque);
    return {
      matches: altura >= minima && !recusada,
      addEventListener: (_: string, ouvir: () => void) => (avisarTela = ouvir),
      removeEventListener: () => {},
    };
  });
}

let aproximar = () => {};

class ObservadorFalso {
  constructor(avisar: IntersectionObserverCallback) {
    aproximar = () =>
      avisar([{ isIntersecting: true } as IntersectionObserverEntry], this as never);
  }
  observe() {}
  disconnect() {}
}

beforeEach(() => vi.stubGlobal("IntersectionObserver", ObservadorFalso));
afterEach(() => vi.unstubAllGlobals());

const mostrar = (secao: ReactNode, dados: Catalogo = catalogo) =>
  render(<ProvedorDoCatalogo catalogo={dados}>{secao}</ProvedorDoCatalogo>);

const passos = () => within(screen.getByRole("list")).getAllByRole("listitem");
const telas = () => screen.getAllByRole("img", { name: /^Exemplo/ });
const estaPresa = () => document.getElementById("como-funciona")!.hasAttribute("data-presa");

test("três passos em lista, todos no HTML", () => {
  simularTela({ altura: 900 });
  mostrar(<ComoFunciona />);

  const [procurar, escolher, enviar, ...outros] = passos();

  expect(procurar!.textContent).toContain("Procure pelo nome que você conhece.");
  expect(escolher!.textContent).toContain("Escolha o tamanho e a quantidade.");
  expect(enviar!.textContent).toContain("Envie o pedido pronto.");
  expect(outros).toEqual([]);
  expect(estaPresa()).toBe(true);
  expect(telas()).toHaveLength(3);
});

test("as telas do celular seguem as regras de verdade", () => {
  mostrar(<ComoFunciona />);

  const [busca, sacola, conversa] = telas();

  expect(busca!.textContent).toContain("sauvage");
  expect(busca!.textContent).toContain("HF05");
  expect(sacola!.textContent).toContain("R$ 290");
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

test.each([
  ["movimento reduzido", { altura: 900, reduzido: true }],
  ["altura menor que 560 px", { altura: 559 }],
])("%s: conteúdo comum, sem prender", (_, tela) => {
  simularTela(tela);
  mostrar(<ComoFunciona />);

  expect(estaPresa()).toBe(false);
  for (const passo of passos()) {
    expect(within(passo).getAllByRole("img", { name: /^Exemplo/ })).toHaveLength(1);
  }
});

test("navegador sem IntersectionObserver: conteúdo comum, sem prender", () => {
  vi.stubGlobal("IntersectionObserver", undefined);
  simularTela({ altura: 900 });
  mostrar(<ComoFunciona />);

  expect(estaPresa()).toBe(false);
  expect(passos()).toHaveLength(3);
});

test("a barra do navegador que aparece no toque não solta a seção", () => {
  simularTela({ altura: 600, toque: true });
  mostrar(<ComoFunciona />);

  simularTela({ altura: 540, toque: true });
  act(() => avisarTela());

  expect(estaPresa()).toBe(true);
});

test("janela que diminui no computador solta a seção", () => {
  simularTela({ altura: 900 });
  mostrar(<ComoFunciona />);

  simularTela({ altura: 500 });
  act(() => avisarTela());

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
  expect(carregar).not.toHaveBeenCalled();

  aproximar();

  await waitFor(() => expect(cena).toHaveBeenCalledWith(screen.getByText("presa")));
  unmount();
  expect(desfazer).toHaveBeenCalledOnce();
});

test("cena que não carrega vira conteúdo comum", async () => {
  simularTela({ altura: 900 });
  render(<SecaoDeTeste carregar={() => Promise.reject(new Error("sem rede"))} />);

  aproximar();

  expect(await screen.findByText("comum")).toBeTruthy();
});

test("chamada leva a /atacado", async () => {
  vi.stubGlobal("scrollTo", vi.fn());
  mostrar(<ChamadaAtacado />);
  expect(screen.getByRole("heading", { name: "Compra para revender?" })).toBeTruthy();
  expect(screen.getByText(/A partir de 10 unidades/).textContent).not.toContain("R$");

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
