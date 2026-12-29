import frascoBranco from "../../assets/frasco-branco.webp";
import frascoPreto from "../../assets/frasco-preto.webp";
import "../../ui/Botao.css";
import { useCatalogo } from "../contexto";
import { Ligacao } from "../rota";
import "./ChamadaAtacado.css";

export function ChamadaAtacado() {
  const { minimo_atacado: minimo } = useCatalogo();
  return (
    <section className="chamada largura" aria-labelledby="chamada-titulo">
      <div className="chamada-rotulo">
        <div className="chamada-texto">
          <h2 id="chamada-titulo">Compra para revender?</h2>
          <p>
            A partir de {minimo} unidades, somando qualquer perfume e tamanho, o preço é melhor. A
            loja informa o valor por unidade no WhatsApp.
          </p>
          <Ligacao para="/atacado" className="botao botao-principal">
            Ir para o atacado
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
