import { useState } from "react";
import type { Ml } from "../../../modelo/tipos";
import { mudarEsgotado } from "../../modelo/perfumes";
import type { PerfumePainel } from "../../modelo/tipos";
import { useAcao } from "../acao";

export function useEsgotado(perfume: PerfumePainel, aoMudar: (perfume: PerfumePainel) => void) {
  const [escolhido, setEscolhido] = useState<Ml[]>([]);
  const { rodando, erro, rodar } = useAcao(async (esgotado: Ml[]) =>
    aoMudar(await mudarEsgotado(perfume, esgotado)),
  );
  // a chave muda no toque; se a gravação falhar, volta
  const esgotado = rodando ? escolhido : perfume.esgotado;

  const marcar = (ml: Ml, sim: boolean) => {
    const novo = sim ? [...esgotado, ml] : esgotado.filter((tamanho) => tamanho !== ml);
    setEscolhido(novo);
    void rodar(novo);
  };
  return { esgotado, marcar, gravando: rodando, erro };
}
