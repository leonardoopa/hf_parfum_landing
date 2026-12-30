import { Botao } from "../../../visao/Botao";
import { useAcao } from "../../controle/requisicoes";
import { Falha } from "./Falha";

/** Só enquanto a lista na tela tiver mais páginas: ao sair, leva junto a falha da busca antiga. */
export function MostrarMais({ buscar }: { buscar: () => Promise<void> }) {
  const { rodando, erro, rodar } = useAcao(buscar);
  return (
    <>
      {erro && <Falha texto={erro.mensagem} />}
      <Botao variante="contorno" disabled={rodando} onClick={rodar}>
        {erro ? "Tentar de novo" : "Mostrar mais"}
      </Botao>
    </>
  );
}
