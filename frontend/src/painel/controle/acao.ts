import { useState } from "react";
import { comoErroDaApi, type ErroDaApi } from "../modelo/cliente";

const PARADA = { rodando: false, erro: null };

/** Uma escrita por vez: diz se está rodando e guarda o erro da última. */
export function useAcao<Args extends unknown[]>(acao: (...args: Args) => Promise<void>) {
  const [estado, setEstado] = useState<{ rodando: boolean; erro: ErroDaApi | null }>(PARADA);

  const rodar = (...args: Args) => {
    setEstado({ rodando: true, erro: null });
    return acao(...args).then(
      () => setEstado(PARADA),
      (falha: unknown) => setEstado({ rodando: false, erro: comoErroDaApi(falha) }),
    );
  };
  const esquecerErro = () => setEstado((atual) => (atual.rodando ? atual : PARADA));
  return { ...estado, rodar, esquecerErro };
}
