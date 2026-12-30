import { useState } from "react";

const PREFIXO = "hf:rascunho:";

function ler<T>(chave: string): T | null {
  try {
    return JSON.parse(sessionStorage.getItem(PREFIXO + chave) ?? "null") as T | null;
  } catch {
    return null;
  }
}

function gravar(chave: string, valor: unknown) {
  try {
    if (valor === null) sessionStorage.removeItem(PREFIXO + chave);
    else sessionStorage.setItem(PREFIXO + chave, JSON.stringify(valor));
  } catch {
    // sem armazenamento, o rascunho vale só enquanto a página estiver aberta
  }
}

/** Apaga os rascunhos com a chave começando por `inicio`, sem mudar a tela. Sem `inicio`, todos. */
export function descartarRascunhos(inicio = "") {
  try {
    Object.keys(sessionStorage)
      .filter((chave) => chave.startsWith(PREFIXO + inicio))
      .forEach((chave) => sessionStorage.removeItem(chave));
  } catch {
    // sem armazenamento, não há o que apagar
  }
}

/**
 * Estado que sobrevive a recarregar a página, só nesta aba. Guardar `null` apaga. `descartar` apaga
 * o que está guardado sem mudar a tela, para quem vai fechar o formulário. Nunca usar para senha.
 */
export function useRascunho<T>(chave: string, inicial: () => T) {
  const [valor, setValor] = useState<T>(() => ler<T>(chave) ?? inicial());
  const guardar = (novo: T) => {
    gravar(chave, novo);
    setValor(novo);
  };
  const descartar = () => gravar(chave, null);
  return [valor, guardar, descartar] as const;
}
