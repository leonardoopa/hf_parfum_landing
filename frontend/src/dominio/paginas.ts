export function paginar<T>(itens: T[], pagina: number, porPagina = 12) {
  const total = Math.max(1, Math.ceil(itens.length / porPagina));
  const atual = Math.min(total, Math.max(1, Math.trunc(pagina) || 1));
  const inicio = (atual - 1) * porPagina;
  return { visiveis: itens.slice(inicio, inicio + porPagina), pagina: atual, total };
}
