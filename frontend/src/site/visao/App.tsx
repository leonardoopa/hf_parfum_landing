import { useEffect } from "react";
import { Abertura } from "./abertura/Abertura";
import { Atacado } from "./atacado/Atacado";
import { Baloes } from "./Baloes";
import { Cabecalho } from "./Cabecalho";
import { Catalogo } from "./catalogo/Catalogo";
import { Rodape } from "./Rodape";
import { useRota } from "../controle/rota";
import { ALoja } from "./secoes/ALoja";
import { ChamadaAtacado } from "./secoes/ChamadaAtacado";
import { ComoFunciona } from "./secoes/ComoFunciona";
import { Duvidas } from "./secoes/Duvidas";

/**
 * Quem chega por "/#a-loja" cai na seção, que ainda não existia quando o navegador a procurou. O
 * link de uma página do catálogo cai no catálogo.
 */
function useAncoraDoEndereco() {
  useEffect(() => {
    if (window.scrollY > 0) return;
    const { hash, search } = window.location;
    const secao = hash.slice(1) || (new URLSearchParams(search).has("pagina") ? "perfumes" : "");
    document.getElementById(secao)?.scrollIntoView();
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
