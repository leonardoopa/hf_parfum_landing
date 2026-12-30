import type { SyntheticEvent } from "react";
import { filtrar } from "../../../modelo/busca";
import { plural } from "../../../modelo/texto";
import type { Genero } from "../../../modelo/tipos";
import { useCatalogo } from "../../controle/contexto";
import "../segmentos.css";
import "./Filtros.css";

export type Filtro = { texto: string; genero: Genero | null };

export const CAMPO_DE_BUSCA = "busca-de-perfume";

const GENEROS: [Genero | null, string][] = [
  [null, "Todos"],
  ["m", "Masculinos"],
  ["f", "Femininos"],
];

const contagem = (quantos: number) =>
  quantos === 0
    ? "Nenhum perfume encontrado"
    : `${quantos} ${plural(quantos, "perfume encontrado", "perfumes encontrados")}`;

// A lista já mudou enquanto se digitava: enviar só recolhe o teclado do celular.
function recolherTeclado(evento: SyntheticEvent<HTMLFormElement>) {
  evento.preventDefault();
  document.getElementById(CAMPO_DE_BUSCA)?.blur();
}

type Props = { filtro: Filtro; aoMudar: (filtro: Filtro) => void };

export function Filtros({ filtro, aoMudar }: Props) {
  const { perfumes } = useCatalogo();
  const { texto, genero } = filtro;
  const quantos = (opcao: Genero | null) => filtrar(perfumes, { texto, genero: opcao }).length;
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
            {nome}, {quantos(opcao)}
          </button>
        ))}
      </div>
      <p className="vh" role="status">
        {texto.trim() !== "" && contagem(quantos(genero))}
      </p>
    </>
  );
}
