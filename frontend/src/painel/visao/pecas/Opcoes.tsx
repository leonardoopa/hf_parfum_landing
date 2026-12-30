import { useId } from "react";
import "./Opcoes.css";

type Props<T extends string> = {
  rotulo: string;
  opcoes: readonly (readonly [valor: T, nome: string])[];
  /** Nulo enquanto nada foi escolhido. */
  valor: T | null;
  aoMudar: (valor: T) => void;
  erro?: string;
};

/** Uma escolha entre poucas, todas à vista. */
export function Opcoes<T extends string>({ rotulo, opcoes, valor, aoMudar, erro }: Props<T>) {
  const id = useId();
  return (
    <>
      <div
        className="opcoes"
        role="group"
        aria-label={rotulo}
        aria-describedby={erro && id}
        data-erro={erro && ""}
      >
        {opcoes.map(([opcao, nome]) => (
          <button
            key={opcao}
            type="button"
            aria-pressed={opcao === valor}
            onClick={() => aoMudar(opcao)}
          >
            {nome}
          </button>
        ))}
      </div>
      {erro && (
        <p id={id} className="erro-do-campo">
          {erro}
        </p>
      )}
    </>
  );
}
