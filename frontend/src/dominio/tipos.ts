export type Ml = 100 | 30;
export type Genero = "m" | "f";
export type Tipo = "varejo" | "atacado";

/** Preço por unidade, em centavos. */
export type Precos = Record<Ml, number>;

export type Perfume = {
  codigo: string;
  ref: string;
  notas: string;
  genero: Genero;
  esgotado: Ml[];
  foto: string | null;
};

export type Catalogo = {
  whatsapp: string;
  minimo_atacado: number;
  originais: boolean;
  precos: Precos;
  precos_atacado: Precos;
  perfumes: Perfume[];
};

export type Item = { codigo: string; ml: Ml; qtd: number };
