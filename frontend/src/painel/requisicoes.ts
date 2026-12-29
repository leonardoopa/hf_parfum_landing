import { useEffect, useEffectEvent, useState } from "react";
import { ErroDaApi } from "./api";

function comoErroDaApi(erro: unknown): ErroDaApi {
  if (erro instanceof ErroDaApi) return erro;
  console.error(erro);
  return new ErroDaApi(0, "Algo falhou nesta tela. Tente de novo.");
}

const PARADA = { rodando: false, erro: null };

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

/** Uma escrita por vez: diz se está rodando e guarda o erro da última. */
export function useAcao<Args extends unknown[]>(acao: (...args: Args) => Promise<void>) {
  const [estado, setEstado] = useState<{ rodando: boolean; erro: ErroDaApi | null }>(PARADA);

  const rodar = (...args: Args) => {
    setEstado({ rodando: true, erro: null });
    return acao(...args).then(
      () => setEstado(PARADA),
      (falha: unknown) => setEstado({ rodando: false, erro: comoErroDaApi(falha) }),
    );
  };
  const esquecerErro = () => setEstado((atual) => (atual.rodando ? atual : PARADA));
  return { ...estado, rodar, esquecerErro };
}

/** Para `.catch`: 409 quer dizer que a tela está velha. O resto continua sendo erro. */
export const seConflito = (aoConflito: () => void) => (erro: unknown) => {
  if (!(erro instanceof ErroDaApi) || erro.status !== 409) throw erro;
  aoConflito();
};

/** O valor depois que ele para de mudar, para não buscar a cada letra. */
export function useAtrasado(valor: string, espera = 250): string {
  const [parado, setParado] = useState(valor);
  useEffect(() => {
    const relogio = setTimeout(() => setParado(valor), espera);
    return () => clearTimeout(relogio);
  }, [valor, espera]);
  return parado;
}
