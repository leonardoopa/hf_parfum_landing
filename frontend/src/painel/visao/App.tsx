import { Activity, useEffect, type ComponentType } from "react";
import { Falha } from "./pecas/Falha";
import { Navegacao } from "./pecas/Navegacao";
import "./painel.css";
import { TELAS, type Tela } from "../modelo/telas";
import { useRota } from "../controle/rotas";
import { useSessao } from "../controle/sessao";
import { Ajustes } from "./telas/Ajustes";
import { Entrar } from "./telas/Entrar";
import { Pedidos } from "./telas/Pedidos";
import { Perfumes } from "./telas/Perfumes";
import { Resumo } from "./telas/Resumo";
import { Vendas } from "./telas/Vendas";

const CONTEUDO: Record<Tela, ComponentType> = {
  resumo: Resumo,
  pedidos: Pedidos,
  vendas: Vendas,
  perfumes: Perfumes,
  ajustes: Ajustes,
};

function Painel() {
  const { tela } = useRota();
  const Conteudo = CONTEUDO[tela];
  useEffect(() => {
    document.title = `${TELAS[tela].nome}, Painel HF Parfum`;
  }, [tela]);
  return (
    <div className="painel">
      <a className="pular" href="#conteudo">
        Pular para o conteúdo
      </a>
      <Navegacao />
      <main id="conteudo" tabIndex={-1}>
        <Conteudo />
      </main>
    </div>
  );
}

export function App() {
  const { fase, conferir } = useSessao();
  if (fase === "conferindo") return <p className="abrindo">Abrindo o painel…</p>;
  if (fase === "sem resposta") {
    return (
      <main className="abrindo">
        <Falha texto="Não foi possível abrir o painel. Confira a internet." aoTentar={conferir} />
      </main>
    );
  }
  // escondido, e não desmontado: quem entra de novo encontra o que estava digitando
  return (
    <>
      {fase !== "fora" && (
        <Activity mode={fase === "dentro" ? "visible" : "hidden"}>
          <Painel />
        </Activity>
      )}
      {fase !== "dentro" && <Entrar />}
    </>
  );
}
