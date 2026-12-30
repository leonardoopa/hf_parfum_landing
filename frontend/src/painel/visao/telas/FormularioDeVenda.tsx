import { Botao } from "../../../visao/Botao";
import { api } from "../../modelo/api";
import type { Canal, Venda, VendaEditada } from "../../modelo/tipos";
import { tabelasDe } from "../../modelo/fechamento";
import { useFormulario } from "../../controle/formulario";
import { Observacao, TipoEData, ValorDaVenda } from "../pecas/CamposDaVenda";
import { EditorDeItens } from "../pecas/EditorDeItens";
import { Falha } from "../pecas/Falha";
import { Folha } from "../pecas/Folha";
import { Opcoes } from "../pecas/Opcoes";
import { diaDe } from "../../modelo/periodo";
import { useRascunho } from "../../controle/rascunho";
import { useCarregamento } from "../../controle/carregamento";
import { NOME_DO_CANAL } from "../../modelo/texto";
import {
  fecharLancamento,
  lancamentoDe,
  lancar,
  novoLancamento,
  type Lancamento,
} from "../../modelo/vendas";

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

type Props = {
  /** Nula para lançar uma venda nova. */
  venda: Venda | null;
  aoFechar: () => void;
  aoSalvar: (salva: Venda) => void;
};

export function FormularioDeVenda({ venda, aoFechar, aoSalvar }: Props) {
  const hoje = diaDe(new Date());
  const [dados, guardar, descartar] = useRascunho<Lancamento>(`venda-${venda?.id ?? "nova"}`, () =>
    venda ? lancamentoDe(venda) : novoLancamento(hoje),
  );
  const catalogo = useCarregamento("perfumes", api.perfumes);
  const tabelas = tabelasDe(catalogo.dados);

  const gravar = (editada: VendaEditada) =>
    venda ? api.editarVenda(venda.id, editada) : lancar(editada, dados.chave);
  const { idDoBotao, gravando, erros, falha, mudar, recusar, enviar } = useFormulario(
    dados,
    guardar,
    async (editada: VendaEditada) => {
      const salva = await gravar(editada);
      descartar();
      aoSalvar(salva);
    },
  );

  const salvar = () => {
    const { venda: pronta, erros: novos } = fecharLancamento(dados, tabelas, hoje);
    if (pronta) enviar(pronta);
    else recusar(novos);
  };
  const fechar = () => {
    descartar();
    aoFechar();
  };
  const campos = { dados, erros, mudar };

  return (
    <Folha
      titulo={venda ? "Editar venda" : "Nova venda"}
      aoFechar={fechar}
      ocupada={gravando}
      rodape={
        <>
          {falha && <Falha texto={falha} />}
          <Botao id={idDoBotao} disabled={gravando} onClick={salvar}>
            {falha ? "Tentar de novo" : "Salvar venda"}
          </Botao>
        </>
      }
    >
      <EditorDeItens
        itens={dados.itens}
        // o valor sugerido muda junto, e o erro dele deixa de valer
        aoMudar={(itens) => mudar({ itens, valor: dados.valor })}
        perfumes={catalogo.dados?.perfumes ?? []}
        erro={erros.itens}
      />
      {catalogo.erro && <Falha texto={catalogo.erro.mensagem} aoTentar={catalogo.recarregar} />}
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
