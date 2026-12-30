import { api } from "../../modelo/api";
import { Falha } from "../pecas/Falha";
import { Sair } from "../pecas/Sair";
import { useAoVoltar } from "../../controle/aba";
import { useCarregamento } from "../../controle/carregamento";
import "./Ajustes.css";
import { PrecosPadrao } from "./PrecosPadrao";
import { TrocarSenha } from "./TrocarSenha";

export function Ajustes() {
  const { dados, erro, carregando, recarregar, alterar } = useCarregamento(
    "perfumes",
    api.perfumes,
  );
  useAoVoltar(recarregar);
  return (
    <div className="ajustes">
      <h1>Ajustes</h1>
      {erro && <Falha texto={erro.mensagem} aoTentar={recarregar} />}
      {!dados && carregando && <p className="carregando">Carregando…</p>}
      {dados && (
        <PrecosPadrao
          precos={dados.precos}
          aoSalvar={(precos) => alterar((atual) => ({ ...atual, precos }))}
        />
      )}
      <TrocarSenha />
      {/* no computador, o botão está na barra lateral */}
      <section className="ajustes-sair" aria-labelledby="titulo-sair">
        <h2 id="titulo-sair">Sair do painel</h2>
        <p>Para entrar de novo neste aparelho, será preciso digitar a senha.</p>
        <Sair />
      </section>
    </div>
  );
}
