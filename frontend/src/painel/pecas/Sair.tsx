import { Botao } from "../../ui/Botao";
import { useAcao } from "../requisicoes";
import { useSessao } from "../sessao";
import { Falha } from "./Falha";

export function Sair() {
  const { rodando, erro, rodar } = useAcao(useSessao().sair);
  return (
    <>
      {erro && <Falha texto={erro.mensagem} />}
      <Botao variante="contorno" disabled={rodando} onClick={() => rodar()}>
        Sair
      </Botao>
    </>
  );
}
