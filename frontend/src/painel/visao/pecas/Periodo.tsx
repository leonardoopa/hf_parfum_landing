import { useEffect, useEffectEvent, useState } from "react";
import {
  diaDe,
  periodoDe,
  PRIMEIRO_DIA,
  problemaDoPeriodo,
  type Atalho,
  type Periodo as Intervalo,
} from "../../modelo/periodo";
import { useAoVoltar } from "../../controle/requisicoes";
import { Opcoes } from "./Opcoes";
import "./Periodo.css";

type Escolha = Atalho | "datas";

const ESCOLHAS = [
  ["hoje", "Hoje"],
  ["7dias", "7 dias"],
  ["mes", "Este mês"],
  ["datas", "Datas"],
] as const;

type Props = {
  /** Começa no mês atual: `periodoDe("mes", new Date())`. */
  valor: Intervalo;
  /** Só recebe períodos válidos. */
  aoMudar: (periodo: Intervalo) => void;
};

export function Periodo({ valor, aoMudar }: Props) {
  const [escolha, setEscolha] = useState<Escolha>("mes");
  const [datas, setDatas] = useState(valor);
  const hoje = diaDe(new Date());
  const problema = problemaDoPeriodo(datas, hoje);

  // a tela pode estar aberta desde ontem: "Hoje" e "Este mês" acompanham o dia
  const acertar = () => {
    if (escolha === "datas") return;
    const atual = periodoDe(escolha, new Date());
    if (atual.de !== valor.de || atual.ate !== valor.ate) aoMudar(atual);
  };
  const acertarAoAparecer = useEffectEvent(acertar);
  useEffect(() => acertarAoAparecer(), []);
  useAoVoltar(acertar);

  const escolher = (nova: Escolha) => {
    setEscolha(nova);
    if (nova === "datas") setDatas(valor);
    else aoMudar(periodoDe(nova, new Date()));
  };
  const mudarData = (mudanca: Partial<Intervalo>) => {
    const novas = { ...datas, ...mudanca };
    setDatas(novas);
    if (!problemaDoPeriodo(novas, hoje)) aoMudar(novas);
  };

  return (
    <div className="periodo">
      <Opcoes rotulo="Período" opcoes={ESCOLHAS} valor={escolha} aoMudar={escolher} />
      {escolha === "datas" && (
        <div className="periodo-datas">
          {(["de", "ate"] as const).map((ponta) => (
            <label key={ponta} className="campo">
              {ponta === "de" ? "De" : "Até"}
              <input
                type="date"
                min={PRIMEIRO_DIA}
                max={hoje}
                value={datas[ponta]}
                onChange={(evento) => mudarData({ [ponta]: evento.target.value })}
              />
            </label>
          ))}
          {problema && (
            <p className="erro-do-campo" role="alert">
              {problema}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
