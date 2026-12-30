import { useEffect, useRef, useState } from "react";

const LISTA = ".catalogo-lista";
/** Em pixels: um tremor do dedo não muda o sentido da rolagem. */
const PASSO = 8;

function passaPorBaixo(lista: Element | null, baloes: HTMLElement | null): boolean {
  if (!lista || !baloes) return false;
  const { top, bottom } = lista.getBoundingClientRect();
  return top < baloes.offsetTop + baloes.offsetHeight && bottom > baloes.offsetTop;
}

/**
 * No celular os balões ficariam em cima do botão dos cartões. Eles saem enquanto a pessoa desce
 * pela lista de perfumes e voltam quando ela sobe ou passa do fim.
 */
export function useRecolhidos() {
  const baloes = useRef<HTMLElement>(null);
  const [recolhidos, setRecolhidos] = useState(false);

  useEffect(() => {
    let antes = window.scrollY;
    let descendo = false;
    const aoRolar = () => {
      const andou = window.scrollY - antes;
      if (Math.abs(andou) >= PASSO) {
        descendo = andou > 0;
        antes = window.scrollY;
      }
      setRecolhidos(descendo && passaPorBaixo(document.querySelector(LISTA), baloes.current));
    };
    window.addEventListener("scroll", aoRolar, { passive: true });
    return () => window.removeEventListener("scroll", aoRolar);
  }, []);

  return { baloes, recolhidos };
}
