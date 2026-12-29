import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { emDestaque, filtrar } from "../../dominio/busca";
import { LIMITE_POR_ITEM, quantidade, unidades } from "../../dominio/sacola";
import { plural } from "../../dominio/texto";
import type { Ml } from "../../dominio/tipos";
import { Botao } from "../../ui/Botao";
import { useCatalogo } from "../contexto";
import { useSacola } from "../sacola/loja";
import { Cartao } from "./Cartao";
import "./Catalogo.css";
import { Filtros, type Filtro } from "./Filtros";
import { SemResultado } from "./SemResultado";

const PRIMEIROS = 12;

const contagem = (quantos: number) =>
  quantos === 0
    ? "Nenhum perfume encontrado"
    : `${quantos} ${plural(quantos, "perfume encontrado", "perfumes encontrados")}`;

export function Catalogo() {
  const { perfumes } = useCatalogo();
  const { itens, mudar } = useSacola();
  const [filtro, setFiltro] = useState<Filtro>({ texto: "", genero: null });
  const [todos, setTodos] = useState(false);
  const [aberto, setAberto] = useState<string | null>(null);
  const [aviso, setAviso] = useState("");
  const lista = useRef<HTMLUListElement>(null);

  const buscando = filtro.texto.trim() !== "";
  const achados = filtrar(emDestaque(perfumes), filtro);
  const resumido = !todos && !buscando && achados.length > PRIMEIROS;
  const visiveis = resumido ? achados.slice(0, PRIMEIROS) : achados;

  // o botão some ao abrir a lista: o foco segue para o primeiro cartão novo
  const mostrarTodos = () => {
    flushSync(() => setTodos(true));
    const novo = lista.current?.children[PRIMEIROS] as HTMLElement | undefined;
    novo?.focus({ preventScroll: true });
  };
  const alternar = (codigo: string, abrir: boolean) =>
    setAberto((atual) => (abrir ? codigo : atual === codigo ? null : atual));
  const por = (codigo: string, ml: Ml) => {
    if (quantidade(itens, codigo, ml) >= LIMITE_POR_ITEM) {
      setAviso(`${codigo} de ${ml} mL já está no limite de ${LIMITE_POR_ITEM} unidades.`);
      return;
    }
    mudar(codigo, ml, 1);
    const total = unidades(itens) + 1;
    setAviso(
      `${codigo} de ${ml} mL na sacola. Total de ${total} ${plural(total, "unidade", "unidades")}.`,
    );
  };

  return (
    <section id="perfumes" className="catalogo" aria-labelledby="catalogo-titulo">
      <div className="largura">
        <div className="catalogo-topo">
          <div>
            <h2 id="catalogo-titulo">Qual perfume você já usa?</h2>
            {perfumes.some(({ foto }) => foto) && (
              <p className="catalogo-dica">
                <span className="com-cursor">Passe o cursor</span>
                <span className="com-toque">Toque</span> no frasco HF para ver o perfume original.
              </p>
            )}
          </div>
          <Filtros filtro={filtro} aoMudar={setFiltro} />
        </div>
        <p className="vh" role="status">
          {buscando && contagem(achados.length)}
        </p>
        <p className="vh" role="status">
          {aviso}
        </p>
        {buscando && achados.length === 0 ? (
          <SemResultado filtro={filtro} aoLimpar={() => setFiltro({ ...filtro, texto: "" })} />
        ) : (
          <ul className="catalogo-lista" ref={lista}>
            {visiveis.map((perfume) => (
              <Cartao
                key={perfume.codigo}
                perfume={perfume}
                aberto={aberto === perfume.codigo}
                aoAlternar={(abrir) => alternar(perfume.codigo, abrir)}
                aoPor={(ml) => por(perfume.codigo, ml)}
              />
            ))}
          </ul>
        )}
        {resumido && (
          <Botao variante="contorno" className="catalogo-mais" onClick={mostrarTodos}>
            Ver todos os {achados.length}
          </Botao>
        )}
      </div>
    </section>
  );
}
