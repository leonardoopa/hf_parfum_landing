import { useState } from "react";
import type { ItemComRef } from "../../modelo/tipos";
import { contar } from "../../modelo/texto";
import "./Itens.css";

const A_VISTA = 4;

/** O que saiu ou foi pedido. A lista longa mostra o começo e abre o resto. */
export function Itens({ itens }: { itens: ItemComRef[] }) {
  const [aberto, setAberto] = useState(false);
  // esconder uma linha só ocuparia o mesmo espaço
  const tudo = aberto || itens.length <= A_VISTA + 1;
  const visiveis = tudo ? itens : itens.slice(0, A_VISTA);
  return (
    <div className="itens">
      <ul>
        {visiveis.map(({ codigo, ref, ml, qtd }) => (
          <li key={`${codigo}-${ml}`}>
            <span>{qtd}</span> <b>{codigo}</b>{" "}
            <span>
              {ref}, {ml} mL
            </span>
          </li>
        ))}
      </ul>
      {!tudo && (
        <button type="button" className="em-texto" onClick={() => setAberto(true)}>
          Ver mais {contar(itens.length - A_VISTA, "perfume")}
        </button>
      )}
    </div>
  );
}
