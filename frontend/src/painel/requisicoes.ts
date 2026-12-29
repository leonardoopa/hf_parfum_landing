import { useEffect, useEffectEvent, useRef, useState } from "react";
import { ErroDaApi } from "./api";

function comoErroDaApi(erro: unknown): ErroDaApi {
  if (erro instanceof ErroDaApi) return erro;
  console.error(erro);
  return new ErroDaApi(0, "Algo falhou nesta tela. Tente de novo.");
}

const PARADA = { rodando: false, erro: null };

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
    carregando,
    trocando: resultado.chave !== chave,
    versao: resultado.versao,
    recarregar,
    /** Muda o que está na tela sem buscar, seja de que versão for. */
    alterar: (mudar: (dados: T, versao: string) => T) => {
      alteracoes.current += 1;
      setResultado((atual) =>
        atual.dados === undefined ? atual : { ...atual, dados: mudar(atual.dados, atual.versao) },
      );
    },
  };
}

/** Quando a aba volta a aparecer: no celular, ela pode ter ficado horas parada. */
export function useAoVoltar(acao: () => void) {
  const agir = useEffectEvent(acao);
  useEffect(() => {
    const mudou = () => {
      if (document.visibilityState === "visible") agir();
    };
    document.addEventListener("visibilitychange", mudou);
    return () => document.removeEventListener("visibilitychange", mudou);
  }, []);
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
