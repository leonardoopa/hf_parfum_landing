import { useState } from "react";
import { gravarRascunho, lerRascunho } from "../modelo/rascunho";

/**
 * Estado que sobrevive a recarregar a página, só nesta aba. Guardar `null` apaga. `descartar` apaga
 * o que está guardado sem mudar a tela, para quem vai fechar o formulário. Nunca usar para senha.
 */
export function useRascunho<T>(chave: string, inicial: () => T) {
  const [valor, setValor] = useState<T>(() => lerRascunho<T>(chave) ?? inicial());
  const guardar = (novo: T) => {
    gravarRascunho(chave, novo);
    setValor(novo);
  };
  const descartar = () => gravarRascunho(chave, null);
  return [valor, guardar, descartar] as const;
}
