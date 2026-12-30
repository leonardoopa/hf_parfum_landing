import { useCallback, useRef } from "react";
import { CLIENTES_ATENDIDOS } from "../../../modelo/contato";
import { reais } from "../../../modelo/dinheiro";
import { Botao } from "../../../visao/Botao";
import { IconeContinuar, IconePausar, IconeSeta } from "../../../visao/Icones";
import { useCatalogo } from "../../controle/contexto";
import { visaoDoTexto } from "./cena/tempo";
import { useCena } from "../../controle/cena";
import { useFocoForaDaNevoa } from "../../controle/focoForaDaNevoa";
import "./abertura.css";

const carregarCena = () => import("./cena/iniciar").then(({ iniciarCena }) => iniciarCena);

const semQuebra = (texto: string) => texto.replaceAll(" ", "\u00a0");

export function Abertura() {
  const { perfumes, precos } = useCatalogo();
  const secao = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const aoRolar = useCallback((p: number) => {
    const visao = visaoDoTexto(p, window.innerWidth <= window.innerHeight);
    secao.current?.style.setProperty("--visao", String(visao));
    secao.current?.toggleAttribute("data-saiu", visao === 0);
  }, []);
  const { estado, comCanvas, pausada, alternar } = useCena(canvas, carregarCena, aoRolar);
  useFocoForaDaNevoa(secao, estado === "viva");

  // O texto some na névoa, mas continua no teclado: o foco traz a abertura de volta.
  const mostrarTexto = () => {
    if (secao.current?.hasAttribute("data-saiu")) secao.current.scrollIntoView();
  };

  return (
    <section ref={secao} className={`abertura abertura-${estado}`}>
      {comCanvas && <canvas ref={canvas} className="abertura-cena" aria-hidden="true" />}
      <div className="abertura-palco" onFocus={mostrarTexto}>
        <div className="abertura-texto">
          <h1>Perfumes inspirados nos importados que você já conhece.</h1>
          <p>
            São {perfumes.length} cheiros em frasco HF.{" "}
            {semQuebra(`100 mL por ${reais(precos[100])}`)},{" "}
            {semQuebra(`30 mL por ${reais(precos[30])}`)}.
          </p>
          <p className="abertura-clientes">{CLIENTES_ATENDIDOS}.</p>
          <Botao className="abertura-acao" href="#perfumes">
            Ver os perfumes <IconeSeta para="baixo" />
          </Botao>
        </div>
        {estado === "viva" && (
          <Botao className="abertura-pausa" variante="contorno" onClick={alternar}>
            {pausada ? <IconeContinuar /> : <IconePausar />}
            {pausada ? "Continuar" : "Pausar"} <span className="vh">o spray</span>
          </Botao>
        )}
      </div>
    </section>
  );
}
