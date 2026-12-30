import { useId, type ReactNode } from "react";
import "./Barras.css";

export type LinhaDeBarra = {
  chave: string;
  nome: ReactNode;
  valor: string;
  detalhe?: string;
  /** Tamanho da barra, de 0 a 1. */
  parte: number;
};

/** Lista com o valor escrito. A barra só ajuda a comparar. */
export function Barras({ titulo, linhas }: { titulo: string; linhas: LinhaDeBarra[] }) {
  const id = useId();
  return (
    <section className="barras">
      <h2 id={id}>{titulo}</h2>
      <ul aria-labelledby={id}>
        {linhas.map(({ chave, nome, valor, detalhe, parte }) => (
          <li key={chave}>
            <span className="barras-nome">{nome}</span>
            <span className="barras-valor">{valor}</span>
            {detalhe && <span className="barras-detalhe">{detalhe}</span>}
            <span className="barra" aria-hidden="true">
              <span style={{ width: `${parte * 100}%` }} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
