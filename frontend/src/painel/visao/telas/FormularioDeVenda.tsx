import {
  useFormularioDeVenda,
  type DoFormularioDeVenda,
} from "../../controle/telas/formularioDeVenda";
import { NOME_DO_CANAL } from "../../modelo/texto";
import type { Canal, Venda } from "../../modelo/tipos";
import { ItensDaVenda, Observacao, TipoEData, ValorDaVenda } from "../pecas/CamposDaVenda";
import { Folha } from "../pecas/Folha";
import { Gravar } from "../pecas/Gravar";
import { Opcoes } from "../pecas/Opcoes";

/** O canal do site vem do pedido: não se escolhe. */
const CANAIS = (["whatsapp", "instagram", "feira"] as const).map(
  (canal) => [canal, NOME_DO_CANAL[canal]] as const,
);

type PropsDoCanal = {
  venda: Venda | null;
  valor: Canal | null;
  aoMudar: (canal: Canal) => void;
  erro?: string;
};

function CampoCanal({ venda, valor, aoMudar, erro }: PropsDoCanal) {
  return (
    <div className="campo">
      Canal
      {venda?.canal === "site" ? (
        <p className="ajuda-do-campo">Site, pedido {venda.pedido_codigo}</p>
      ) : (
        <Opcoes<Canal>
          rotulo="Canal da venda"
          opcoes={CANAIS}
          valor={valor}
          aoMudar={aoMudar}
          erro={erro}
        />
      )}
    </div>
  );
}

export function FormularioDeVenda(props: DoFormularioDeVenda) {
  const { venda } = props;
  const { campos, catalogo, tabelas, gravacao, salvar, fechar } = useFormularioDeVenda(props);
  const { dados, erros, mudar } = campos;
  return (
    <Folha
      titulo={venda ? "Editar venda" : "Nova venda"}
      aoFechar={fechar}
      ocupada={gravacao.gravando}
      rodape={
        <Gravar gravacao={gravacao} aoGravar={salvar}>
          Salvar venda
        </Gravar>
      }
    >
      <ItensDaVenda {...campos} catalogo={catalogo} />
      <ValorDaVenda {...campos} tabelas={tabelas} />
      <CampoCanal
        venda={venda}
        valor={dados.canal}
        aoMudar={(canal) => mudar({ canal })}
        erro={erros.canal}
      />
      <TipoEData {...campos} />
      <Observacao {...campos} />
    </Folha>
  );
}
