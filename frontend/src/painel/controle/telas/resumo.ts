import { useState } from "react";
import { api } from "../../modelo/api";
import { periodoDe, porExtenso } from "../../modelo/periodo";
import { useAoVoltar } from "../aba";
import { useCarregamento } from "../carregamento";

export function useTelaDeResumo() {
  const [periodo, mudarPeriodo] = useState(() => periodoDe("mes", new Date()));
  // o período vai com os números: enquanto os novos não chegam, os antigos dizem de quando são
  const busca = useCarregamento(`${periodo.de}/${periodo.ate}`, async () => ({
    numeros: await api.resumo(periodo),
    extenso: porExtenso(periodo),
  }));
  useAoVoltar(busca.recarregar);
  return { periodo, mudarPeriodo, busca };
}
