import { Botao } from "../../../visao/Botao";
import { usePedidoEnviado } from "../../controle/envio";
import "./AvisoDeEnvio.css";

/** Some quando a sacola muda, porque o próximo envio já é outro pedido. */
export function AvisoDeEnvio({ aoEsvaziar }: { aoEsvaziar: () => void }) {
  const enviado = usePedidoEnviado();
  return (
    // a região fica na página mesmo vazia: leitor de tela só lê o que muda dentro dela
    <div className={enviado ? "envio" : undefined}>
      <p role="status">{enviado && `Pedido ${enviado.codigo} aberto no WhatsApp`}</p>
      {enviado && (
        <Botao variante="contorno" onClick={aoEsvaziar}>
          Esvaziar sacola
        </Botao>
      )}
    </div>
  );
}
