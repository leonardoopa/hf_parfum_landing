import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";

type Cena = { pausar(): void; continuar(): void; encerrar(): void };

type Avisos = {
  /** Rolagem em alturas de tela. A primeira chamada vem com o primeiro quadro pronto. */
  aoRolar(p: number): void;
  aoFalhar(): void;
};

/** Traz o que desenha no canvas, só quando for a hora: a cena pesa mais que o resto da página. */
export type CarregarCena = () => Promise<(canvas: HTMLCanvasElement, avisos: Avisos) => Cena>;

/**
 * `parada`: só a imagem. `carregando`: a imagem, com a cena a caminho. `viva`: a cena.
 * `apagada`: a cena acabou no meio da rolagem; a imagem fica na altura que a seção tinha.
 */
export type EstadoDaCena = "parada" | "carregando" | "viva" | "apagada";

const consultarMovimento = () => window.matchMedia("(prefers-reduced-motion: no-preference)");
const aceitaMovimento = () => consultarMovimento().matches;

function assinarMovimento(avisar: () => void) {
  const consulta = consultarMovimento();
  consulta.addEventListener("change", avisar);
  return () => consulta.removeEventListener("change", avisar);
}

function temWebGL(): boolean {
  if (!("WebGL2RenderingContext" in window)) return false;
  const contexto = document.createElement("canvas").getContext("webgl2");
  contexto?.getExtension("WEBGL_lose_context")?.loseContext();
  return contexto !== null;
}

function depoisDaPintura(fazer: () => void) {
  let espera = 0;
  const quadro = requestAnimationFrame(() => {
    espera = window.setTimeout(fazer);
  });
  return () => {
    cancelAnimationFrame(quadro);
    clearTimeout(espera);
  };
}

/** A seção alta só encolhe com o leitor no topo: no meio da página, o que ele lê pularia. */
function encolherNoTopo(encolher: () => void) {
  const conferir = () => {
    if (window.scrollY <= 0) encolher();
  };
  const quadro = requestAnimationFrame(conferir);
  window.addEventListener("scroll", conferir, { passive: true });
  return () => {
    cancelAnimationFrame(quadro);
    window.removeEventListener("scroll", conferir);
  };
}

/** Carrega a cena depois da primeira pintura e a encerra quando o canvas sai da página. */
export function useCena(
  canvas: RefObject<HTMLCanvasElement | null>,
  carregar: CarregarCena,
  aoRolar: Avisos["aoRolar"],
) {
  const comMovimento = useSyncExternalStore(assinarMovimento, aceitaMovimento);
  const [alta, setAlta] = useState(() => comMovimento && temWebGL());
  const [falhou, setFalhou] = useState(false);
  const [viva, setViva] = useState(false);
  const [pausada, setPausada] = useState(false);
  const cena = useRef<Cena>(undefined);
  const animar = alta && comMovimento && !falhou;

  useEffect(() => {
    if (!animar) return;
    let saiu = false;
    const falhar = () => {
      if (!saiu) setFalhou(true);
    };
    const comecar = async () => {
      const iniciar = await carregar();
      if (saiu || !canvas.current) return;
      cena.current = iniciar(canvas.current, {
        aoRolar(p) {
          setViva(true);
          aoRolar(p);
        },
        aoFalhar: falhar,
      });
      if (import.meta.env.DEV) Object.assign(window, { cena: cena.current });
    };
    const cancelar = depoisDaPintura(() => void comecar().catch(falhar));
    return () => {
      saiu = true;
      cancelar();
      cena.current?.encerrar();
      cena.current = undefined;
      setViva(false);
      setPausada(false);
      aoRolar(0);
    };
  }, [animar, aoRolar, canvas, carregar]);

  useEffect(() => {
    if (alta && !animar) return encolherNoTopo(() => setAlta(false));
  }, [alta, animar]);

  const comCena: EstadoDaCena = viva ? "viva" : "carregando";
  const semCena: EstadoDaCena = alta ? "apagada" : "parada";
  return {
    estado: animar ? comCena : semCena,
    comCanvas: animar,
    pausada,
    alternar() {
      if (pausada) cena.current?.continuar();
      else cena.current?.pausar();
      setPausada(!pausada);
    },
  };
}
