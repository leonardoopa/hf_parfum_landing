import { LIMITE_POR_ITEM } from "../modelo/sacola";
import type { Item } from "../modelo/tipos";
import type { Fechamento } from "../painel/modelo/tipos";
import { diaDe, PRIMEIRO_DIA } from "../painel/modelo/periodo";
import { erro, type Banco, type Resposta } from "./bancoFalso";

const DIA = /^\d{4}-\d{2}-\d{2}$/;

const inteiroAte = (limite: number, valor: number) =>
  Number.isInteger(valor) && valor >= 1 && valor <= limite;

export function somarIguais(itens: Item[]): Item[] {
  const somados = new Map<string, Item>();
  for (const item of itens) {
    const chave = `${item.codigo} ${item.ml}`;
    somados.set(chave, { ...item, qtd: item.qtd + (somados.get(chave)?.qtd ?? 0) });
  }
  return [...somados.values()];
}

/** O que o servidor recusa pelo formato, antes de olhar as regras da venda. */
function campoInvalido({ itens, valor, data, tipo, observacao }: Fechamento): string | null {
  if (!inteiroAte(200, itens.length)) return "itens";
  if (itens.some(({ ml }) => ml !== 100 && ml !== 30)) return "ml";
  if (itens.some(({ qtd }) => !inteiroAte(LIMITE_POR_ITEM, qtd))) return "qtd";
  if (!inteiroAte(100_000_000, valor)) return "valor";
  if (!DIA.test(data)) return "data";
  if (tipo !== "varejo" && tipo !== "atacado") return "tipo";
  return observacao.length > 500 ? "observacao" : null;
}

/** Os limites de `docs/contrato-api.md` para fechar ou lançar uma venda. */
export function recusaDaVenda(venda: Fechamento, banco: Banco, agora: Date): Resposta | null {
  const campo = campoInvalido(venda);
  if (campo) return erro(422, "Valor inválido.", campo);
  if (venda.data > diaDe(agora)) {
    return erro(422, "A data da venda não pode ser no futuro.", "data");
  }
  if (venda.data < PRIMEIRO_DIA) return erro(422, "Confira o ano da data.", "data");
  const itens = somarIguais(venda.itens);
  if (itens.some(({ qtd }) => qtd > LIMITE_POR_ITEM)) {
    return erro(422, `Cada item pode ter até ${LIMITE_POR_ITEM} unidades.`, "qtd");
  }
  const existe = ({ codigo }: Item) => banco.perfumes.some((p) => p.codigo === codigo);
  return itens.every(existe) ? null : erro(422, "Um dos perfumes não existe mais.", "itens");
}
