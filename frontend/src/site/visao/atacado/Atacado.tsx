import { useAtacado } from "../../controle/atacado";
import { useCatalogo } from "../../controle/contexto";
import { Filtros } from "../catalogo/Filtros";
import { SemResultado } from "../catalogo/SemResultado";
import { Retirados } from "../sacola/Retirados";
import "./Atacado.css";
import { PrecosDoAtacado } from "./PrecosDoAtacado";
import { ResumoDoPedido } from "./ResumoDoPedido";
import { TabelaDePedido } from "./TabelaDePedido";

export function Atacado() {
  const { minimo_atacado: minimo } = useCatalogo();
  const { retirados, titulo, visiveis, filtro, filtrarPor, limparBusca, ...resto } = useAtacado();
  const { vendoEscolhidos, alternar, esvaziar } = resto;
  return (
    <div className="largura atacado">
      <header className="atacado-topo">
        <h1>Seja um revendedor.</h1>
        <div>
          <p>
            A partir de {minimo} unidades, temos um preço agressivo para você, com a melhor margem
            de lucro do mercado.
          </p>
          <PrecosDoAtacado />
          <p>Misture perfumes e tamanhos como quiser.</p>
        </div>
      </header>
      <div className="atacado-lista">
        <Retirados itens={retirados} />
        {vendoEscolhidos ? (
          <h2 ref={titulo}>Só os escolhidos</h2>
        ) : (
          <div className="atacado-filtros">
            <Filtros filtro={filtro} aoMudar={filtrarPor} />
          </div>
        )}
        {visiveis.length > 0 ? (
          <TabelaDePedido perfumes={visiveis} />
        ) : (
          <SemResultado filtro={filtro} aoLimpar={limparBusca} />
        )}
      </div>
      <ResumoDoPedido
        vendoEscolhidos={vendoEscolhidos}
        aoAlternar={alternar}
        aoEsvaziar={esvaziar}
      />
    </div>
  );
}
