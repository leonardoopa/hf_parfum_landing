import { useId } from "react";
import { aCombinar, faltam, tabelaDe, tipoDe, unidades } from "../../dominio/sacola";
import {
  avisoDeValorACombinar,
  plural,
  precosEscritos,
  situacaoDoAtacado,
  totalEscrito,
} from "../../dominio/texto";
import { useCatalogo } from "../contexto";
import { AvisoDeEnvio } from "./AvisoDeEnvio";
import { BotaoEnviar } from "./BotaoEnviar";
import { useSacola } from "./loja";
import { Medidor } from "./Medidor";
import "./ResumoDaSacola.css";

/** Com `soAtacado`, a sacola segue a página de atacado: só soma e envia a partir do mínimo. */
export function ResumoDaSacola({ soAtacado }: { soAtacado: boolean }) {
  const catalogo = useCatalogo();
  const { precos_atacado, minimo_atacado: minimo } = catalogo;
  const { itens, esvaziar } = useSacola();
  const recado = useId();
  const atacado = tipoDe(itens, minimo) === "atacado";
  const tabela = tabelaDe(itens, catalogo);
  const pendentes = aCombinar(itens, tabela);
  const falta = faltam(itens, minimo);
  const soma = unidades(itens);
  const noAtacado = `Preço de atacado: ${precosEscritos(precos_atacado)}. ${avisoDeValorACombinar(pendentes)}`;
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
          {(atacado || !soAtacado) && (
            <b className={pendentes.length > 0 ? "resumo-parcial" : undefined}>
              {totalEscrito(itens, tabela)}
            </b>
          )}
        </p>
      </div>
      <BotaoEnviar minimo={soAtacado ? minimo : 1} motivo={recado}>
        Enviar pelo WhatsApp
      </BotaoEnviar>
      <AvisoDeEnvio aoEsvaziar={esvaziar} />
    </div>
  );
}
