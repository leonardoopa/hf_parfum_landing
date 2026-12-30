import { useEffect } from "react";

/**
 * Quem chega por "/#a-loja" cai na seção, que ainda não existia quando o navegador a procurou. O
 * link de uma página do catálogo cai no catálogo.
 */
export function useAncoraDoEndereco() {
  useEffect(() => {
    if (window.scrollY > 0) return;
    const { hash, search } = window.location;
    const secao = hash.slice(1) || (new URLSearchParams(search).has("pagina") ? "perfumes" : "");
    document.getElementById(secao)?.scrollIntoView();
  }, []);
}
