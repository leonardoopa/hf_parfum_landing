import { useState } from "react";
import { LIMITE_POR_ITEM } from "../dominio/sacola";
import { IconeMais, IconeMenos } from "./Icones";
import "./Quantidade.css";

type Props = {
  valor: number;
  aoMudar: (valor: number) => void;
  /** Diz de que item é a quantidade, por exemplo "HF05 100 mL". */
  rotulo: string;
  minimo?: number;
  desabilitado?: boolean;
  /** Em listas longas, Tab passa só pelos campos; os botões ficam para o toque e o cursor. */
  tabSoNoCampo?: boolean;
};

export function Quantidade(props: Props) {
  const { valor, aoMudar, rotulo, minimo = 0, desabilitado = false, tabSoNoCampo = false } = props;
  const tabDoBotao = tabSoNoCampo ? -1 : undefined;
  // o campo pode ficar vazio enquanto se digita, sem remover o item
  const [rascunho, setRascunho] = useState<string | null>(null);

  const digitar = (texto: string) => {
    // corta no primeiro separador: "2,0" são 2 unidades, não 20
    const [, inteiro, fracao = ""] = /(\d+)([.,]\d*)?/.exec(texto) ?? [];
    if (!inteiro) return setRascunho("");
    const numero = Math.min(LIMITE_POR_ITEM, Number(inteiro));
    // a vírgula fica à vista até sair do campo: sem ela, o próximo algarismo entraria no número
    setRascunho(`${numero}${fracao}`);
    aoMudar(Math.max(minimo, numero));
  };
  const sair = () => {
    if (rascunho === "") aoMudar(minimo);
    setRascunho(null);
  };
  const somar = (delta: number) => aoMudar(valor + delta);

  return (
    <div className={valor > 0 ? "quantidade quantidade-ativa" : "quantidade"}>
      <button
        type="button"
        aria-label={`Diminuir ${rotulo}`}
        tabIndex={tabDoBotao}
        disabled={desabilitado || valor <= minimo}
        onClick={() => somar(-1)}
      >
        <IconeMenos />
      </button>
      <input
        inputMode="numeric"
        autoComplete="off"
        aria-label={`Quantidade de ${rotulo}`}
        disabled={desabilitado}
        value={rascunho ?? String(valor)}
        onFocus={(evento) => evento.target.select()}
        onChange={(evento) => digitar(evento.target.value)}
        onBlur={sair}
      />
      <button
        type="button"
        aria-label={`Aumentar ${rotulo}`}
        tabIndex={tabDoBotao}
        disabled={desabilitado || valor >= LIMITE_POR_ITEM}
        onClick={() => somar(1)}
      >
        <IconeMais />
      </button>
    </div>
  );
}
