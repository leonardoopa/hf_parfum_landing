import { Botao } from "../../../visao/Botao";
import { useAcao } from "../../controle/requisicoes";
import { useSessao } from "../../controle/sessao";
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
