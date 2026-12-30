import type { MouseEvent, ReactNode } from "react";
import { linkWhatsapp, mensagemDoPedido } from "../../../modelo/mensagem";
import { registrar, type PedidoAberto } from "../../../modelo/pedido";
import { tabelaDe, total, unidades } from "../../../modelo/sacola";
import { Botao } from "../../../visao/Botao";
import { IconeWhatsapp } from "../../../visao/Icones";
import { useCatalogo } from "../../controle/contexto";
import { useSacola } from "../../modelo/loja";

type Props = {
  children: ReactNode;
  /** Abaixo desta quantidade de unidades, o botão fica desabilitado. */
  minimo?: number;
  /** `id` do texto que diz por que o botão ainda está desabilitado. */
  motivo?: string;
};

/** Link comum para o WhatsApp: abre sem esperar o registro do pedido, que vai em paralelo. */
export function BotaoEnviar({ children, minimo = 1, motivo }: Props) {
  const catalogo = useCatalogo();
  const { itens, pedidoAtual, marcarEnviado } = useSacola();
  if (unidades(itens) < minimo) {
    return (
      <Botao href={undefined} aria-describedby={motivo}>
        <IconeWhatsapp />
        {children}
      </Botao>
    );
  }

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
  return (
    <Botao href={linkDe(pedidoAtual(tabela))} target="_blank" rel="noopener" onClick={enviar}>
      <IconeWhatsapp />
      {children}
    </Botao>
  );
}
