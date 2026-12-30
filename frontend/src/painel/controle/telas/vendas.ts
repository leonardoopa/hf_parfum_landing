import { useState } from "react";
import { periodoDe } from "../../modelo/periodo";
import { NOME_DO_CANAL, umDe } from "../../modelo/texto";
import type { Canal, Venda } from "../../modelo/tipos";
import { useAoVoltar } from "../aba";
import { useMudancas } from "../mudancas";
import { useRascunho } from "../rascunho";
import { mudarParametro, useNoHistorico, useRota } from "../rotas";
import { useVendas } from "../vendas";

export const filtrarPorCanal = (canal: Canal | "") => mudarParametro("canal", canal || null);

export function useTelaDeVendas() {
  const { parametros } = useRota();
  const canal = umDe(NOME_DO_CANAL, parametros.get("canal"));
  const nova = parametros.has("nova");
  const [periodo, mudarPeriodo] = useState(() => periodoDe("mes", new Date()));
  const filtro = { ...periodo, canal };
  const lista = useVendas(filtro);
  const { recarregar } = lista;
  const { feito, salvar, excluir, desfazer } = useMudancas(lista, filtro);
  // a venda fica guardada inteira: depois de recarregar, ela pode não estar na primeira página
  const [editando, editar] = useRascunho<Venda | null>("venda-aberta", () => null);
  useAoVoltar(recarregar);

  const aberta = nova ? null : editando;
  const fechar = () => (nova ? mudarParametro("nova", null) : editar(null));
  useNoHistorico(() => {
    editar(null);
    recarregar();
  });

  return {
    canal,
    periodo,
    mudarPeriodo,
    lista,
    editar,
    excluir,
    feito,
    desfazer,
    comFormulario: nova || aberta !== null,
    aberta,
    // sem resposta ao salvar, a venda pode ter sido gravada: a lista precisa mostrar
    desistir: () => {
      fechar();
      recarregar();
    },
    terminar: (salva: Venda) => {
      fechar();
      salvar(salva, aberta);
    },
  };
}
