import { act } from "@testing-library/react";
import { vi } from "vitest";

type Tela = { largura?: number; altura: number; reduzido?: boolean; toque?: boolean };
type Consulta = { matches: boolean; rever: () => void };

let tela: Tela;
let consultas: Consulta[] = [];

function atende(consulta: string): boolean {
  const minima = Number(/min-height: (\d+)px/.exec(consulta)?.[1] ?? 0);
  if (consulta.includes("no-preference") && tela.reduzido) return false;
  if (consulta.includes("coarse") && !tela.toque) return false;
  return tela.altura >= minima;
}

/** Como no navegador, só avisa quando o resultado da consulta muda. */
function consultar(consulta: string) {
  const ouvintes = new Set<() => void>();
  const objeto = {
    matches: atende(consulta),
    addEventListener: (_: string, ouvir: () => void) => ouvintes.add(ouvir),
    removeEventListener: (_: string, ouvir: () => void) => ouvintes.delete(ouvir),
    rever: () => {
      if (objeto.matches === atende(consulta)) return;
      objeto.matches = atende(consulta);
      ouvintes.forEach((ouvir) => ouvir());
    },
  };
  consultas.push(objeto);
  return objeto;
}

export function simularTela(inicial: Tela) {
  tela = inicial;
  consultas = [];
  vi.stubGlobal("innerWidth", inicial.largura ?? 1440);
  vi.stubGlobal("matchMedia", consultar);
}

export function mudarTela(mudanca: Partial<Tela>) {
  const { largura = 1440, altura } = tela;
  tela = { ...tela, ...mudanca };
  vi.stubGlobal("innerWidth", tela.largura ?? 1440);
  act(() => {
    if (tela.largura !== largura || tela.altura !== altura) {
      window.dispatchEvent(new Event("resize"));
    }
    consultas.forEach(({ rever }) => rever());
  });
}

let avisar: (visiveis: boolean[]) => void = () => {};

/** O observador avisa a página, com uma entrada para cada valor. */
export const aproximar = (...visiveis: boolean[]) => avisar(visiveis);

export class ObservadorFalso {
  constructor(aoVer: IntersectionObserverCallback) {
    avisar = (visiveis) =>
      aoVer(
        visiveis.map((isIntersecting) => ({ isIntersecting }) as never),
        this as never,
      );
  }
  observe() {}
  disconnect() {}
}
