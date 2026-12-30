import { useEffect, useEffectEvent, useSyncExternalStore, type MouseEvent } from "react";

export const TELAS = {
  resumo: { nome: "Resumo", caminho: "/painel" },
  pedidos: { nome: "Pedidos", caminho: "/painel/pedidos" },
  vendas: { nome: "Vendas", caminho: "/painel/vendas" },
  perfumes: { nome: "Perfumes", caminho: "/painel/perfumes" },
  ajustes: { nome: "Ajustes", caminho: "/painel/ajustes" },
} as const;

export type Tela = keyof typeof TELAS;

/** Pedidos em aberto, e a tela de vendas já com o formulário de nova venda. */
export const PEDIDOS_AGUARDANDO = `${TELAS.pedidos.caminho}?estado=aguardando`;
export const NOVA_VENDA = `${TELAS.vendas.caminho}?nova=1`;

const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((ouvir) => ouvir());
window.addEventListener("popstate", avisar);

function assinar(ouvir: () => void) {
  ouvintes.add(ouvir);
  return () => void ouvintes.delete(ouvir);
}

function telaDe(caminho: string): Tela {
  const semBarra = caminho.replace(/\/+$/, "");
  const nomes = Object.keys(TELAS) as Tela[];
  return nomes.find((nome) => TELAS[nome].caminho === semBarra) ?? "resumo";
}

export function useRota(): { tela: Tela; parametros: URLSearchParams } {
  const caminho = useSyncExternalStore(assinar, () => window.location.pathname);
  const consulta = useSyncExternalStore(assinar, () => window.location.search);
  return { tela: telaDe(caminho), parametros: new URLSearchParams(consulta) };
}

export function irPara(endereco: string) {
  const anterior = telaDe(window.location.pathname);
  window.history.pushState(null, "", endereco);
  avisar();
  if (telaDe(window.location.pathname) === anterior) return;
  window.scrollTo({ top: 0, behavior: "instant" });
  document.querySelector("main")?.focus({ preventScroll: true });
}

/** Quando a pessoa volta ou avança no histórico e a tela continua aberta. */
export function useNoHistorico(acao: () => void) {
  const agir = useEffectEvent(acao);
  useEffect(() => {
    const andou = () => agir();
    window.addEventListener("popstate", andou);
    return () => window.removeEventListener("popstate", andou);
  }, []);
}

/** Muda um parâmetro da tela atual sem criar uma volta no histórico. */
export function mudarParametro(nome: string, valor: string | null) {
  const parametros = new URLSearchParams(window.location.search);
  if (valor === null) parametros.delete(nome);
  else parametros.set(nome, valor);
  const consulta = parametros.size ? `?${parametros}` : "";
  window.history.replaceState(null, "", window.location.pathname + consulta);
  avisar();
}

/** `onClick` dos links do painel: troca de tela sem recarregar. */
export function navegar(evento: MouseEvent<HTMLAnchorElement>) {
  const doNavegador =
    evento.button !== 0 || evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey;
  if (doNavegador) return;
  evento.preventDefault();
  irPara(evento.currentTarget.getAttribute("href")!);
}
