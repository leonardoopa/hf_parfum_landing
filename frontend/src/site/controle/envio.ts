import type { MouseEvent } from "react";
import { linkWhatsapp, mensagemDoPedido } from "../../modelo/mensagem";
import { registrar } from "../modelo/registro";
import type { PedidoAberto } from "../../modelo/pedido";
import { tabelaDe, total, unidades } from "../../modelo/sacola";
import { useCatalogo } from "./contexto";
import { useSacola } from "./sacola";

/**
 * Link comum para o WhatsApp: abre sem esperar o registro do pedido, que vai em paralelo. Abaixo de
 * `minimo` unidades não há link.
 */
export function useEnvio(minimo: number) {
  const catalogo = useCatalogo();
  const { itens, pedidoAtual, marcarEnviado } = useSacola();
  if (unidades(itens) < minimo) return null;

  const tabela = tabelaDe(itens, catalogo);
  const linkDe = ({ codigo }: PedidoAberto) =>
    linkWhatsapp(catalogo.whatsapp, mensagemDoPedido(itens, catalogo, codigo));
  const enviar = (evento: MouseEvent<HTMLAnchorElement>) => {
    // com a página aberta há mais de 24 h, o pedido da tela venceu: o link muda antes de abrir
    const pedido = pedidoAtual(tabela);
    evento.currentTarget.href = linkDe(pedido);
    marcarEnviado(pedido);
    void registrar({ ...pedido, itens }, total(itens, tabela));
  };
  return { link: linkDe(pedidoAtual(tabela)), enviar };
}

/** O pedido da sacola atual, depois de enviado. Some quando a sacola muda. */
export function usePedidoEnviado(): PedidoAberto | null {
  const catalogo = useCatalogo();
  const { itens, pedidoAtual } = useSacola();
  if (itens.length === 0) return null;
  const pedido = pedidoAtual(tabelaDe(itens, catalogo));
  return pedido.enviadoEm === null ? null : pedido;
}
