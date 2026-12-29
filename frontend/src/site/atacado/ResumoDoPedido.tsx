import { useRef } from "react";
import { linkWhatsapp, MENSAGEM_TABELA } from "../../dominio/mensagem";
import { faltam, unidades } from "../../dominio/sacola";
import { plural } from "../../dominio/texto";
import { useCatalogo } from "../contexto";
import { AvisoDeEnvio } from "../sacola/AvisoDeEnvio";
import { BotaoEnviar } from "../sacola/BotaoEnviar";
import { useSacola } from "../sacola/loja";
import { Medidor } from "../sacola/Medidor";
import "./ResumoDoPedido.css";

function situacao(soma: number, falta: number, minimo: number): string {
  if (soma === 0) return `O mínimo é ${minimo}.`;
  if (falta === 0) return "Pronto para enviar.";
  return `${plural(falta, "Falta", "Faltam")} ${falta} para enviar.`;
}

type Props = { vendoEscolhidos: boolean; aoAlternar: () => void; aoEsvaziar: () => void };

export function ResumoDoPedido({ vendoEscolhidos, aoAlternar, aoEsvaziar }: Props) {
  const { whatsapp, minimo_atacado: minimo } = useCatalogo();
  const { itens } = useSacola();
  const quadro = useRef<HTMLElement>(null);
  const soma = unidades(itens);

  // o botão some junto com o aviso: o foco fica no quadro que acabou de mudar
  const esvaziar = () => {
    aoEsvaziar();
    quadro.current?.focus({ preventScroll: true });
  };

  return (
    <section ref={quadro} className="pedido" aria-label="Resumo do pedido" tabIndex={-1}>
      <p className="pedido-soma" role="status">
        <b>{soma}</b> <span>{plural(soma, "unidade", "unidades")}</span>{" "}
        <span className="pedido-situacao">{situacao(soma, faltam(itens, minimo), minimo)}</span>
      </p>
      <Medidor soma={soma} minimo={minimo} />
      <BotaoEnviar minimo={minimo}>Enviar pedido</BotaoEnviar>
      <div className="pedido-ligacoes">
        {(itens.length > 0 || vendoEscolhidos) && (
          <button type="button" onClick={aoAlternar}>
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
