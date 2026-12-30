import { CLIENTES_ATENDIDOS } from "../../../modelo/contato";
import { Contatos } from "../Contatos";
import "./secao.css";
import "./ALoja.css";

const FATOS = [
  ["Perfumes", "Inspirados nos importados, no frasco da HF, com 100 mL ou 30 mL."],
  ["Varejo e atacado", "De uma unidade para você a dezenas para revender."],
  ["Entrega", "Envio para todo o Brasil. Frete e prazo você combina no WhatsApp."],
  ["Eventos", "A HF Parfum esteve na Hairnor 2026."],
] as const;

export function ALoja() {
  return (
    <section id="a-loja" className="loja secao largura" aria-labelledby="loja-titulo">
      <h2 id="loja-titulo" className="secao-filete">
        <strong>{CLIENTES_ATENDIDOS}</strong> no varejo e no atacado.
      </h2>
      <dl className="loja-fatos">
        {FATOS.map(([termo, fato]) => (
          <div key={termo}>
            <dt>{termo}</dt>
            <dd>{fato}</dd>
          </div>
        ))}
      </dl>
      <Contatos />
    </section>
  );
}
