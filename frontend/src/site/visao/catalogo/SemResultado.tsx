import { Botao } from "../../../visao/Botao";
import { CAMPO_DE_BUSCA } from "./Filtros";
import type { Filtro } from "../../../modelo/busca";
import "./SemResultado.css";

const LISTAS = { m: " entre os masculinos", f: " entre os femininos" };

type Props = { filtro: Filtro; aoLimpar: () => void };

export function SemResultado({ filtro: { texto, genero }, aoLimpar }: Props) {
  const limpar = () => {
    aoLimpar();
    document.getElementById(CAMPO_DE_BUSCA)?.focus();
  };
  return (
    <div className="sem-resultado">
      <p>
        Não achamos “{texto.trim()}”{genero && LISTAS[genero]}. Tente outro nome, o código ou um
        cheiro, como “doce”.
      </p>
      <Botao variante="contorno" onClick={limpar}>
        Limpar busca
      </Botao>
    </div>
  );
}
