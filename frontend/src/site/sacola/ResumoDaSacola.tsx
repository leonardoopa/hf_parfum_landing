import { reais } from "../../dominio/dinheiro";
import { faltam, tipoDe, total, unidades } from "../../dominio/sacola";
import { plural } from "../../dominio/texto";
import { useCatalogo } from "../contexto";
import { AvisoDeEnvio } from "./AvisoDeEnvio";
import { BotaoEnviar } from "./BotaoEnviar";
import { useSacola } from "./loja";
import { Medidor } from "./Medidor";
import "./ResumoDaSacola.css";

export function ResumoDaSacola() {
  const { precos, minimo_atacado: minimo } = useCatalogo();
  const { itens, esvaziar } = useSacola();
  const atacado = tipoDe(itens, minimo) === "atacado";
  const falta = faltam(itens, minimo);
  const soma = unidades(itens);
  return (
    <div className="resumo">
      <div role="status">
        <p>
          {atacado
            ? "O preço de atacado é melhor, e a loja informa o valor por unidade no WhatsApp."
            : `${plural(falta, "Falta", "Faltam")} ${falta} para o preço de atacado.`}
        </p>
        <Medidor soma={soma} minimo={minimo} />
        <p className="resumo-total">
          <span>
            {soma} {plural(soma, "unidade", "unidades")}
          </span>
          {atacado ? <b>Atacado</b> : <b className="resumo-preco">{reais(total(itens, precos))}</b>}
        </p>
      </div>
      <BotaoEnviar>Enviar pelo WhatsApp</BotaoEnviar>
      <AvisoDeEnvio aoEsvaziar={esvaziar} />
    </div>
  );
}
