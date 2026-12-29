import { Botao } from "../../ui/Botao";
import "./secao.css";
import "./ALoja.css";

export function ALoja() {
  return (
    <section className="loja secao largura" aria-labelledby="loja-titulo">
      <h2 id="loja-titulo" className="secao-filete">
        <strong>+20 mil clientes atendidos</strong> no varejo e no atacado, com envio para todo o
        Brasil.
      </h2>
      <div className="loja-presenca">
        <p>A HF Parfum esteve na Hairnor 2026.</p>
        <Botao
          variante="contorno"
          href="https://www.instagram.com/hfparfum_1/"
          target="_blank"
          rel="noopener noreferrer"
        >
          @hfparfum_1 no Instagram<span className="vh"> (abre em outra aba)</span>
        </Botao>
      </div>
    </section>
  );
}
