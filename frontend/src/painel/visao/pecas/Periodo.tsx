import { useEscolhaDePeriodo } from "../../controle/pecas/periodo";
import { PRIMEIRO_DIA, type Periodo as Intervalo } from "../../modelo/periodo";
import { Opcoes } from "./Opcoes";
import "./Periodo.css";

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
  const { escolha, datas, hoje, problema, escolher, mudarData } = useEscolhaDePeriodo(
    valor,
    aoMudar,
  );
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
