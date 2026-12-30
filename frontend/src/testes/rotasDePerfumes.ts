import type { Precos } from "../modelo/tipos";
import type { NovoPerfume, PerfumeEditado, PerfumePainel } from "../painel/modelo/tipos";
import { erro, ok, vazio, type Banco, type Rota, type Rotas } from "./bancoFalso";

const NAO_E_FOTO = "Envie uma foto em JPEG, PNG ou WebP.";
const EM_USO = "Este perfume tem pedido ou venda e não pode ser apagado. Você pode ocultá-lo.";

const achar = (banco: Banco, codigo: string) => banco.perfumes.find((p) => p.codigo === codigo);

function trocar(banco: Banco, codigo: string, mudanca: Partial<PerfumePainel>) {
  if (!achar(banco, codigo)) return erro(404, "Este perfume não existe mais.");
  banco.perfumes = banco.perfumes.map((p) => (p.codigo === codigo ? { ...p, ...mudanca } : p));
  return ok(achar(banco, codigo));
}

const listar: Rota = ({ precos, precos_atacado, perfumes }) =>
  ok({ precos, precos_atacado, perfumes });

const incluir: Rota = (banco, { corpo }) => {
  const novo = corpo as NovoPerfume;
  if (achar(banco, novo.codigo)) {
    return erro(409, "Já existe um perfume com este código.", "codigo");
  }
  const perfume = { ...novo, esgotado: [], oculto: false, usado: false, foto: null };
  banco.perfumes = [...banco.perfumes, perfume];
  return ok(perfume, 201);
};

const editar: Rota = (banco, { id, corpo }) => trocar(banco, id, corpo as PerfumeEditado);

const apagar: Rota = (banco, { id }) => {
  if (achar(banco, id)?.usado) return erro(409, EM_USO);
  banco.perfumes = banco.perfumes.filter(({ codigo }) => codigo !== id);
  return vazio;
};

const trocarFoto: Rota = (banco, { id, corpo }) => {
  const { arquivo } = corpo as { arquivo: File };
  if (!arquivo.type.startsWith("image/")) return erro(422, NAO_E_FOTO, "arquivo");
  return trocar(banco, id, { foto: `/fotos/${id}-${arquivo.size}.webp` });
};

const tirarFoto: Rota = (banco, { id }) => trocar(banco, id, { foto: null });

const mudarPrecos: Rota = (banco, { corpo }) => {
  banco.precos = corpo as Precos;
  return ok(banco.precos);
};

export const ROTAS_DE_PERFUMES: Rotas = [
  ["GET", /^\/perfumes$/, listar],
  ["POST", /^\/perfumes$/, incluir],
  ["PUT", /^\/perfumes\/(HF\d+)$/, editar],
  ["DELETE", /^\/perfumes\/(HF\d+)$/, apagar],
  ["PUT", /^\/perfumes\/(HF\d+)\/foto$/, trocarFoto],
  ["DELETE", /^\/perfumes\/(HF\d+)\/foto$/, tirarFoto],
  ["PUT", /^\/precos$/, mudarPrecos],
];
