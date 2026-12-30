import { useId, useRef } from "react";
import { reais } from "../../../modelo/dinheiro";
import { total, unidades } from "../../../modelo/sacola";
import { plural, situacaoDoAtacado } from "../../../modelo/texto";
import { IconeWhatsapp } from "../../../visao/Icones";
import { useCatalogo } from "../../controle/contexto";
import { AvisoDeEnvio } from "../sacola/AvisoDeEnvio";
import { BotaoEnviar } from "../sacola/BotaoEnviar";
import { useSacola } from "../../controle/sacola";
import { Medidor } from "../sacola/Medidor";
import { EM_OUTRA_ABA, useLinkDoWhatsapp } from "../../controle/contato";
import "./ResumoDoPedido.css";

type Props = { vendoEscolhidos: boolean; aoAlternar: () => void; aoEsvaziar: () => void };

export function ResumoDoPedido({ vendoEscolhidos, aoAlternar, aoEsvaziar }: Props) {
  const { precos_atacado, minimo_atacado: minimo } = useCatalogo();
  const conversa = useLinkDoWhatsapp();
  const { itens } = useSacola();
  const quadro = useRef<HTMLElement>(null);
  const situacao = useId();
  const soma = unidades(itens);
  const pronto = soma >= minimo;

  // o botão tocado some quando não sobra item: o foco fica no quadro que acabou de mudar
  const focarNoQuadro = () => quadro.current?.focus({ preventScroll: true });
  const alternar = () => {
    aoAlternar();
    if (itens.length === 0) focarNoQuadro();
  };
  const esvaziar = () => {
    aoEsvaziar();
    focarNoQuadro();
  };

  return (
    <section ref={quadro} className="pedido" aria-label="Resumo do pedido" tabIndex={-1}>
      <p className="pedido-soma" role="status">
        <b>{soma}</b> <span>{plural(soma, "unidade", "unidades")}</span>{" "}
        <span id={situacao} className={pronto ? "pedido-situacao pedido-total" : "pedido-situacao"}>
          {pronto ? reais(total(itens, precos_atacado)) : situacaoDoAtacado(soma, minimo)}
        </span>
      </p>
      <Medidor soma={soma} minimo={minimo} />
      <BotaoEnviar minimo={minimo} motivo={situacao}>
        Enviar pedido
      </BotaoEnviar>
      <div className="pedido-ligacoes">
        {(itens.length > 0 || vendoEscolhidos) && (
          <button type="button" onClick={alternar}>
            {vendoEscolhidos ? "Ver a lista toda" : "Ver só os escolhidos"}
          </button>
        )}
        <a href={conversa} {...EM_OUTRA_ABA}>
          <IconeWhatsapp />
          <span>
            Falar com a loja <span className="vh">no WhatsApp (abre em outra aba)</span>
          </span>
        </a>
      </div>
      <AvisoDeEnvio aoEsvaziar={esvaziar} />
    </section>
  );
}
