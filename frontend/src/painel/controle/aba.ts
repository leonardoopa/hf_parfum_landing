import { useEffect, useEffectEvent } from "react";

/** Quando a aba volta a aparecer: no celular, ela pode ter ficado horas parada. */
export function useAoVoltar(acao: () => void) {
  const agir = useEffectEvent(acao);
  useEffect(() => {
    const mudou = () => {
      if (document.visibilityState === "visible") agir();
    };
    document.addEventListener("visibilitychange", mudou);
    return () => document.removeEventListener("visibilitychange", mudou);
  }, []);
}
