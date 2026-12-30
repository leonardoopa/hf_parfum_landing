export const TELAS = {
  resumo: { nome: "Resumo", caminho: "/painel" },
  pedidos: { nome: "Pedidos", caminho: "/painel/pedidos" },
  vendas: { nome: "Vendas", caminho: "/painel/vendas" },
  perfumes: { nome: "Perfumes", caminho: "/painel/perfumes" },
  ajustes: { nome: "Ajustes", caminho: "/painel/ajustes" },
} as const;

export type Tela = keyof typeof TELAS;

/** Pedidos em aberto, e a tela de vendas já com o formulário de nova venda. */
export const PEDIDOS_AGUARDANDO = `${TELAS.pedidos.caminho}?estado=aguardando`;
export const NOVA_VENDA = `${TELAS.vendas.caminho}?nova=1`;

export function telaDe(caminho: string): Tela {
  const semBarra = caminho.replace(/\/+$/, "");
  const nomes = Object.keys(TELAS) as Tela[];
  return nomes.find((nome) => TELAS[nome].caminho === semBarra) ?? "resumo";
}
