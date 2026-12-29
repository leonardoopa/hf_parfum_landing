import { useEffect, useEffectEvent, useState } from "react";
import { ErroDaApi } from "./api";

function comoErroDaApi(erro: unknown): ErroDaApi {
  if (erro instanceof ErroDaApi) return erro;
  throw erro;
}

type Resultado<T> = { versao: string; dados?: T; erro?: ErroDaApi };

/**
 * Busca de novo quando `chave` muda. Enquanto a nova resposta não chega, `dados` é a anterior e
 * `carregando` é verdadeiro. Resposta de uma chave antiga é descartada.
 */
export function useCarregamento<T>(chave: string, buscar: () => Promise<T>) {
  const [resultado, setResultado] = useState<Resultado<T>>({ versao: "" });
  const [tentativa, setTentativa] = useState(0);
  const versao = `${tentativa}:${chave}`;
  const buscarAgora = useEffectEvent(buscar);

  useEffect(() => {
    let vale = true;
    const guardar = (novo: Resultado<T>) => vale && setResultado(novo);
    buscarAgora().then(
      (dados) => guardar({ versao, dados }),
      (erro: unknown) => guardar({ versao, erro: comoErroDaApi(erro) }),
    );
    return () => {
      vale = false;
    };
  }, [versao]);

  return {
    dados: resultado.dados,
    erro: resultado.versao === versao ? resultado.erro : undefined,
    carregando: resultado.versao !== versao,
    versao: resultado.versao,
    recarregar: () => setTentativa((n) => n + 1),
    alterar: (mudar: (dados: T, versao: string) => T) =>
      setResultado((atual) =>
        atual.dados === undefined ? atual : { ...atual, dados: mudar(atual.dados, atual.versao) },
      ),
  };
}

/** Uma escrita por vez: diz se está rodando e guarda o último erro. */
export function useAcao<Args extends unknown[]>(acao: (...args: Args) => Promise<void>) {
  const [rodando, setRodando] = useState(false);
  const [erro, setErro] = useState<ErroDaApi | null>(null);

  const rodar = (...args: Args) => {
    setRodando(true);
    setErro(null);
    return acao(...args)
      .catch((falha: unknown) => setErro(comoErroDaApi(falha)))
      .finally(() => setRodando(false));
  };
  return { rodando, erro, rodar };
}
