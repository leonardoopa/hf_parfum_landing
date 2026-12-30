import { useEffect, type RefObject } from "react";

/** Distância do alto da tela, em alturas de tela, em que a próxima seção já está sem névoa. */
const SEM_NEVOA = 0.1;

/**
 * Com a cena viva, a névoa cobre a próxima seção enquanto ela sobe. O teclado
 * chega lá antes da rolagem: o foco leva a seção ao alto, onde a névoa já abriu.
 * O toque fica como está, porque só acerta o que o leitor já vê.
 */
export function useFocoForaDaNevoa(secao: RefObject<HTMLElement | null>, viva: boolean) {
  useEffect(() => {
    if (!viva) return;
    const fim = new AbortController();
    const { signal } = fim;
    let porToque = false;

    const mostrar = ({ target }: FocusEvent) => {
      const proxima = secao.current?.nextElementSibling;
      if (porToque || !(target instanceof Element) || !proxima?.contains(target)) return;
      if (proxima.getBoundingClientRect().top <= window.innerHeight * SEM_NEVOA) return;
      proxima.scrollIntoView({ behavior: "instant" });
      target.scrollIntoView({ behavior: "instant", block: "nearest" });
    };
    document.addEventListener("pointerdown", () => (porToque = true), { capture: true, signal });
    document.addEventListener("keydown", () => (porToque = false), { capture: true, signal });
    document.addEventListener("focusin", mostrar, { signal });
    return () => fim.abort();
  }, [secao, viva]);
}
