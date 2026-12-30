import { useState } from "react";
import { flushSync } from "react-dom";
import { api } from "../modelo/api";
import type { Venda } from "../modelo/tipos";
import { focarSeSolto } from "./foco";
import { idDaVenda } from "../visao/pecas/LinhaDeVenda";
import { reaisNaFrase } from "../modelo/texto";
import { cabeNoFiltro, dadosDe, type FiltroDeVendas, type useVendas } from "../modelo/vendas";

/** O que acabou de mudar. `voltar` devolve a venda como ela era, ou nada se ela não existia. */
type Feito = { venda: Venda; texto: string; voltar: () => Promise<Venda | null> };

const FORA_DO_FILTRO = " Ela está fora do período ou do canal escolhido.";

/** Mostra na lista o que foi salvo ou excluído, e desfaz a última mudança. */
export function useMudancas(
  { colocar, tirar }: Pick<ReturnType<typeof useVendas>, "colocar" | "tirar">,
  filtro: FiltroDeVendas,
) {
  const [feito, setFeito] = useState<(Feito & { vez: number }) | null>(null);
  const anunciar = (novo: Feito) =>
    setFeito((anterior) => ({ ...novo, vez: (anterior?.vez ?? 0) + 1 }));

  const salvar = (salva: Venda, anterior: Venda | null) => {
    colocar(salva);
    anunciar({
      venda: salva,
      texto:
        `Venda de ${reaisNaFrase(salva.valor)} salva.` +
        (cabeNoFiltro(salva, filtro) ? "" : FORA_DO_FILTRO),
      voltar: () =>
        anterior
          ? api.editarVenda(anterior.id, dadosDe(anterior))
          : api.excluirVenda(salva.id).then(() => null),
    });
  };

  const excluir = async (venda: Venda) => {
    await api.excluirVenda(venda.id);
    tirar(venda.id);
    const { valor, pedido_codigo } = venda;
    anunciar({
      venda,
      texto:
        `Venda de ${reaisNaFrase(valor)} excluída.` +
        (pedido_codigo ? ` O pedido ${pedido_codigo} voltou para aguardando.` : ""),
      voltar: () => api.restaurarVenda(venda.id),
    });
  };

  const desfazer = async ({ venda, voltar }: Feito) => {
    const anterior = await voltar();
    flushSync(() => {
      if (anterior) colocar(anterior);
      else tirar(venda.id);
      setFeito(null);
    });
    focarSeSolto(idDaVenda(venda.id));
  };

  return { feito, salvar, excluir, desfazer };
}
