import type { Fechamento, NovaVenda, Pedido, Venda, VendaEditada } from "../painel/api";
import { diaDe } from "../painel/periodo";
import {
  erro,
  ok,
  POR_PAGINA,
  proximoId,
  vazio,
  type Banco,
  type Rota,
  type Rotas,
  type VendaGuardada,
} from "./bancoFalso";
import { comRef } from "./exemplos";

const cursorDe = ({ data, id }: Venda) => `${data}.${String(id).padStart(9, "0")}`;

function publica(guardada: VendaGuardada): Venda {
  const venda = { ...guardada };
  delete venda.chave;
  delete venda.excluida;
  return venda;
}

const listar: Rota = (banco, { consulta }) => {
  const [de, ate] = [consulta.get("de") ?? "", consulta.get("ate") ?? "9999"];
  const [canal, antes] = [consulta.get("canal"), consulta.get("antes") ?? "9999"];
  const achadas = banco.vendas
    .filter((v) => !v.excluida && v.data >= de && v.data <= ate && (!canal || v.canal === canal))
    .filter((v) => cursorDe(v) < antes)
    .sort((a, b) => cursorDe(b).localeCompare(cursorDe(a)));
  const itens = achadas.slice(0, POR_PAGINA);
  const proximo = achadas.length > POR_PAGINA ? cursorDe(itens.at(-1)!) : null;
  return ok({ itens: itens.map(publica), proximo });
};

function recusaDe({ data }: Fechamento, agora: Date) {
  if (data > diaDe(agora)) return erro(422, "A data da venda não pode ser no futuro.", "data");
  return data < "2020-01-01" ? erro(422, "Confira o ano da data.", "data") : null;
}

const criar: Rota = (banco, { corpo }, agora) => {
  const nova = corpo as NovaVenda;
  const repetida = banco.vendas.find(({ chave }) => chave === nova.chave);
  if (repetida) return ok(publica(repetida));
  const recusa = recusaDe(nova, agora);
  if (recusa) return recusa;
  const venda = {
    ...nova,
    id: proximoId(banco.vendas),
    pedido_codigo: null,
    itens: comRef(nova.itens),
  };
  banco.vendas.push(venda);
  return ok(publica(venda), 201);
};

function trocar(banco: Banco, id: string, mudanca: Partial<VendaGuardada>): VendaGuardada {
  const nova = { ...banco.vendas.find((v) => v.id === Number(id))!, ...mudanca };
  banco.vendas = banco.vendas.map((v) => (v.id === nova.id ? nova : v));
  return nova;
}

const editar: Rota = (banco, { id, corpo }, agora) => {
  const atual = banco.vendas.find((v) => v.id === Number(id));
  if (!atual || atual.excluida) return erro(404, "Venda não encontrada.");
  const editada = corpo as VendaEditada;
  const recusa = recusaDe(editada, agora);
  if (recusa) return recusa;
  if (editada.canal === "site" && atual.canal !== "site") {
    return erro(422, "Escolha WhatsApp, Instagram ou feira.", "canal");
  }
  const canal = atual.canal === "site" ? "site" : editada.canal;
  return ok(publica(trocar(banco, id, { ...editada, canal, itens: comRef(editada.itens) })));
};

function marcarPedidoDa(venda: Venda, banco: Banco, mudanca: Partial<Pedido>) {
  banco.pedidos = banco.pedidos.map((pedido) =>
    pedido.codigo === venda.pedido_codigo ? { ...pedido, ...mudanca } : pedido,
  );
}

const excluir: Rota = (banco, { id }) => {
  const venda = trocar(banco, id, { excluida: true });
  marcarPedidoDa(venda, banco, { estado: "aguardando", venda_id: null });
  return vazio;
};

const restaurar: Rota = (banco, { id }) => {
  const venda = trocar(banco, id, { excluida: false });
  marcarPedidoDa(venda, banco, { estado: "vendido", venda_id: venda.id });
  return ok(publica(venda));
};

export const ROTAS_DE_VENDAS: Rotas = [
  ["GET", /^\/vendas$/, listar],
  ["POST", /^\/vendas$/, criar],
  ["PUT", /^\/vendas\/(\d+)$/, editar],
  ["DELETE", /^\/vendas\/(\d+)$/, excluir],
  ["POST", /^\/vendas\/(\d+)\/restaurar$/, restaurar],
];
