import { useId } from "react";
import { reais } from "../../dominio/dinheiro";
import { faltam, tipoDe, total, unidades } from "../../dominio/sacola";
import { plural, situacaoDoAtacado } from "../../dominio/texto";
import { useCatalogo } from "../contexto";
import { AvisoDeEnvio } from "./AvisoDeEnvio";
import { BotaoEnviar } from "./BotaoEnviar";
import { useSacola } from "./loja";
import { Medidor } from "./Medidor";
import "./ResumoDaSacola.css";

const NO_ATACADO = "O preço de atacado é melhor, e a loja informa o valor por unidade no WhatsApp.";

/** Com `soAtacado`, a sacola segue a página de atacado: sem preço, e só envia a partir do mínimo. */
export function ResumoDaSacola({ soAtacado }: { soAtacado: boolean }) {
  const { precos, minimo_atacado: minimo } = useCatalogo();
  const { itens, esvaziar } = useSacola();
  const recado = useId();
  const atacado = tipoDe(itens, minimo) === "atacado";
  const falta = faltam(itens, minimo);
  const soma = unidades(itens);
  const noVarejo = soAtacado
    ? situacaoDoAtacado(soma, minimo)
    : `${plural(falta, "Falta", "Faltam")} ${falta} para o preço de atacado.`;
  return (
    <div className="resumo">
      <div role="status">
        <p id={recado}>{atacado ? NO_ATACADO : noVarejo}</p>
        <Medidor soma={soma} minimo={minimo} />
        <p className="resumo-total">
          <span>
            {soma} {plural(soma, "unidade", "unidades")}
          </span>
          {atacado && <b>Atacado</b>}
          {!atacado && !soAtacado && <b className="resumo-preco">{reais(total(itens, precos))}</b>}
        </p>
      </div>
      <BotaoEnviar minimo={soAtacado ? minimo : 1} motivo={recado}>
        Enviar pelo WhatsApp
      </BotaoEnviar>
      <AvisoDeEnvio aoEsvaziar={esvaziar} />
    </div>
  );
}
