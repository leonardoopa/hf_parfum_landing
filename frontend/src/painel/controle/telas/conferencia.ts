import { useState } from "react";
import { api } from "../../modelo/api";
import { seConflito } from "../../modelo/cliente";
import { conferenciaDe, daEpoca, fechar, tabelasDe } from "../../modelo/fechamento";
import { diaDe } from "../../modelo/periodo";
import type { Fechamento, Pedido, Venda } from "../../modelo/tipos";
import { useCatalogoDoPainel } from "../catalogo";
import { useFormulario } from "../formulario";

export type DaConferencia = {
  pedido: Pedido;
  aoVender: (venda: Venda) => void;
  /** O pedido já estava vendido: em outra aba, por exemplo. */
  aoConflito: () => void;
};

export function useConferencia({ pedido, aoVender, aoConflito }: DaConferencia) {
  const [dados, guardar] = useState(() => conferenciaDe(pedido, diaDe(new Date())));
  const catalogo = useCatalogoDoPainel();
  const tabelas = daEpoca(pedido, tabelasDe(catalogo.dados));
  const { mudar, erros, recusar, enviar, ...gravacao } = useFormulario(
    dados,
    guardar,
    (fechamento: Fechamento) =>
      api.marcarVendido(pedido.id, fechamento).then(aoVender).catch(seConflito(aoConflito)),
  );

  const confirmar = () => {
    const { fechamento, erros: novos } = fechar(dados, tabelas, diaDe(new Date()));
    if (fechamento) enviar(fechamento);
    else recusar(novos);
  };
  return { campos: { dados, erros, mudar }, catalogo, tabelas, gravacao, confirmar };
}
