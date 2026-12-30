/** Quem quer saber de uma mudança chama `assinar`, que devolve como deixar de ouvir. */
export function criarOuvintes() {
  const ouvintes = new Set<() => void>();
  return {
    assinar: (ouvir: () => void) => {
      ouvintes.add(ouvir);
      return () => void ouvintes.delete(ouvir);
    },
    avisar: () => ouvintes.forEach((ouvir) => ouvir()),
  };
}
