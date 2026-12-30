import { Botao } from "../../../visao/Botao";
import "./Falha.css";

type Props = {
  /** O que houve, em uma frase. */
  texto: string;
  aoTentar?: () => void;
};

export function Falha({ texto, aoTentar }: Props) {
  return (
    <div className="falha" role="alert">
      <p>{texto}</p>
      {aoTentar && (
        <Botao variante="contorno" onClick={aoTentar}>
          Tentar de novo
        </Botao>
      )}
    </div>
  );
}
