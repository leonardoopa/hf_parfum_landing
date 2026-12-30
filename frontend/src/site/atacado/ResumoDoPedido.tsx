import { useId, useRef } from "react";
import { reais } from "../../dominio/dinheiro";
import { linkWhatsapp, MENSAGEM_TABELA } from "../../dominio/mensagem";
import { total, unidades } from "../../dominio/sacola";
import { plural, situacaoDoAtacado } from "../../dominio/texto";
import { useCatalogo } from "../contexto";
import { AvisoDeEnvio } from "../sacola/AvisoDeEnvio";
import { BotaoEnviar } from "../sacola/BotaoEnviar";
import { useSacola } from "../sacola/loja";
import { Medidor } from "../sacola/Medidor";
import "./ResumoDoPedido.css";

type Props = { vendoEscolhidos: boolean; aoAlternar: () => void; aoEsvaziar: () => void };

export function ResumoDoPedido({ vendoEscolhidos, aoAlternar, aoEsvaziar }: Props) {
  const { whatsapp, precos_atacado, minimo_atacado: minimo } = useCatalogo();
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
        <a href={linkWhatsapp(whatsapp, MENSAGEM_TABELA)} target="_blank" rel="noopener">
          Só quero a tabela de preços
        </a>
      </div>
      <AvisoDeEnvio aoEsvaziar={esvaziar} />
    </section>
  );
}
