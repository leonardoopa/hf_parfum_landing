import { useEffect, useState } from "react";

/** O valor depois que ele para de mudar, para não buscar a cada letra. */
export function useAtrasado(valor: string, espera = 250): string {
  const [parado, setParado] = useState(valor);
  useEffect(() => {
    const relogio = setTimeout(() => setParado(valor), espera);
    return () => clearTimeout(relogio);
  }, [valor, espera]);
  return parado;
}
