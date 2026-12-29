import { useEffect, useRef, useState } from "react";
import { useAcao } from "../requisicoes";
import "./Desfazer.css";

const DURACAO = 8000;

type Props = {
  /** O que acabou de acontecer. */
  texto: string;
  acao: () => Promise<void>;
};

/**
 * Some depois de 8 segundos, mas espera quem está nele pelo teclado. Usar com `key` diferente a
 * cada acontecimento, para o tempo recomeçar.
 */
export function Desfazer({ texto, acao }: Props) {
  const [venceu, setVenceu] = useState(false);
  const [peloTeclado, setPeloTeclado] = useState(false);
  const [desfeito, setDesfeito] = useState(false);
  const { rodando, erro, rodar } = useAcao(async () => {
    await acao();
    setDesfeito(true);
  });
  const botao = useRef<HTMLButtonElement>(null);

  // o botão que causou isto costuma sair da tela e levar o foco junto
  useEffect(() => botao.current?.focus({ preventScroll: true }), [erro]);

  useEffect(() => {
    if (rodando) return;
    const relogio = setTimeout(() => setVenceu(true), DURACAO);
    return () => clearTimeout(relogio);
  }, [rodando]);

  const desfazer = () => {
    setVenceu(false);
    void rodar();
  };

  if (desfeito || (venceu && !peloTeclado)) return null;
  return (
    <div className="desfazer" role="status">
      <p>{erro ? erro.mensagem : texto}</p>
      <button
        ref={botao}
        type="button"
        className="em-texto"
        disabled={rodando}
        onClick={desfazer}
        onFocus={(evento) => setPeloTeclado(evento.target.matches(":focus-visible"))}
        onBlur={() => setPeloTeclado(false)}
      >
        {erro ? "Tentar de novo" : "Desfazer"}
      </button>
    </div>
  );
}
