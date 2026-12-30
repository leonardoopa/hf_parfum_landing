import { useSyncExternalStore } from "react";

const ouvintes = new Set<() => void>();

function paginaDoEndereco(): number {
  const valor = new URLSearchParams(window.location.search).get("pagina") ?? "";
  return /^[1-9]\d*$/.test(valor) ? Number(valor) : 1;
}

export const enderecoDaPagina = (pagina: number) => (pagina > 1 ? `/?pagina=${pagina}` : "/");

function assinar(ouvir: () => void) {
  ouvintes.add(ouvir);
  window.addEventListener("popstate", ouvir);
  return () => {
    ouvintes.delete(ouvir);
    window.removeEventListener("popstate", ouvir);
  };
}

const avisar = () => ouvintes.forEach((ouvir) => ouvir());

function irPara(pagina: number) {
  if (pagina === paginaDoEndereco()) return;
  window.history.pushState(null, "", enderecoDaPagina(pagina));
  avisar();
}

/** Lista nova, por busca ou filtro: troca a entrada atual em vez de empilhar outra. */
function voltarAoInicio() {
  if (!new URLSearchParams(window.location.search).has("pagina")) return;
  window.history.replaceState(null, "", enderecoDaPagina(1));
  avisar();
}

/** Página do catálogo, guardada em `?pagina=`. */
export function usePagina() {
  const pagina = useSyncExternalStore(assinar, paginaDoEndereco);
  return { pagina, irPara, voltarAoInicio };
}
