import { api } from "../../modelo/api";
import { tabelasDe } from "../../modelo/fechamento";
import { diaDe } from "../../modelo/periodo";
import type { Venda, VendaEditada } from "../../modelo/tipos";
import {
  fecharLancamento,
  lancamentoDe,
  lancar,
  novoLancamento,
  type Lancamento,
} from "../../modelo/vendas";
import { useCatalogoDoPainel } from "../catalogo";
import { useFormulario } from "../formulario";
import { useRascunho } from "../rascunho";

export type DoFormularioDeVenda = {
  /** Nula para lançar uma venda nova. */
  venda: Venda | null;
  aoFechar: () => void;
  aoSalvar: (salva: Venda) => void;
};

export function useFormularioDeVenda({ venda, aoFechar, aoSalvar }: DoFormularioDeVenda) {
  const hoje = diaDe(new Date());
  const [dados, guardar, descartar] = useRascunho<Lancamento>(`venda-${venda?.id ?? "nova"}`, () =>
    venda ? lancamentoDe(venda) : novoLancamento(hoje),
  );
  const catalogo = useCatalogoDoPainel();
  const tabelas = tabelasDe(catalogo.dados);

  const gravar = (editada: VendaEditada) =>
    venda ? api.editarVenda(venda.id, editada) : lancar(editada, dados.chave);
  const { mudar, erros, recusar, enviar, ...gravacao } = useFormulario(
    dados,
    guardar,
    async (editada: VendaEditada) => {
      const salva = await gravar(editada);
      descartar();
      aoSalvar(salva);
    },
  );

  return {
    campos: { dados, erros, mudar },
    catalogo,
    tabelas,
    gravacao,
    salvar: () => {
      const { venda: pronta, erros: novos } = fecharLancamento(dados, tabelas, hoje);
      if (pronta) enviar(pronta);
      else recusar(novos);
    },
    fechar: () => {
      descartar();
      aoFechar();
    },
  };
}
