import { filtrar, normalizar } from "../../dominio/busca";
import { mensagemDoPedido } from "../../dominio/mensagem";
import type { Catalogo, Item, Perfume } from "../../dominio/tipos";

export type Exemplo = {
  busca: string;
  achado: Perfume;
  outros: Perfume[];
  itens: [Item, Item];
  mensagem: string;
};

const NOME_CURTO = "sauvage";

const preferido = (perfumes: Perfume[], codigo: string) =>
  perfumes.find((perfume) => perfume.codigo === codigo) ?? perfumes[0];

/** Pedido mostrado no celular. O dono pode ocultar HF05 ou HF22, e o exemplo troca de perfume. */
export function exemploDePedido(catalogo: Catalogo): Exemplo | null {
  const { perfumes } = catalogo;
  const achado = preferido(perfumes, "HF05");
  const segundo = preferido(perfumes, "HF22");
  if (!achado || !segundo) return null;

  const temNomeCurto = normalizar(achado.ref).includes(NOME_CURTO);
  const busca = temNomeCurto ? NOME_CURTO : achado.ref.toLowerCase();
  const itens: [Item, Item] = [
    { codigo: achado.codigo, ml: 100, qtd: 2 },
    { codigo: segundo.codigo, ml: 30, qtd: 1 },
  ];
  return {
    busca,
    achado,
    outros: filtrar(perfumes, { texto: busca, genero: null }).filter((p) => p !== achado),
    itens,
    mensagem: mensagemDoPedido(itens, catalogo, "K7P2"),
  };
}
