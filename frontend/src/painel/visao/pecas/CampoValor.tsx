import { useId, type ReactNode } from "react";
import { escreverValor, lerValor } from "../../modelo/valor";
import "./CampoValor.css";

type Props = {
  rotulo: string;
  /** Como foi digitado. `lerValor` converte em centavos. */
  texto: string;
  aoMudar: (texto: string) => void;
  erro?: string;
  children?: ReactNode;
};

export function CampoValor({ rotulo, texto, aoMudar, erro, children }: Props) {
  const id = useId();
  // ao sair, o campo mostra como o número foi lido: "1250.5" vira "1.250,50"
  const mostrarLeitura = () => {
    const centavos = lerValor(texto);
    if (centavos !== null && escreverValor(centavos) !== texto) aoMudar(escreverValor(centavos));
  };
  return (
    <div className="campo campo-valor">
      <label htmlFor={id}>{rotulo}</label>
      <div>
        <span aria-hidden="true">R$</span>
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          aria-invalid={Boolean(erro)}
          aria-describedby={`${id}-ajuda`}
          value={texto}
          onChange={(evento) => aoMudar(evento.target.value)}
          onBlur={mostrarLeitura}
        />
      </div>
      <p id={`${id}-ajuda`} className={erro && "erro-do-campo"}>
        {erro}
      </p>
      {children}
    </div>
  );
}
