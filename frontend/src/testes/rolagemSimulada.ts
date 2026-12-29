import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { vi } from "vitest";
import { ObservadorFalso, simularTela } from "./telaSimulada";

const JANELA = 900;
const PALCO = 824;
const TOPO = JANELA - PALCO;
const TRILHO = 4 * JANELA;
const PARTES = 10.5;

/** Altura do que vem antes da seção e posição da rolagem: o que o jsdom não calcula. */
const pagina = { acima: 0, rolagem: 0 };

let avisarAltura = () => {};
export const parouDeObservar = vi.fn();

class AlturaFalsa {
  constructor(avisar: ResizeObserverCallback) {
    avisarAltura = () => avisar([], this as never);
  }
  observe() {}
  disconnect = parouDeObservar;
}

const medir = (dono: object, medida: string, valor: (elemento: Element) => number) =>
  vi.spyOn(dono as never, medida as never, "get").mockImplementation(function (this: Element) {
    return valor(this) as never;
  });

/** Página com a seção do celular presa: janela de 900 px e catálogo de 2000 px acima. */
export function simularRolagem(estilo: string) {
  Object.assign(pagina, { acima: 2000, rolagem: 0 });
  parouDeObservar.mockClear();
  // o atraso de meio segundo do scrub cabe em um quadro
  gsap.globalTimeline.timeScale(100);
  document.head.innerHTML = `<style>.como-palco { top: ${TOPO}px !important }</style><style>${estilo}</style>`;
  simularTela({ altura: JANELA });
  vi.stubGlobal("IntersectionObserver", ObservadorFalso);
  vi.stubGlobal("ResizeObserver", AlturaFalsa);
  vi.stubGlobal("innerHeight", JANELA);
  vi.stubGlobal("scrollTo", () => {});
  Object.defineProperty(window, "pageYOffset", { configurable: true, get: () => pagina.rolagem });
  medir(HTMLElement.prototype, "offsetHeight", (elemento) =>
    elemento.className === "como-palco" ? PALCO : 0,
  );
  medir(Element.prototype, "scrollHeight", () => pagina.acima + TRILHO + 3000);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const trilho = this.className === "como-trilho";
    const top = (trilho ? pagina.acima : 0) - pagina.rolagem;
    const height = trilho ? TRILHO : 0;
    return { top, height, bottom: top + height, left: 0, right: 0, width: 0 } as DOMRect;
  });
}

export function mudarAltura(acima = pagina.acima) {
  pagina.acima = acima;
  avisarAltura();
}

export const gatilho = () => ScrollTrigger.getAll()[0]!;

export const quadros = async (quantos: number) => {
  for (let i = 0; i < quantos; i++) await new Promise((pronto) => requestAnimationFrame(pronto));
};

/** Leva a rolagem até um ponto da cena, que tem 10,5 partes. */
function rolarAte(parte: number) {
  const inicio = pagina.acima - JANELA * 0.65;
  const fim = pagina.acima + TRILHO - JANELA;
  pagina.rolagem = inicio + ((fim - inicio) * parte) / PARTES;
  ScrollTrigger.update();
}

// quem termina o atraso do scrub é o relógio do GSAP: fora dele, a ordem de leitura e escrita muda
export async function saltarAte(parte: number) {
  rolarAte(parte);
  await quadros(3);
}

export async function rolarDevagar(de: number, ate: number) {
  const passo = Math.sign(ate - de) * 0.1;
  for (let parte = de; Math.abs(ate - parte) > 0.1; parte += passo) {
    rolarAte(parte);
    await quadros(1);
  }
  await saltarAte(ate);
}
