import { useEffect, useRef, useState } from "react";
import { tabelaDe, unidades } from "../../modelo/sacola";
import type { Item } from "../../modelo/tipos";
import { useCatalogo } from "./contexto";
import { useRota } from "./rota";
import { useSacola } from "./sacola";

export const ABRIDOR_DA_SACOLA = "abrir-sacola";

/** O painel lateral: o que mostra, e como abre e fecha. */
export function usePainelDaSacola() {
  const catalogo = useCatalogo();
  const { itens, conferir, esquecerPosto } = useSacola();
  const [retirados, setRetirados] = useState<Item[]>([]);
  const painel = useRef<HTMLDialogElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const soAtacado = useRota() === "atacado";
  const fechar = () => painel.current?.close();

  // a linha removida leva junto o controle que tinha o foco
  useEffect(() => {
    if (painel.current?.open && document.activeElement === document.body) titulo.current?.focus();
  }, [itens.length]);

  return {
    painel,
    titulo,
    itens,
    soma: unidades(itens),
    retirados,
    soAtacado,
    tabela: soAtacado ? catalogo.precos_atacado : tabelaDe(itens, catalogo),
    abrir: () => {
      esquecerPosto();
      setRetirados(conferir(catalogo));
      painel.current?.showModal();
    },
    fechar,
    // no atacado a lista já está atrás da sacola
    verPerfumes: () => {
      fechar();
      document.getElementById("perfumes")?.scrollIntoView();
    },
    // quem abriu pode ter sido o aviso, que já sumiu: o foco vai ao botão do cabeçalho
    devolverFoco: () => document.getElementById(ABRIDOR_DA_SACOLA)?.focus(),
  };
}
