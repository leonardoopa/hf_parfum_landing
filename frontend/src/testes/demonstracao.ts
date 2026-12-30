import { mudar, total, unidades } from "../modelo/sacola";
import type { Item } from "../modelo/tipos";
import type { Canal, Pedido, Venda } from "../painel/modelo/tipos";
import { diaDe } from "../painel/modelo/periodo";
import { criarApiFalsa, type ApiFalsa } from "./apiFalsa";
import { perfumes } from "./catalogo";
import { comRef, itensDePedido, novaVenda, novoPedido, PRECOS } from "./exemplos";

const HORA = 60 * 60 * 1000;
const CANAIS: Canal[] = ["site", "site", "whatsapp", "site", "instagram", "whatsapp", "feira"];
const PREFERIDOS = ["HF05", "HF21", "HF01", "HF20", "HF13", "HF45", "HF44", "HF25"];
const LETRAS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

const letra = (n: number) => LETRAS[n % LETRAS.length]!;
const codigoDe = (n: number) => letra(n * 7 + 9) + letra(n * 3 + 25) + letra(n * 11) + letra(n * 5);

function itensDe(n: number): Item[] {
  const atacado = n % 6 === 2;
  const linhas = Array.from({ length: atacado ? 9 : 1 + (n % 3) }, (_, i) => i);
  return linhas.reduce<Item[]>((itens, i) => {
    const codigo = i ? perfumes[(n * 5 + i * 7) % perfumes.length]!.codigo : PREFERIDOS[n % 8]!;
    const ml = (n + i) % 3 === 0 ? 30 : 100;
    return mudar(itens, codigo, ml, atacado ? 2 + ((n + i) % 4) : 1 + ((n + i) % 2));
  }, []);
}

function pedidoDe(n: number, agora: Date): Pedido {
  const criado = new Date(agora.getTime() - (0.4 + n * 5.3 + (n % 4)) * HORA);
  const pedido = novoPedido({
    id: 1000 - n,
    codigo: codigoDe(n),
    criado_em: `${criado.toISOString().slice(0, 19)}Z`,
    itens: itensDePedido(itensDe(n)),
  });
  const visto = pedido.total !== null && n % 9 === 3 ? pedido.total - 1000 : pedido.total;
  const fechado = n % 4 === 1 ? "nao_fechou" : "vendido";
  return {
    ...pedido,
    total_visto: visto,
    divergente: visto !== pedido.total,
    estado: n < 5 ? "aguardando" : fechado,
    venda_id: n >= 5 && fechado === "vendido" ? 500 + n : null,
  };
}

function vendaDe(n: number, agora: Date): Venda {
  const itens = itensDe(n + 1);
  const atacado = unidades(itens) >= 10;
  return novaVenda({
    id: 500 + n,
    canal: CANAIS[n % CANAIS.length]!,
    tipo: atacado ? "atacado" : "varejo",
    valor: atacado ? unidades(itens) * 7500 : total(itens, PRECOS),
    data: diaDe(new Date(agora.getTime() - n * 9 * HORA)),
    itens: comRef(itens),
  });
}

declare global {
  interface Window {
    apiFalsa?: ApiFalsa;
  }
}

/** Só em desenvolvimento: `VITE_API_FALSA=1 npm run dev` abre o painel com dados de exemplo. */
export function ligarDemonstracao() {
  const agora = new Date();
  const lista = <T>(tamanho: number, criar: (n: number, agora: Date) => T) =>
    Array.from({ length: tamanho }, (_, n) => criar(n, agora));
  const api = criarApiFalsa({
    dentro: false,
    pedidos: lista(70, pedidoDe),
    vendas: lista(90, vendaDe),
  });
  window.apiFalsa = api;
  window.fetch = async (...argumentos) => {
    await new Promise((pronto) => setTimeout(pronto, 250));
    return api.fetch(...argumentos);
  };
}
