import type { MouseEvent } from "react";

/** Clique que abre em outra aba ou janela: não é a página que responde. */
export const doNavegador = (evento: MouseEvent) =>
  evento.defaultPrevented ||
  evento.button !== 0 ||
  evento.metaKey ||
  evento.ctrlKey ||
  evento.shiftKey ||
  evento.altKey;
