import frascoBranco from "../../../assets/frasco-branco.webp";
import frascoPreto from "../../../assets/frasco-preto.webp";
import "../../../visao/Botao.css";
import { IconeSeta } from "../../../visao/Icones";
import { PrecosDoAtacado } from "../atacado/PrecosDoAtacado";
import { useCatalogo } from "../../controle/contexto";
import { Ligacao } from "../../controle/rota";
import "./ChamadaAtacado.css";

export function ChamadaAtacado() {
  const { minimo_atacado: minimo } = useCatalogo();
  return (
    <section className="chamada largura" aria-labelledby="chamada-titulo">
      <div className="chamada-rotulo">
        <div className="chamada-texto">
          <h2 id="chamada-titulo">Seja um revendedor.</h2>
          <p>A partir de {minimo} unidades, temos um preço agressivo para você.</p>
          <PrecosDoAtacado />
          <p className="chamada-destaque">A melhor margem de lucro do mercado.</p>
          <Ligacao para="/atacado" className="botao botao-principal">
            Quero revender <IconeSeta para="direita" />
          </Ligacao>
        </div>
        <div className="chamada-frascos">
          <img src={frascoPreto} alt="" width="720" height="1200" loading="lazy" />
          <img src={frascoBranco} alt="" width="720" height="1200" loading="lazy" />
        </div>
      </div>
    </section>
  );
}
