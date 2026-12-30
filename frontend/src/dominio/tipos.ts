export type Ml = 100 | 30;
export type Genero = "m" | "f";
export type Tipo = "varejo" | "atacado";

/** Preço de varejo por unidade, em centavos. */
export type Precos = Record<Ml, number>;

/** Preço por unidade que vale para um pedido. O tamanho que falta é combinado na conversa. */
export type Tabela = Partial<Precos>;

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
  precos_atacado: Tabela;
  perfumes: Perfume[];
};

export type Item = { codigo: string; ml: Ml; qtd: number };
