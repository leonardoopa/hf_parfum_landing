export function reais(centavos: number): string {
  const casas = centavos % 100 === 0 ? 0 : 2;
  const valor = (centavos / 100).toLocaleString("pt-BR", {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });
  return `R$ ${valor}`;
}
