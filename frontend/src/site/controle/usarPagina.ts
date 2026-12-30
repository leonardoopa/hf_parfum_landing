import { useSyncExternalStore } from "react";
import { criarOuvintes } from "../../modelo/ouvintes";

const ouvintes = criarOuvintes();

function paginaDoEndereco(): number {
  const valor = new URLSearchParams(window.location.search).get("pagina") ?? "";
  return /^[1-9]\d*$/.test(valor) ? Number(valor) : 1;
}

export const enderecoDaPagina = (pagina: number) => (pagina > 1 ? `/?pagina=${pagina}` : "/");

function assinar(ouvir: () => void) {
  const deixar = ouvintes.assinar(ouvir);
  window.addEventListener("popstate", ouvir);
  return () => {
    deixar();
    window.removeEventListener("popstate", ouvir);
  };
}

function irPara(pagina: number) {
  if (pagina === paginaDoEndereco()) return;
  window.history.pushState(null, "", enderecoDaPagina(pagina));
  ouvintes.avisar();
}

/** Lista nova, por busca ou filtro: troca a entrada atual em vez de empilhar outra. */
function voltarAoInicio() {
  if (!new URLSearchParams(window.location.search).has("pagina")) return;
  window.history.replaceState(null, "", enderecoDaPagina(1));
  ouvintes.avisar();
}

/** Página do catálogo, guardada em `?pagina=`. */
export function usePagina() {
  const pagina = useSyncExternalStore(assinar, paginaDoEndereco);
  return { pagina, irPara, voltarAoInicio };
}
