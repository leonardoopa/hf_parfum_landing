import { useSyncExternalStore } from "react";
import { criarLoja } from "../modelo/loja";

let daPagina: ReturnType<typeof criarLoja> | undefined;

export function useSacola() {
  const loja = (daPagina ??= criarLoja());
  const estado = useSyncExternalStore(loja.assinar, loja.estado);
  const { mudar, definir, por, esquecerPosto, esvaziar } = loja;
  const { conferir, pedidoAtual, marcarEnviado } = loja;
  const acoes = { mudar, definir, por, esquecerPosto, esvaziar };
  return { ...estado, ...acoes, conferir, pedidoAtual, marcarEnviado };
}
