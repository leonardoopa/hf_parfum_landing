import { useState } from "react";
import { LIMITE_POR_ITEM } from "../dominio/sacola";
import "./Quantidade.css";

type Props = {
  valor: number;
  aoMudar: (valor: number) => void;
  /** Diz de que item é a quantidade, por exemplo "HF05 100 mL". */
  rotulo: string;
  desabilitado?: boolean;
  /** Em listas longas, Tab passa só pelos campos; os botões ficam para o toque e o cursor. */
  tabSoNoCampo?: boolean;
};

export function Quantidade(props: Props) {
  const { valor, aoMudar, rotulo, desabilitado = false, tabSoNoCampo = false } = props;
  const tabDoBotao = tabSoNoCampo ? -1 : undefined;
  // o campo pode ficar vazio enquanto se digita, sem remover o item
  const [rascunho, setRascunho] = useState<string | null>(null);

  const digitar = (texto: string) => {
    const digitos = texto.replace(/\D/g, "");
    if (!digitos) return setRascunho("");
    const numero = Math.min(LIMITE_POR_ITEM, Number(digitos));
    setRascunho(String(numero));
    aoMudar(numero);
  };
  const sair = () => {
    if (rascunho === "") aoMudar(0);
    setRascunho(null);
  };
  const somar = (delta: number) => aoMudar(valor + delta);

  return (
    <div className={valor > 0 ? "quantidade quantidade-ativa" : "quantidade"}>
      <button
        type="button"
        aria-label={`Diminuir ${rotulo}`}
        tabIndex={tabDoBotao}
        disabled={desabilitado || valor <= 0}
        onClick={() => somar(-1)}
      >
        −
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
        +
      </button>
    </div>
  );
}
