import { reais } from "../../dominio/dinheiro";
import { faltam, tipoDe, total, unidades } from "../../dominio/sacola";
import { plural } from "../../dominio/texto";
import { Botao } from "../../ui/Botao";
import { useCatalogo } from "../contexto";
import { BotaoEnviar } from "./BotaoEnviar";
import { useSacola } from "./loja";
import "./ResumoDaSacola.css";

export function ResumoDaSacola() {
  const { precos, minimo_atacado: minimo } = useCatalogo();
  const { itens, esvaziar, pedidoAtual } = useSacola();
  const atacado = tipoDe(itens, minimo) === "atacado";
  const falta = faltam(itens, minimo);
  const soma = unidades(itens);
  const { codigo, enviadoEm } = pedidoAtual(precos);
  return (
    <div className="resumo">
      <div role="status">
        <p>
          {atacado
            ? "O preço de atacado é melhor, e a loja informa o valor por unidade no WhatsApp."
            : `${plural(falta, "Falta", "Faltam")} ${falta} para o preço de atacado.`}
        </p>
        <progress className="resumo-medidor" aria-hidden="true" value={soma} max={minimo} />
        <p className="resumo-total">
          <span>
            {soma} {plural(soma, "unidade", "unidades")}
          </span>
          <b>{atacado ? "Atacado" : reais(total(itens, precos))}</b>
        </p>
      </div>
      <BotaoEnviar>Enviar pelo WhatsApp</BotaoEnviar>
      {enviadoEm !== null && (
        <div className="resumo-enviado">
          <p role="status">Pedido {codigo} aberto no WhatsApp</p>
          <Botao variante="contorno" onClick={esvaziar}>
            Esvaziar sacola
          </Botao>
        </div>
      )}
    </div>
  );
}
