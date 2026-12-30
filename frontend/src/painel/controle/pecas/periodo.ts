import { useEffect, useEffectEvent, useState } from "react";
import {
  diaDe,
  periodoDe,
  problemaDoPeriodo,
  type Atalho,
  type Periodo,
} from "../../modelo/periodo";
import { useAoVoltar } from "../aba";

export type Escolha = Atalho | "datas";

/** `aoMudar` só recebe períodos válidos. `valor` começa no mês atual. */
export function useEscolhaDePeriodo(valor: Periodo, aoMudar: (periodo: Periodo) => void) {
  const [escolha, setEscolha] = useState<Escolha>("mes");
  const [datas, setDatas] = useState(valor);
  const hoje = diaDe(new Date());

  // a tela pode estar aberta desde ontem: "Hoje" e "Este mês" acompanham o dia
  const acertar = () => {
    if (escolha === "datas") return;
    const atual = periodoDe(escolha, new Date());
    if (atual.de !== valor.de || atual.ate !== valor.ate) aoMudar(atual);
  };
  const acertarAoAparecer = useEffectEvent(acertar);
  useEffect(() => acertarAoAparecer(), []);
  useAoVoltar(acertar);

  return {
    escolha,
    datas,
    hoje,
    problema: problemaDoPeriodo(datas, hoje),
    escolher: (nova: Escolha) => {
      setEscolha(nova);
      if (nova === "datas") setDatas(valor);
      else aoMudar(periodoDe(nova, new Date()));
    },
    mudarData: (mudanca: Partial<Periodo>) => {
      const novas = { ...datas, ...mudanca };
      setDatas(novas);
      if (!problemaDoPeriodo(novas, hoje)) aoMudar(novas);
    },
  };
}
