import { useId, useRef, useState } from "react";
import { filtrar } from "../../../modelo/busca";
import { definir, mudar, unidades } from "../../../modelo/sacola";
import type { Item, Ml, Perfume } from "../../../modelo/tipos";
import { Quantidade } from "../../../visao/Quantidade";
import { contarUnidades } from "../../modelo/texto";
import "./EditorDeItens.css";

const TAMANHOS: Ml[] = [100, 30];
const SUGESTOES = 5;

/** `ref` é opcional: sem ela, o nome vem de `perfumes`. */
type ItemDoEditor = Item & { ref?: string };

type Props = {
  itens: ItemDoEditor[];
  aoMudar: (itens: ItemDoEditor[]) => void;
  perfumes: Perfume[];
  erro?: string;
};

type PropsDaBusca = {
  perfumes: Perfume[];
  aoEscolher: (codigo: string, ml: Ml) => void;
  erro?: string;
};

function Acrescentar({ perfumes, aoEscolher, erro }: PropsDaBusca) {
  const id = useId();
  const campo = useRef<HTMLInputElement>(null);
  const [texto, setTexto] = useState("");
  const achados = texto.trim() ? filtrar(perfumes, { texto, genero: null }) : [];

  const escolher = (codigo: string, ml: Ml) => {
    aoEscolher(codigo, ml);
    setTexto("");
    campo.current?.focus();
  };

  return (
    <div className="acrescentar">
      <label className="campo">
        Acrescentar perfume
        <input
          ref={campo}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={Boolean(erro)}
          aria-describedby={id}
          value={texto}
          onChange={(evento) => setTexto(evento.target.value)}
        />
      </label>
      <p id={id} className="erro-do-campo">
        {erro}
      </p>
      <ul>
        {achados.slice(0, SUGESTOES).map(({ codigo, ref }) => (
          <li key={codigo}>
            <span>
              <b>{codigo}</b> {ref}
            </span>
            {TAMANHOS.map((ml) => (
              <button
                key={ml}
                type="button"
                aria-label={`Acrescentar ${codigo} ${ml} mL`}
                onClick={() => escolher(codigo, ml)}
              >
                {ml} mL
              </button>
            ))}
          </li>
        ))}
      </ul>
      {texto.trim() && !achados.length && <p>Nenhum perfume com esse nome ou código.</p>}
    </div>
  );
}

export function EditorDeItens({ itens, aoMudar, perfumes, erro }: Props) {
  const grupo = useRef<HTMLDivElement>(null);
  const refDe = (item: ItemDoEditor) =>
    item.ref ?? perfumes.find(({ codigo }) => codigo === item.codigo)?.ref;

  const mudarQuantidade = ({ codigo, ml }: Item, qtd: number) => {
    // a linha some com o foco dentro dela
    if (qtd === 0 && grupo.current?.contains(document.activeElement)) grupo.current.focus();
    aoMudar(definir(itens, codigo, ml, qtd));
  };

  return (
    <div className="editor-de-itens">
      <div ref={grupo} role="group" aria-label="Perfumes" tabIndex={-1}>
        <p className="editor-soma">
          Perfumes <span>{contarUnidades(unidades(itens))}</span>
        </p>
        {itens.map((item) => (
          <div key={`${item.codigo}-${item.ml}`} className="editor-linha">
            <p>
              <b>{item.codigo}</b> <span>{refDe(item)}</span>
              <small>{item.ml} mL</small>
            </p>
            <Quantidade
              rotulo={`${item.codigo} ${item.ml} mL`}
              valor={item.qtd}
              aoMudar={(qtd) => mudarQuantidade(item, qtd)}
            />
          </div>
        ))}
      </div>
      <Acrescentar
        perfumes={perfumes}
        erro={erro}
        aoEscolher={(codigo, ml) => aoMudar(mudar(itens, codigo, ml, 1))}
      />
    </div>
  );
}
