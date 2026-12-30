import { useEffect } from "react";
import { Abertura } from "./abertura/Abertura";
import { Atacado } from "./atacado/Atacado";
import { Baloes } from "./Baloes";
import { Cabecalho } from "./Cabecalho";
import { Catalogo } from "./catalogo/Catalogo";
import { Rodape } from "./Rodape";
import { useRota } from "./rota";
import { ALoja } from "./secoes/ALoja";
import { ChamadaAtacado } from "./secoes/ChamadaAtacado";
import { ComoFunciona } from "./secoes/ComoFunciona";
import { Duvidas } from "./secoes/Duvidas";

/** Quem chega por "/#a-loja" cai na seção, que ainda não existia quando o navegador a procurou. */
function useAncoraDoEndereco() {
  useEffect(() => {
    if (window.scrollY > 0) return;
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, []);
}

function Cliente() {
  useAncoraDoEndereco();
  return (
    <>
      <Abertura />
      <Catalogo />
      <ComoFunciona />
      <ChamadaAtacado />
      <ALoja />
      <Duvidas />
    </>
  );
}

export function App() {
  const rota = useRota();
  return (
    <>
      <a className="pular" href="#conteudo">
        Pular para o conteúdo
      </a>
      <Cabecalho />
      <main id="conteudo" tabIndex={-1}>
        {rota === "atacado" ? <Atacado /> : <Cliente />}
      </main>
      <Rodape />
      <Baloes />
    </>
  );
}
