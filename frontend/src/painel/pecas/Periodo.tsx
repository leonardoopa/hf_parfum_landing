import { useState } from "react";
import { diaDe, periodoDe, type Atalho, type Periodo as Intervalo } from "../periodo";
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

  const escolher = (nova: Escolha) => {
    setEscolha(nova);
    if (nova === "datas") setDatas(valor);
    else aoMudar(periodoDe(nova, new Date()));
  };
  const mudarData = (mudanca: Partial<Intervalo>) => {
    const novas = { ...datas, ...mudanca };
    setDatas(novas);
    if (novas.de && novas.ate && novas.de <= novas.ate) aoMudar(novas);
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
                max={diaDe(new Date())}
                value={datas[ponta]}
                onChange={(evento) => mudarData({ [ponta]: evento.target.value })}
              />
            </label>
          ))}
          {datas.de > datas.ate && datas.ate && (
            <p className="erro-do-campo" role="alert">
              A primeira data precisa vir antes da última.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
