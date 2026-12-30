import { useEffect, useId, useState } from "react";
import type { ErroDaApi } from "../modelo/api";
import { useAcao } from "./requisicoes";

export type ErrosDe<Dados> = Partial<Record<keyof Dados, string>>;

/** O campo com erro, ou a primeira opção do grupo com erro. */
const COM_ERRO = '[aria-invalid="true"], [data-erro] button';

function noCampo<Dados extends object>(dados: Dados, erro: ErroDaApi | null): ErrosDe<Dados> {
  if (!erro?.campo || !(erro.campo in dados)) return {};
  return { [erro.campo]: erro.mensagem } as ErrosDe<Dados>;
}

/**
 * Cada erro no seu campo, venha da tela ou do servidor, com o foco no primeiro. O que não é de um
 * campo sai em `falha`, e o foco vai para o botão de id `idDoBotao`.
 */
export function useFormulario<Dados extends object, Envio>(
  dados: Dados,
  guardar: (dados: Dados) => void,
  salvar: (envio: Envio) => Promise<void>,
) {
  const idDoBotao = useId();
  const [daTela, setDaTela] = useState<ErrosDe<Dados>>({});
  const [recusas, setRecusas] = useState(0);
  const { rodando, erro, rodar, esquecerErro } = useAcao(salvar);

  useEffect(() => {
    if (!recusas && !erro) return;
    const botao = document.getElementById(idDoBotao);
    const campo = botao?.closest("dialog, form")?.querySelector<HTMLElement>(COM_ERRO);
    (campo ?? botao)?.focus();
  }, [recusas, erro, idDoBotao]);

  const doServidor = noCampo(dados, erro);
  return {
    idDoBotao,
    gravando: rodando,
    erros: { ...doServidor, ...daTela },
    falha: erro && !Object.keys(doServidor).length ? erro.mensagem : null,
    mudar(mudanca: Partial<Dados>) {
      guardar({ ...dados, ...mudanca });
      const restantes = Object.entries(daTela).filter(([campo]) => !(campo in mudanca));
      setDaTela(Object.fromEntries(restantes) as ErrosDe<Dados>);
      esquecerErro();
    },
    recusar(erros: ErrosDe<Dados>) {
      setDaTela(erros);
      setRecusas((n) => n + 1);
    },
    enviar(envio: Envio) {
      setDaTela({});
      void rodar(envio);
    },
  };
}
