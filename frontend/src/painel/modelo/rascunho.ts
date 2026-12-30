const PREFIXO = "hf:rascunho:";

export function lerRascunho<T>(chave: string): T | null {
  try {
    return JSON.parse(sessionStorage.getItem(PREFIXO + chave) ?? "null") as T | null;
  } catch {
    return null;
  }
}

/** Guardar `null` apaga. */
export function gravarRascunho(chave: string, valor: unknown) {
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
