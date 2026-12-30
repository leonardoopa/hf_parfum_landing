import { configure, render } from "@testing-library/react";
import { vi } from "vitest";
import { App } from "../painel/visao/App";
import { ProvedorDaSessao } from "../painel/controle/sessao";
import { criarApiFalsa, type ApiFalsa } from "./apiFalsa";
import type { Banco } from "./bancoFalso";
import "./dialogo";

// a primeira tela de cada arquivo demora mais de 1 s quando a máquina está ocupada
configure({ asyncUtilTimeout: 4000 });

/** Terça, 29 de dezembro de 2026, 15:00 em São Paulo. */
export const AGORA = new Date("2026-12-29T18:00:00Z");

/** Abre o painel inteiro contra a API falsa, com o relógio parado em `AGORA`. */
export function abrirPainel(
  caminho = "/painel",
  inicial: Partial<Banco> = {},
  preparar: (api: ApiFalsa) => void = () => {},
) {
  vi.useFakeTimers({ toFake: ["Date"], now: AGORA });
  vi.stubGlobal("scrollTo", vi.fn());
  const api = criarApiFalsa(inicial);
  preparar(api);
  vi.stubGlobal("fetch", api.fetch);
  window.history.replaceState(null, "", caminho);
  render(
    <ProvedorDaSessao>
      <App />
    </ProvedorDaSessao>,
  );
  return api;
}

export function fecharPainel() {
  vi.useRealTimers();
  vi.unstubAllGlobals();
}
