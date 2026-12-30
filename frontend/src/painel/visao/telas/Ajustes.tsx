import { useTelaDeAjustes } from "../../controle/telas/ajustes";
import { Espera } from "../pecas/Espera";
import { Sair } from "../pecas/Sair";
import "./Ajustes.css";
import { PrecosPadrao } from "./PrecosPadrao";
import { TrocarSenha } from "./TrocarSenha";

export function Ajustes() {
  const { busca, precos, mudarPrecos } = useTelaDeAjustes();
  return (
    <div className="ajustes">
      <h1>Ajustes</h1>
      <Espera busca={busca} />
      {precos && <PrecosPadrao precos={precos} aoSalvar={mudarPrecos} />}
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
