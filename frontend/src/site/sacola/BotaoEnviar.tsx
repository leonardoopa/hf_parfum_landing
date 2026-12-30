import type { MouseEvent, ReactNode } from "react";
import { linkWhatsapp, mensagemDoPedido } from "../../dominio/mensagem";
import { registrar, type PedidoAberto } from "../../dominio/pedido";
import { tipoDe, total, unidades } from "../../dominio/sacola";
import { Botao } from "../../ui/Botao";
import { IconeWhatsapp } from "../../ui/Icones";
import { useCatalogo } from "../contexto";
import { useSacola } from "./loja";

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

  const linkDe = ({ codigo }: PedidoAberto) =>
    linkWhatsapp(catalogo.whatsapp, mensagemDoPedido(itens, catalogo, codigo));
  const enviar = (evento: MouseEvent<HTMLAnchorElement>) => {
    // com a página aberta há mais de 24 h, o pedido da tela venceu: o link muda antes de abrir
    const pedido = pedidoAtual(catalogo.precos);
    evento.currentTarget.href = linkDe(pedido);
    const varejo = tipoDe(itens, catalogo.minimo_atacado) === "varejo";
    marcarEnviado(pedido);
    void registrar({ ...pedido, itens }, varejo ? total(itens, catalogo.precos) : null);
  };
  return (
    <Botao
      href={linkDe(pedidoAtual(catalogo.precos))}
      target="_blank"
      rel="noopener"
      onClick={enviar}
    >
      <IconeWhatsapp />
      {children}
    </Botao>
  );
}
