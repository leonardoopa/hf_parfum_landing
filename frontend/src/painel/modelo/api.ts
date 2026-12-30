import type { Precos } from "../../modelo/tipos";
import { buscar, chamar, consulta, enviar, ignorar, ler } from "./cliente";
import type { Periodo } from "./periodo";
import type {
  Canal,
  CatalogoDoPainel,
  Cursor,
  EstadoDoPedido,
  Fechamento,
  Lista,
  NovaVenda,
  NovoPerfume,
  Pedido,
  PerfumeEditado,
  PerfumePainel,
  Resumo,
  Venda,
  VendaEditada,
} from "./tipos";

const ESPERA_MAXIMA_DA_FOTO = 120_000;

function enviarFoto(codigo: string, arquivo: File) {
  const corpo = new FormData();
  corpo.set("arquivo", arquivo);
  const caminho = `/perfumes/${codigo}/foto`;
  return chamar(caminho, { method: "PUT", body: corpo }, ESPERA_MAXIMA_DA_FOTO);
}

type FiltroDePedidos = { estado?: EstadoDoPedido | null; busca?: string; antes?: Cursor | null };
type FiltroDeVendas = Periodo & { canal?: Canal | null; antes?: Cursor | null };

export const api = {
  entrar: (senha: string) => ignorar(enviar("POST", "/entrar", { senha })),
  sair: () => ignorar(enviar("POST", "/sair")),
  eu: () => buscar<{ ok: true }>("/eu"),
  trocarSenha: (atual: string, nova: string) => ignorar(enviar("POST", "/senha", { atual, nova })),

  resumo: (periodo: Periodo) => buscar<Resumo>(`/resumo${consulta(periodo)}`),

  pedidos: (filtro: FiltroDePedidos) => buscar<Lista<Pedido>>(`/pedidos${consulta(filtro)}`),
  marcarVendido: (id: number, fechamento: Fechamento) =>
    ler<Venda>(enviar("POST", `/pedidos/${id}/vendido`, fechamento)),
  marcarNaoFechou: (id: number) => ler<Pedido>(enviar("POST", `/pedidos/${id}/nao-fechou`)),
  reabrir: (id: number) => ler<Pedido>(enviar("POST", `/pedidos/${id}/reabrir`)),

  vendas: (filtro: FiltroDeVendas) => buscar<Lista<Venda>>(`/vendas${consulta(filtro)}`),
  criarVenda: (venda: NovaVenda) => ler<Venda>(enviar("POST", "/vendas", venda)),
  editarVenda: (id: number, venda: VendaEditada) =>
    ler<Venda>(enviar("PUT", `/vendas/${id}`, venda)),
  excluirVenda: (id: number) => ignorar(enviar("DELETE", `/vendas/${id}`)),
  restaurarVenda: (id: number) => ler<Venda>(enviar("POST", `/vendas/${id}/restaurar`)),

  perfumes: () => buscar<CatalogoDoPainel>("/perfumes"),
  criarPerfume: (perfume: NovoPerfume) => ler<PerfumePainel>(enviar("POST", "/perfumes", perfume)),
  editarPerfume: (codigo: string, perfume: PerfumeEditado) =>
    ler<PerfumePainel>(enviar("PUT", `/perfumes/${codigo}`, perfume)),
  excluirPerfume: (codigo: string) => ignorar(enviar("DELETE", `/perfumes/${codigo}`)),
  trocarFoto: (codigo: string, arquivo: File) => ler<PerfumePainel>(enviarFoto(codigo, arquivo)),
  tirarFoto: (codigo: string) => ler<PerfumePainel>(enviar("DELETE", `/perfumes/${codigo}/foto`)),
  mudarPrecos: (precos: Precos) => ler<Precos>(enviar("PUT", "/precos", precos)),
};
