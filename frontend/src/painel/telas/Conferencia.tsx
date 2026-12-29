import { useState } from "react";
import type { Precos } from "../../dominio/tipos";
import { Botao } from "../../ui/Botao";
import { api, type Fechamento, type Pedido, type Venda } from "../api";
import { fechar, SEM_PRECOS, type Conferencia as Dados } from "../fechamento";
import { useFormulario } from "../formulario";
import { Observacao, TipoEData, ValorDaVenda } from "../pecas/CamposDaVenda";
import { EditorDeItens } from "../pecas/EditorDeItens";
import { Falha } from "../pecas/Falha";
import { Folha } from "../pecas/Folha";
import { diaDe, quando } from "../periodo";
import { seConflito, useCarregamento } from "../requisicoes";
import { avisoDeTotal } from "../texto";
import "./Conferencia.css";

/** Vale o preço da época do pedido. O atual serve só para o tamanho que ele não tinha. */
function precosPara(pedido: Pedido, atuais: Precos = SEM_PRECOS): Precos {
  const daEpoca = Object.fromEntries(pedido.itens.map(({ ml, preco }) => [ml, preco]));
  return { ...atuais, ...daEpoca };
}

/** A venda é do dia em que o dono a fecha, não do dia em que o pedido chegou. */
const inicial = ({ itens }: Pedido): Dados => ({
  itens,
  tipo: null,
  valor: null,
  data: diaDe(new Date()),
  observacao: "",
});

type Props = {
  pedido: Pedido;
  aoFechar: () => void;
  aoVender: (venda: Venda) => void;
  /** O pedido já estava vendido: em outra aba, por exemplo. */
  aoConflito: () => void;
};

export function Conferencia({ pedido, aoFechar, aoVender, aoConflito }: Props) {
  const [dados, guardar] = useState(() => inicial(pedido));
  const catalogo = useCarregamento("perfumes", api.perfumes);
  const { idDoBotao, gravando, erros, falha, mudar, recusar, enviar } = useFormulario(
    dados,
    guardar,
    (fechamento: Fechamento) =>
      api.marcarVendido(pedido.id, fechamento).then(aoVender).catch(seConflito(aoConflito)),
  );
  const precos = precosPara(pedido, catalogo.dados?.precos);
  const aviso = avisoDeTotal(pedido);
  const campos = { dados, erros, mudar };

  const confirmar = () => {
    const { fechamento, erros: novos } = fechar(dados, precos, diaDe(new Date()));
    if (fechamento) enviar(fechamento);
    else recusar(novos);
  };

  return (
    <Folha
      titulo="Conferir venda"
      subtitulo={`Pedido ${pedido.codigo}. ${quando(pedido.criado_em, new Date())}`}
      aoFechar={aoFechar}
      ocupada={gravando}
      rodape={
        <>
          {falha && <Falha texto={falha} />}
          <Botao id={idDoBotao} disabled={gravando} onClick={confirmar}>
            {falha ? "Tentar de novo" : "Confirmar venda"}
          </Botao>
        </>
      }
    >
      {aviso && <p className="conferencia-aviso">{aviso}</p>}
      <ValorDaVenda {...campos} precos={precos} />
      <EditorDeItens
        itens={dados.itens}
        // o valor sugerido muda junto, e o erro dele deixa de valer
        aoMudar={(itens) => mudar({ itens, valor: dados.valor })}
        perfumes={catalogo.dados?.perfumes ?? []}
        erro={erros.itens}
      />
      {catalogo.erro && <Falha texto={catalogo.erro.mensagem} aoTentar={catalogo.recarregar} />}
      <TipoEData {...campos} />
      <Observacao {...campos} />
    </Folha>
  );
}
