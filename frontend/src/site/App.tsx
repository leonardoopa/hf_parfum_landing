import { Abertura } from "./abertura/Abertura";
import { Atacado } from "./atacado/Atacado";
import { Cabecalho } from "./Cabecalho";
import { Catalogo } from "./catalogo/Catalogo";
import { Rodape } from "./Rodape";
import { useRota } from "./rota";
import { ALoja } from "./secoes/ALoja";
import { ChamadaAtacado } from "./secoes/ChamadaAtacado";
import { ComoFunciona } from "./secoes/ComoFunciona";
import { Duvidas } from "./secoes/Duvidas";

function Cliente() {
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
    </>
  );
}
