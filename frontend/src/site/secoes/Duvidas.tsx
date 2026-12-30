import { semPreco } from "../../dominio/sacola";
import { avisoDeValorACombinar, precosEscritos } from "../../dominio/texto";
import type { Catalogo } from "../../dominio/tipos";
import { useCatalogo } from "../contexto";
import "./secao.css";
import "./Duvidas.css";

const duvidasDe = ({ precos, precos_atacado: atacado, minimo_atacado: minimo }: Catalogo) => [
  {
    pergunta: "O que é um perfume inspirado?",
    resposta:
      "É um perfume da HF com cheiro inspirado em um importado famoso. Não é o produto da marca citada: vem no frasco da HF, e a loja não tem vínculo com ela.",
  },
  {
    pergunta: "Quais são os tamanhos e os preços?",
    resposta: `${precosEscritos(precos)}. O preço é o mesmo para todos os perfumes.`,
  },
  {
    pergunta: "Como eu compro?",
    resposta:
      "Procure o perfume pelo nome que você conhece, escolha o tamanho e ponha na sacola. Ela abre o WhatsApp com o pedido escrito, e você só precisa enviar.",
  },
  {
    pergunta: "Como eu viro revendedor?",
    resposta: `A partir de ${minimo} unidades, somando qualquer perfume e tamanho, temos um preço agressivo para você: ${precosEscritos(atacado)}. ${avisoDeValorACombinar(semPreco(atacado))}`,
  },
  {
    pergunta: "Como são o pagamento e a entrega?",
    resposta: "Você combina os dois com a loja no WhatsApp. O envio é para todo o Brasil.",
  },
];

export function Duvidas() {
  const catalogo = useCatalogo();
  return (
    <section id="duvidas" className="duvidas secao largura" aria-labelledby="duvidas-titulo">
      <h2 id="duvidas-titulo">Dúvidas</h2>
      <div className="duvidas-lista">
        {duvidasDe(catalogo).map(({ pergunta, resposta }) => (
          <details key={pergunta}>
            <summary>{pergunta}</summary>
            <p>{resposta}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
