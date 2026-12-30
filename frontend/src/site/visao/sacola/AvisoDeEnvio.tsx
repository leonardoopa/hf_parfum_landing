import { tabelaDe } from "../../../modelo/sacola";
import { Botao } from "../../../visao/Botao";
import { useCatalogo } from "../../controle/contexto";
import "./AvisoDeEnvio.css";
import { useSacola } from "../../modelo/loja";

/** Some quando a sacola muda, porque o próximo envio já é outro pedido. */
export function AvisoDeEnvio({ aoEsvaziar }: { aoEsvaziar: () => void }) {
  const catalogo = useCatalogo();
  const { itens, pedidoAtual } = useSacola();
  const pedido = itens.length > 0 ? pedidoAtual(tabelaDe(itens, catalogo)) : null;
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
