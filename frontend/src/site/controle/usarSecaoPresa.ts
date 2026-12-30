import { useEffect, useState, type RefObject } from "react";

/** Monta a animação na seção e devolve como desfazê-la. */
export type Cena = (secao: HTMLElement) => () => void;

const MOVIMENTO = "(prefers-reduced-motion: no-preference)";
const TOQUE = "(pointer: coarse)";
const CABE = `(min-height: 560px) and ${MOVIMENTO}`;

const combina = (consulta: string) => window.matchMedia(consulta).matches;
// sem o observador, a cena nunca carregaria
const cabeNaTela = () => Boolean(window.IntersectionObserver) && combina(CABE);

function useCabeNaTela(): boolean {
  const [cabe, setCabe] = useState(cabeNaTela);
  useEffect(() => {
    let largura = window.innerWidth;
    const rever = () => setCabe(cabeNaTela());
    const aoRedimensionar = () => {
      // no toque, a barra do navegador e o teclado mudam só a altura, no meio da rolagem
      if (window.innerWidth === largura && combina(TOQUE)) return;
      largura = window.innerWidth;
      rever();
    };
    const movimento = window.matchMedia(MOVIMENTO);
    movimento.addEventListener("change", rever);
    window.addEventListener("resize", aoRedimensionar);
    return () => {
      movimento.removeEventListener("change", rever);
      window.removeEventListener("resize", aoRedimensionar);
    };
  }, []);
  return cabe;
}

/** Diz se a seção prende na tela; a cena só é carregada quando ela está a uma tela de distância. */
export function useSecaoPresa(
  secao: RefObject<HTMLElement | null>,
  carregarCena: () => Promise<Cena>,
): boolean {
  const cabe = useCabeNaTela();
  const [falhou, setFalhou] = useState(false);
  const presa = cabe && !falhou;

  useEffect(() => {
    const elemento = secao.current;
    if (!presa || !elemento) return;
    let saiu = false;
    let desfazer = () => {};
    const montar = async () => {
      try {
        const cena = await carregarCena();
        if (!saiu) desfazer = cena(elemento);
      } catch (erro) {
        console.error("A cena do celular não montou", erro);
        if (!saiu) setFalhou(true);
      }
    };
    const observador = new IntersectionObserver(
      (entradas) => {
        if (!entradas.some((entrada) => entrada.isIntersecting)) return;
        observador.disconnect();
        void montar();
      },
      { rootMargin: "100%" },
    );
    observador.observe(elemento);
    return () => {
      saiu = true;
      observador.disconnect();
      desfazer();
    };
  }, [presa, secao, carregarCena]);

  return presa;
}
