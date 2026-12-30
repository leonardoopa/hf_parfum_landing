export const INSTAGRAM = {
  usuario: "@hfparfum_1",
  link: "https://www.instagram.com/hfparfum_1/",
};

export const CLIENTES_ATENDIDOS = "+50 mil clientes atendidos";

/** "5581999030349" vira "(81) 99903-0349". */
export function telefone(numero: string): string {
  const partes = /^55(\d{2})(\d{4,5})(\d{4})$/.exec(numero);
  return partes ? `(${partes[1]}) ${partes[2]}-${partes[3]}` : `+${numero}`;
}
