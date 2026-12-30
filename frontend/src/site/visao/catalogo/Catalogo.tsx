import { useCatalogo } from "../../controle/contexto";
import { useVitrine } from "../../controle/vitrine";
import { Cartao } from "./Cartao";
import "./Catalogo.css";
import { EscolhaDeTamanho } from "./EscolhaDeTamanho";
import { Filtros } from "./Filtros";
import { Paginas } from "./Paginas";
import { SemResultado } from "./SemResultado";

export function Catalogo() {
  const { perfumes } = useCatalogo();
  const { visiveis, pagina, total, lista, mudarPagina, ...resto } = useVitrine();
  const { filtro, filtrarPor, semResultado, limparBusca } = resto;
  const { escolhido, escolher, fecharEscolha } = resto;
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
        {semResultado ? (
          <SemResultado filtro={filtro} aoLimpar={limparBusca} />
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
      <EscolhaDeTamanho perfume={escolhido} aoFechar={fecharEscolha} />
    </section>
  );
}
