import { useState } from "react";
import { api } from "../../modelo/api";
import { seConflito } from "../../modelo/cliente";
import type { PerfumePainel } from "../../modelo/tipos";
import { useAcao } from "../acao";

/** Um pedido pode ter chegado depois que a tela abriu: quem diz se ainda dá para apagar é o servidor. */
export function useApagarPerfume({ codigo, usado }: PerfumePainel, aoApagar: () => void) {
  const [emUso, setEmUso] = useState(usado);
  const { rodar, ...acao } = useAcao(() =>
    api
      .excluirPerfume(codigo)
      .then(aoApagar)
      .catch(seConflito(() => setEmUso(true))),
  );
  return { ...acao, emUso, apagar: rodar };
}
