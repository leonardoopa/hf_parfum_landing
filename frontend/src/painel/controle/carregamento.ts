import { useEffect, useEffectEvent, useRef, useState } from "react";
import { comoErroDaApi, type ErroDaApi } from "../modelo/cliente";

type Resultado<T> = { versao: string; chave: string; dados?: T; erro?: ErroDaApi };

/**
 * Busca de novo quando `chave` muda. Enquanto a resposta não chega, `dados` é a anterior e
 * `trocando` diz que ela é de outra chave. `buscar` recebe o que já está na tela, se for da mesma
 * chave. Se só a atualização falhar, os dados ficam ao lado do erro.
 */
export function useCarregamento<T>(chave: string, buscar: (naTela?: T) => Promise<T>) {
  const [resultado, setResultado] = useState<Resultado<T>>({ versao: "", chave });
  const [tentativa, setTentativa] = useState(0);
  const alteracoes = useRef(0);
  const versao = `${tentativa}:${chave}`;
  const carregando = resultado.versao !== versao;
  const recarregar = () => setTentativa((n) => n + 1);
  const buscarAgora = useEffectEvent(() =>
    buscar(resultado.chave === chave ? resultado.dados : undefined),
  );

  useEffect(() => {
    let vale = true;
    const antes = alteracoes.current;
    const guardar = (novo: (atual: Resultado<T>) => Resultado<T>) => {
      if (!vale) return;
      // a resposta pode ter saído do servidor antes da alteração
      if (alteracoes.current === antes) setResultado(novo);
      else recarregar();
    };
    buscarAgora().then(
      (dados) => guardar(() => ({ versao, chave, dados })),
      (falha: unknown) =>
        guardar((atual) => ({
          versao,
          chave,
          dados: atual.chave === chave ? atual.dados : undefined,
          erro: comoErroDaApi(falha),
        })),
    );
    return () => {
      vale = false;
    };
  }, [versao, chave]);

  return {
    dados: resultado.dados,
    erro: carregando ? undefined : resultado.erro,
    /** Nada na tela ainda, e a resposta a caminho. */
    esperando: carregando && resultado.dados === undefined,
    trocando: resultado.chave !== chave,
    recarregar,
    /** Muda o que está na tela sem buscar, seja de que chave for. */
    alterar: (mudar: (dados: T) => T) => {
      alteracoes.current += 1;
      setResultado((atual) =>
        atual.dados === undefined ? atual : { ...atual, dados: mudar(atual.dados) },
      );
    },
  };
}
