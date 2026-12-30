import { reais } from "../../../modelo/dinheiro";
import { TAMANHOS } from "../../../modelo/sacola";
import { useCatalogo } from "../../controle/contexto";
import "./PrecosDoAtacado.css";

export function PrecosDoAtacado() {
  const { precos_atacado: tabela } = useCatalogo();
  return (
    <ul className="precos-atacado">
      {TAMANHOS.map((ml) => (
        <li key={ml}>
          <b>{reais(tabela[ml])}</b> <span>frasco de {ml} mL</span>
        </li>
      ))}
    </ul>
  );
}
