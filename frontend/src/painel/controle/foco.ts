/** O `id` da linha de cada um na lista, para o foco voltar a ela. */
export const idDoPedido = (id: number) => `pedido-${id}`;
export const idDaVenda = (id: number) => `venda-${id}`;

/**
 * Para depois de desfazer: o botão usado sai da tela e solta o foco, que vai para o elemento de id
 * `id` ou, sem ele, para o conteúdo. Se o foco já está em outro lugar, fica lá.
 */
export function focarSeSolto(id: string) {
  if (document.activeElement !== document.body) return;
  (document.getElementById(id) ?? document.querySelector("main"))?.focus();
}
