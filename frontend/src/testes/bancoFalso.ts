import type { Precos, Tabela } from "../dominio/tipos";
import type { Pedido, PerfumePainel, Venda } from "../painel/api";

export type VendaGuardada = Venda & { excluida?: boolean; chave?: string };

/** O que o servidor guardaria. */
export type Banco = {
  dentro: boolean;
  senha: string;
  erros: number;
  pedidos: Pedido[];
  vendas: VendaGuardada[];
  precos: Precos;
  precos_atacado: Tabela;
  perfumes: PerfumePainel[];
};

type Chamada = { id: string; consulta: URLSearchParams; corpo: unknown };
export type Resposta = { status: number; corpo?: unknown };
export type Rota = (banco: Banco, chamada: Chamada, agora: Date) => Resposta;
export type Rotas = [metodo: string, caminho: RegExp, rota: Rota][];

export const POR_PAGINA = 30;

export const ok = (corpo: unknown, status = 200): Resposta => ({ status, corpo });
export const vazio: Resposta = { status: 204 };
export const erro = (status: number, frase: string, campo: string | null = null): Resposta => ({
  status,
  corpo: { erro: frase, campo },
});

export const proximoId = (linhas: { id: number }[]) => Math.max(0, ...linhas.map((l) => l.id)) + 1;
