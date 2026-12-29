import { useCallback, useRef } from "react";
import { reais } from "../../dominio/dinheiro";
import { Botao } from "../../ui/Botao";
import { useCatalogo } from "../contexto";
import { saidaDoTexto } from "./cena/tempo";
import { useCena } from "./usarCena";
import "./abertura.css";

const semQuebra = (texto: string) => texto.replaceAll(" ", "\u00a0");

export function Abertura() {
  const { perfumes, precos } = useCatalogo();
  const secao = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const aoRolar = useCallback((p: number) => {
    const saida = saidaDoTexto(p);
    secao.current?.style.setProperty("--saida", String(saida));
    secao.current?.toggleAttribute("data-saiu", saida === 1);
  }, []);
  const { estado, pausada, alternar } = useCena(canvas, aoRolar);

  // O texto some na névoa, mas continua no teclado: o foco traz a abertura de volta.
  const mostrarTexto = () => {
    if (secao.current?.hasAttribute("data-saiu")) secao.current.scrollIntoView();
  };

  return (
    <section ref={secao} className={`abertura abertura-${estado}`}>
      {estado !== "parada" && <canvas ref={canvas} className="abertura-cena" aria-hidden="true" />}
      <div className="abertura-palco" onFocus={mostrarTexto}>
        <div className="abertura-texto">
          <h1>Perfumes inspirados nos importados que você já conhece.</h1>
          <p>
            São {perfumes.length} cheiros em frasco HF.{" "}
            {semQuebra(`100 mL por ${reais(precos[100])}`)},{" "}
            {semQuebra(`30 mL por ${reais(precos[30])}`)}.
          </p>
          <Botao className="abertura-acao" href="#perfumes">
            Ver os perfumes
          </Botao>
        </div>
        {estado === "viva" && (
          <Botao className="abertura-pausa" variante="contorno" onClick={alternar}>
            {pausada ? "Continuar" : "Pausar"}
          </Botao>
        )}
      </div>
    </section>
  );
}
