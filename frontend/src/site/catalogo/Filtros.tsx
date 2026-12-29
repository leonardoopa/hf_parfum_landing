import type { SyntheticEvent } from "react";
import { filtrar } from "../../dominio/busca";
import type { Genero } from "../../dominio/tipos";
import { useCatalogo } from "../contexto";
import "../segmentos.css";
import "./Filtros.css";

export type Filtro = { texto: string; genero: Genero | null };

export const CAMPO_DE_BUSCA = "busca-de-perfume";

const GENEROS: [Genero | null, string][] = [
  [null, "Todos"],
  ["m", "Masculinos"],
  ["f", "Femininos"],
];

// A lista já mudou enquanto se digitava: enviar só recolhe o teclado do celular.
function recolherTeclado(evento: SyntheticEvent<HTMLFormElement>) {
  evento.preventDefault();
  document.getElementById(CAMPO_DE_BUSCA)?.blur();
}

type Props = { filtro: Filtro; aoMudar: (filtro: Filtro) => void };

export function Filtros({ filtro, aoMudar }: Props) {
  const { perfumes } = useCatalogo();
  const { texto, genero } = filtro;
  return (
    <>
      <form className="busca" role="search" onSubmit={recolherTeclado}>
        <label htmlFor={CAMPO_DE_BUSCA}>Nome, código ou cheiro</label>
        <input
          id={CAMPO_DE_BUSCA}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="Exemplo: Good Girl"
          value={texto}
          onChange={(evento) => aoMudar({ ...filtro, texto: evento.target.value })}
        />
      </form>
      <div className="segmentos filtro-genero" role="group" aria-label="Filtrar perfumes">
        {GENEROS.map(([opcao, nome]) => (
          <button
            key={nome}
            type="button"
            className="segmento"
            aria-pressed={genero === opcao}
            onClick={() => aoMudar({ ...filtro, genero: opcao })}
          >
            {nome}, {filtrar(perfumes, { texto, genero: opcao }).length}
          </button>
        ))}
      </div>
    </>
  );
}
