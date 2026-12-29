import { useId, type InputHTMLAttributes } from "react";
import "./Campo.css";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> & {
  rotulo: string;
  value: string;
  aoMudar: (texto: string) => void;
  /** O limite ou o formato, dito antes de errar. */
  ajuda?: string;
  erro?: string;
};

export function Campo({ rotulo, aoMudar, ajuda, erro, ...resto }: Props) {
  const id = useId();
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <input
        {...resto}
        id={id}
        aria-invalid={Boolean(erro)}
        aria-describedby={`${id}-ajuda`}
        onChange={(evento) => aoMudar(evento.target.value)}
      />
      <p id={`${id}-ajuda`} className={erro ? "erro-do-campo" : "ajuda-do-campo"}>
        {erro ?? ajuda}
      </p>
    </div>
  );
}
