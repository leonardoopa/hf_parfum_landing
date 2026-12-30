import { useSyncExternalStore } from "react";
import { aindaVale, pedidoPara, type PedidoAberto } from "../../dominio/pedido";
import * as sacola from "../../dominio/sacola";
import type { Catalogo, Item, Ml, Tabela } from "../../dominio/tipos";
import { CHAVE, gravar, ler, type Guardado } from "./guardado";

export type EstadoDaSacola = {
  itens: Item[];
  enviado: PedidoAberto | null;
  /** O que a última escolha pôs, para o aviso. Não é guardado no aparelho. */
  posto: Item | null;
};

function armazemDoAparelho(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

export function criarLoja(armazem = armazemDoAparelho()) {
  let guardado = ler(armazem);
  let estado: EstadoDaSacola = { itens: guardado.itens, enviado: guardado.enviado, posto: null };
  const ouvintes = new Set<() => void>();

  const publicar = (posto = estado.posto) => {
    const { itens, enviado } = guardado;
    // o aviso não fala de um item que já saiu
    const ficou = posto && sacola.quantidade(itens, posto.codigo, posto.ml) > 0;
    estado = { itens, enviado, posto: ficou ? posto : null };
    ouvintes.forEach((ouvir) => ouvir());
  };
  const salvar = (mudanca: Partial<Guardado>) => {
    guardado = { ...guardado, ...mudanca };
    gravar(armazem, guardado);
  };
  const alterar = (mudanca: Partial<Guardado>) => {
    salvar(mudanca);
    publicar();
  };

  // Só avisa se a tela mudaria: o rascunho de outra aba não pode provocar outra escrita aqui.
  const naTela = ({ itens, enviado }: Pick<EstadoDaSacola, "itens" | "enviado">) =>
    JSON.stringify([itens, enviado]);
  window.addEventListener("storage", ({ key }) => {
    if (key !== null && key !== CHAVE) return;
    guardado = ler(armazem);
    if (naTela(guardado) !== naTela(estado)) publicar();
  });

  return {
    estado: () => estado,
    assinar(ouvir: () => void) {
      ouvintes.add(ouvir);
      return () => void ouvintes.delete(ouvir);
    },
    mudar: (codigo: string, ml: Ml, delta: number) =>
      alterar({ itens: sacola.mudar(guardado.itens, codigo, ml, delta) }),
    definir: (codigo: string, ml: Ml, qtd: number) =>
      alterar({ itens: sacola.definir(guardado.itens, codigo, ml, qtd) }),
    por(codigo: string, ml: Ml, qtd: number) {
      const antes = sacola.quantidade(guardado.itens, codigo, ml);
      salvar({ itens: sacola.mudar(guardado.itens, codigo, ml, qtd) });
      const postas = sacola.quantidade(guardado.itens, codigo, ml) - antes;
      publicar(postas > 0 ? { codigo, ml, qtd: postas } : null);
    },
    esquecerPosto: () => publicar(null),
    esvaziar: () => alterar({ itens: [] }),
    conferir(catalogo: Catalogo): Item[] {
      const { itens, retirados } = sacola.conferir(guardado.itens, catalogo);
      if (retirados.length) alterar({ itens });
      return retirados;
    },
    /** Pode ser chamado durante a renderização: repete o resultado e não avisa ninguém. */
    pedidoAtual(tabela: Tabela, agora = Date.now()): PedidoAberto {
      const { itens, enviado, rascunho } = guardado;
      if (enviado && aindaVale(enviado, itens, tabela, agora)) return enviado;
      const pedido = pedidoPara(itens, tabela, rascunho, agora);
      if (pedido !== rascunho) salvar({ rascunho: pedido });
      return pedido;
    },
    marcarEnviado(pedido: PedidoAberto, agora = Date.now()) {
      const enviado = { ...pedido, enviadoEm: pedido.enviadoEm ?? agora };
      alterar({ enviado, rascunho: null });
    },
  };
}

let daPagina: ReturnType<typeof criarLoja> | undefined;

export function useSacola() {
  const loja = (daPagina ??= criarLoja());
  const estado = useSyncExternalStore(loja.assinar, loja.estado);
  const { mudar, definir, por, esquecerPosto, esvaziar } = loja;
  const { conferir, pedidoAtual, marcarEnviado } = loja;
  const acoes = { mudar, definir, por, esquecerPosto, esvaziar };
  return { ...estado, ...acoes, conferir, pedidoAtual, marcarEnviado };
}
