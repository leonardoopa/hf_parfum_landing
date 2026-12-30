import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Botao } from "../../../visao/Botao";
import { useApagarPerfume } from "../../controle/pecas/apagarPerfume";
import type { PerfumePainel } from "../../modelo/tipos";
import "./ApagarPerfume.css";
import { Falha } from "./Falha";

type Props = {
  perfume: PerfumePainel;
  aoApagar: () => void;
  /** Ausente quando o perfume já está oculto. */
  aoOcultar?: () => void;
};

/** Apagar não tem volta, então pergunta antes. Com pedido ou venda, só dá para ocultar. */
export function ApagarPerfume({ perfume, aoApagar, aoOcultar }: Props) {
  const { codigo } = perfume;
  const lugar = useRef<HTMLDivElement>(null);
  const [perguntando, setPerguntando] = useState(false);
  const { emUso, rodando, erro, apagar } = useApagarPerfume(perfume, aoApagar);

  const perguntar = (sim: boolean) => {
    flushSync(() => setPerguntando(sim));
    lugar.current?.querySelector("button")?.focus();
  };

  if (emUso) {
    return (
      <div className="apagar">
        <p>
          Este perfume tem pedidos ou vendas, então não pode ser apagado.
          {aoOcultar && " Oculto, ele sai do site e continua nas vendas antigas."}
        </p>
        {aoOcultar && (
          <Botao variante="contorno" onClick={aoOcultar}>
            Ocultar em vez de apagar
          </Botao>
        )}
      </div>
    );
  }
  if (!perguntando) {
    return (
      <div ref={lugar} className="apagar">
        <Botao variante="contorno" onClick={() => perguntar(true)}>
          Apagar perfume
        </Botao>
      </div>
    );
  }
  const pergunta = `Apagar ${codigo}? Não dá para desfazer.`;
  return (
    <div ref={lugar} className="apagar" role="group" aria-label={pergunta}>
      <p>{pergunta}</p>
      {erro && <Falha texto={erro.mensagem} />}
      <Botao variante="contorno" disabled={rodando} onClick={() => perguntar(false)}>
        Cancelar
      </Botao>
      <Botao variante="contorno" disabled={rodando} onClick={apagar}>
        Apagar {codigo}
      </Botao>
    </div>
  );
}
