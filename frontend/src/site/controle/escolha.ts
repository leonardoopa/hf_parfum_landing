import { useRef, useState } from "react";
import { LIMITE_POR_ITEM, quantidade, TAMANHOS } from "../../modelo/sacola";
import type { Ml, Perfume } from "../../modelo/tipos";
import { useCatalogo } from "./contexto";
import { useSacola } from "./sacola";

/** O tamanho e a quantidade de um perfume antes de ir para a sacola. */
export function useEscolha({ codigo, esgotado }: Perfume, aoTerminar: () => void) {
  const { precos } = useCatalogo();
  const { itens, por } = useSacola();
  const [ml, escolherTamanho] = useState<Ml>(
    () => TAMANHOS.find((tamanho) => !esgotado.includes(tamanho)) ?? 100,
  );
  const [pedida, setPedida] = useState(1);
  // a folha ainda recebe toques enquanto desce
  const feito = useRef(false);

  const semEstoque = esgotado.includes(ml);
  /** Quantas ainda cabem na sacola, deste tamanho. */
  const sobra = LIMITE_POR_ITEM - quantidade(itens, codigo, ml);
  const qtd = Math.max(1, Math.min(pedida, sobra));

  return {
    precos,
    ml,
    escolherTamanho,
    semEstoque,
    sobra,
    pedida,
    qtd,
    pedir: (nova: number) => setPedida(Math.min(nova, sobra)),
    porNaSacola: () => {
      if (feito.current) return;
      feito.current = true;
      por(codigo, ml, qtd);
      aoTerminar();
    },
  };
}
