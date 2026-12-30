import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { emDestaque, filtrar } from "../../../modelo/busca";
import { paginar } from "../../../modelo/paginas";
import type { Perfume } from "../../../modelo/tipos";
import { useCatalogo } from "../../controle/contexto";
import { Cartao } from "./Cartao";
import "./Catalogo.css";
import { EscolhaDeTamanho } from "./EscolhaDeTamanho";
import { Filtros, type Filtro } from "./Filtros";
import { Paginas } from "./Paginas";
import { SemResultado } from "./SemResultado";
import { usePagina } from "../../controle/usarPagina";

export function Catalogo() {
  const { perfumes } = useCatalogo();
  const { pagina: pedida, irPara, voltarAoInicio } = usePagina();
  const [filtro, setFiltro] = useState<Filtro>({ texto: "", genero: null });
  const [escolhido, setEscolhido] = useState<Perfume | null>(null);
  const lista = useRef<HTMLUListElement>(null);
  const abridor = useRef<HTMLButtonElement>(null);

  const achados = filtrar(emDestaque(perfumes), filtro);
  const { visiveis, pagina, total } = paginar(achados, pedida);

  const filtrarPor = (novo: Filtro) => {
    setFiltro(novo);
    voltarAoInicio();
  };
  const mudarPagina = (nova: number) => {
    flushSync(() => irPara(nova));
    lista.current?.scrollIntoView({ behavior: "instant", block: "start" });
    lista.current?.focus({ preventScroll: true });
  };
  const escolher = (perfume: Perfume, botao: HTMLButtonElement) => {
    abridor.current = botao;
    setEscolhido(perfume);
  };
  const fechar = () => {
    setEscolhido(null);
    abridor.current?.focus({ preventScroll: true });
  };

  return (
    <section id="perfumes" className="catalogo" aria-labelledby="catalogo-titulo">
      <div className="largura">
        <div className="catalogo-topo">
          <div>
            <h2 id="catalogo-titulo">Qual perfume você já usa?</h2>
            <p className="catalogo-dica">
              {perfumes.some(({ foto }) => foto) && (
                <span className="com-cursor">
                  Passe o cursor para ver em qual perfume ele foi inspirado.
                </span>
              )}
              <span className="com-toque">Toque no perfume para escolher o tamanho.</span>
            </p>
          </div>
          <Filtros filtro={filtro} aoMudar={filtrarPor} />
        </div>
        {achados.length === 0 && filtro.texto.trim() !== "" ? (
          <SemResultado filtro={filtro} aoLimpar={() => filtrarPor({ ...filtro, texto: "" })} />
        ) : (
          <ul
            className="catalogo-lista"
            ref={lista}
            tabIndex={-1}
            aria-label={`Perfumes, página ${pagina} de ${total}`}
          >
            {visiveis.map((perfume) => (
              <Cartao
                key={perfume.codigo}
                perfume={perfume}
                aoEscolher={(botao) => escolher(perfume, botao)}
              />
            ))}
          </ul>
        )}
        <Paginas pagina={pagina} total={total} aoMudar={mudarPagina} />
      </div>
      <EscolhaDeTamanho perfume={escolhido} aoFechar={fechar} />
    </section>
  );
}
