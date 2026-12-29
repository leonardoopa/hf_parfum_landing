import { Botao } from "../../ui/Botao";
import { Logo } from "../../ui/Logo";
import { useAcao } from "../requisicoes";
import { navegar, TELAS, useRota, type Tela } from "../rotas";
import { useSessao } from "../sessao";
import { Falha } from "./Falha";
import { Icone } from "./Icone";
import "./Navegacao.css";

export function Navegacao() {
  const { tela: atual } = useRota();
  const sair = useAcao(useSessao().sair);
  return (
    <header className="lateral">
      <Logo variante="cabecalho" />
      <nav aria-label="Painel">
        {(Object.keys(TELAS) as Tela[]).map((tela) => (
          <a
            key={tela}
            href={TELAS[tela].caminho}
            aria-current={tela === atual ? "page" : undefined}
            onClick={navegar}
          >
            <Icone tela={tela} />
            {TELAS[tela].nome}
          </a>
        ))}
      </nav>
      <div className="lateral-sair">
        {sair.erro && <Falha texto={sair.erro.mensagem} />}
        <Botao variante="contorno" disabled={sair.rodando} onClick={() => sair.rodar()}>
          Sair
        </Botao>
      </div>
    </header>
  );
}
