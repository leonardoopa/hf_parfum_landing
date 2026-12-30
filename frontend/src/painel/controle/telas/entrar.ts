import { useEffect, useRef, useState, type FormEvent } from "react";
import type { ErroDaApi } from "../../modelo/cliente";
import { useAcao } from "../acao";
import { useSessao } from "../sessao";

const FRASES: Record<number, string> = {
  401: "Senha errada. Confira e tente de novo.",
  429: "Foram muitas tentativas. Espere 15 minutos e tente de novo.",
};
const fraseDe = ({ status, mensagem }: ErroDaApi) => FRASES[status] ?? mensagem;

export function useTelaDeEntrada() {
  const { fase, entrar } = useSessao();
  const [senha, digitar] = useState("");
  const { rodando, erro, rodar } = useAcao(entrar);
  const campo = useRef<HTMLInputElement>(null);

  // ao abrir e a cada erro, o próximo passo é digitar
  useEffect(() => campo.current?.focus(), [erro]);

  return {
    vencida: fase === "vencida",
    campo,
    senha,
    digitar,
    entrando: rodando,
    falha: erro && fraseDe(erro),
    enviar: (evento: FormEvent) => {
      evento.preventDefault();
      void rodar(senha);
    },
  };
}
