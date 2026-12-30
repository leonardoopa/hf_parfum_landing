import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "../modelo/api";
import { quandoSessaoVencer, type ErroDaApi } from "../modelo/cliente";
import { descartarRascunhos } from "../modelo/rascunho";

/** "vencida" é a sessão que acabou com o painel aberto: as telas esperam a nova entrada. */
export type Fase = "conferindo" | "sem resposta" | "fora" | "vencida" | "dentro";

type Sessao = {
  fase: Fase;
  conferir: () => void;
  entrar: (senha: string) => Promise<void>;
  sair: () => Promise<void>;
};

const ContextoDaSessao = createContext<Sessao | null>(null);

const faseAoAbrir = () =>
  api.eu().then(
    (): Fase => "dentro",
    ({ status }: ErroDaApi): Fase => (status === 401 ? "fora" : "sem resposta"),
  );

export function ProvedorDaSessao({ children }: { children: ReactNode }) {
  const [fase, setFase] = useState<Fase>("conferindo");

  useEffect(() => {
    void faseAoAbrir().then(setFase);
    return quandoSessaoVencer(() => setFase((atual) => (atual === "dentro" ? "vencida" : atual)));
  }, []);

  const sessao: Sessao = {
    fase,
    conferir: () => {
      setFase("conferindo");
      void faseAoAbrir().then(setFase);
    },
    entrar: async (senha) => {
      await api.entrar(senha);
      setFase("dentro");
    },
    sair: async () => {
      await api.sair();
      descartarRascunhos();
      setFase("fora");
    },
  };
  return <ContextoDaSessao value={sessao}>{children}</ContextoDaSessao>;
}

export function useSessao(): Sessao {
  const sessao = useContext(ContextoDaSessao);
  if (!sessao) throw new Error("useSessao só funciona dentro de ProvedorDaSessao");
  return sessao;
}
