import { Logo } from "../../../visao/Logo";
import { navegar, useRota } from "../../controle/rotas";
import { TELAS, type Tela } from "../../modelo/telas";
import { Icone } from "./Icone";
import "./Navegacao.css";
import { Sair } from "./Sair";

export function Navegacao() {
  const { tela: atual } = useRota();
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
        <Sair />
      </div>
    </header>
  );
}
