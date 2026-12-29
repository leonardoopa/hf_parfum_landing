import { Botao } from "../../ui/Botao";
import { useCatalogo } from "../contexto";
import "./AvisoDeEnvio.css";
import { useSacola } from "./loja";

/** Some quando a sacola muda, porque o próximo envio já é outro pedido. */
export function AvisoDeEnvio({ aoEsvaziar }: { aoEsvaziar: () => void }) {
  const { precos } = useCatalogo();
  const { itens, pedidoAtual } = useSacola();
  const pedido = itens.length > 0 ? pedidoAtual(precos) : null;
  const enviado = pedido !== null && pedido.enviadoEm !== null;
  return (
    // a região fica na página mesmo vazia: leitor de tela só lê o que muda dentro dela
    <div className={enviado ? "envio" : undefined}>
      <p role="status">{enviado && `Pedido ${pedido.codigo} aberto no WhatsApp`}</p>
      {enviado && (
        <Botao variante="contorno" onClick={aoEsvaziar}>
          Esvaziar sacola
        </Botao>
      )}
    </div>
  );
}
