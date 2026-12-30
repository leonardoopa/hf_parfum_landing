import { useConferencia, type DaConferencia } from "../../controle/telas/conferencia";
import { quando } from "../../modelo/periodo";
import { avisoDeTotal } from "../../modelo/texto";
import { ItensDaVenda, Observacao, TipoEData, ValorDaVenda } from "../pecas/CamposDaVenda";
import { Folha } from "../pecas/Folha";
import { Gravar } from "../pecas/Gravar";
import "./Conferencia.css";

export function Conferencia({ aoFechar, ...props }: DaConferencia & { aoFechar: () => void }) {
  const { pedido } = props;
  const { campos, catalogo, tabelas, gravacao, confirmar } = useConferencia(props);
  const aviso = avisoDeTotal(pedido);
  return (
    <Folha
      titulo="Conferir venda"
      subtitulo={`Pedido ${pedido.codigo}. ${quando(pedido.criado_em, new Date())}`}
      aoFechar={aoFechar}
      ocupada={gravacao.gravando}
      rodape={
        <Gravar gravacao={gravacao} aoGravar={confirmar}>
          Confirmar venda
        </Gravar>
      }
    >
      {aviso && <p className="conferencia-aviso">{aviso}</p>}
      <ValorDaVenda {...campos} tabelas={tabelas} />
      <ItensDaVenda {...campos} catalogo={catalogo} />
      <TipoEData {...campos} />
      <Observacao {...campos} />
    </Folha>
  );
}
