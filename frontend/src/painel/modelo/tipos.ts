import type { Genero, Item, Perfume, Precos, Tipo } from "../../modelo/tipos";

export type Canal = "site" | "whatsapp" | "instagram" | "feira";
export type EstadoDoPedido = "aguardando" | "vendido" | "nao_fechou";
export type ItemComRef = Item & { ref: string };

export type Pedido = {
  id: number;
  codigo: string;
  tipo: Tipo;
  estado: EstadoDoPedido;
  total: number | null;
  total_visto: number | null;
  divergente: boolean;
  criado_em: string;
  venda_id: number | null;
  itens: (ItemComRef & { preco: number })[];
};

export type Fechamento = {
  itens: Item[];
  valor: number;
  data: string;
  tipo: Tipo;
  observacao: string;
};
export type NovaVenda = Fechamento & { canal: Exclude<Canal, "site">; chave: string };
export type VendaEditada = Fechamento & { canal: Canal };

export type Venda = {
  id: number;
  pedido_codigo: string | null;
  canal: Canal;
  tipo: Tipo;
  valor: number;
  data: string;
  observacao: string;
  itens: ItemComRef[];
};

export type Resumo = {
  total: number;
  vendas: number;
  unidades: number;
  aguardando: number;
  mais_vendidos: { codigo: string; ref: string; unidades: number }[];
  por_canal: { canal: Canal; vendas: number; total: number }[];
  por_tipo: { tipo: Tipo; vendas: number; unidades: number; total: number }[];
};

export type PerfumePainel = Perfume & { oculto: boolean; usado: boolean };
export type CatalogoDoPainel = {
  precos: Precos;
  precos_atacado: Precos;
  perfumes: PerfumePainel[];
};
export type NovoPerfume = { codigo: string; ref: string; notas: string; genero: Genero };
export type PerfumeEditado = Pick<
  PerfumePainel,
  "ref" | "notas" | "genero" | "esgotado" | "oculto"
>;

/** Opaco: volta para o servidor como veio. */
export type Cursor = number | string;
/** `proximo` é o valor de `antes` da página seguinte. */
export type Lista<T> = { itens: T[]; proximo: Cursor | null };

/** Um erro em cada campo do formulário, só nos que têm problema. */
export type ErrosDe<Dados> = Partial<Record<keyof Dados, string>>;
