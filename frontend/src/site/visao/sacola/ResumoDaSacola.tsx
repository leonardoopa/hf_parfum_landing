import { useId } from "react";
import { reais } from "../../../modelo/dinheiro";
import { faltam, tabelaDe, tipoDe, total, unidades } from "../../../modelo/sacola";
import { plural, precosEscritos, situacaoDoAtacado } from "../../../modelo/texto";
import { useCatalogo } from "../../controle/contexto";
import { AvisoDeEnvio } from "./AvisoDeEnvio";
import { BotaoEnviar } from "./BotaoEnviar";
import { useSacola } from "../../controle/sacola";
import { Medidor } from "./Medidor";
import "./ResumoDaSacola.css";

/** Com `soAtacado`, a sacola segue a página de atacado: só soma e envia a partir do mínimo. */
export function ResumoDaSacola({ soAtacado }: { soAtacado: boolean }) {
  const catalogo = useCatalogo();
  const { precos_atacado, minimo_atacado: minimo } = catalogo;
  const { itens, esvaziar } = useSacola();
  const recado = useId();
  const atacado = tipoDe(itens, minimo) === "atacado";
  const falta = faltam(itens, minimo);
  const soma = unidades(itens);
  const noAtacado = `Preço de atacado: ${precosEscritos(precos_atacado)}.`;
  const noVarejo = soAtacado
    ? situacaoDoAtacado(soma, minimo)
    : `${plural(falta, "Falta", "Faltam")} ${falta} para o preço de atacado.`;
  return (
    <div className="resumo">
      <div role="status">
        <p id={recado}>{atacado ? noAtacado : noVarejo}</p>
        <Medidor soma={soma} minimo={minimo} />
        <p className="resumo-total">
          <span>
            {soma} {plural(soma, "unidade", "unidades")}
          </span>
          {(atacado || !soAtacado) && <b>{reais(total(itens, tabelaDe(itens, catalogo)))}</b>}
        </p>
      </div>
      <BotaoEnviar minimo={soAtacado ? minimo : 1} motivo={recado}>
        Enviar pelo WhatsApp
      </BotaoEnviar>
      <AvisoDeEnvio aoEsvaziar={esvaziar} />
    </div>
  );
}
