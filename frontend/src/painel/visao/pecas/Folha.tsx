import { useEffectEvent, useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { Botao } from "../../../visao/Botao";
import "./Folha.css";

type Props = {
  titulo: string;
  subtitulo?: string;
  aoFechar: () => void;
  /** Gravando: não fecha, e o que foi enviado não muda. */
  ocupada?: boolean;
  rodape: ReactNode;
  children: ReactNode;
};

/** Diálogo no computador, folha de altura inteira no celular. */
export function Folha({ titulo, subtitulo, aoFechar, ocupada, rodape, children }: Props) {
  const id = useId();
  const dialogo = useRef<HTMLDialogElement>(null);
  const cabeca = useRef<HTMLHeadingElement>(null);
  const fechouSozinha = useEffectEvent(() => {
    // navegador sem `closedby`: o segundo Esc seguido fecha, mesmo com "cancel" impedido
    if (ocupada) dialogo.current?.showModal();
    else aoFechar();
  });

  // antes de sair do documento, para o navegador devolver o foco a quem abriu
  useLayoutEffect(() => {
    const elemento = dialogo.current!;
    // "close" chega atrasado: pode ser de antes de reabrir
    const fechou = () => elemento.open || fechouSozinha();
    elemento.showModal();
    elemento.addEventListener("close", fechou);
    cabeca.current?.focus();
    return () => {
      elemento.removeEventListener("close", fechou);
      elemento.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogo}
      className="folha"
      aria-labelledby={id}
      closedby={ocupada ? "none" : "closerequest"}
      onCancel={(evento) => ocupada && evento.preventDefault()}
    >
      <header>
        <div>
          <h2 id={id} ref={cabeca} tabIndex={-1}>
            {titulo}
          </h2>
          {subtitulo && <p>{subtitulo}</p>}
        </div>
        <Botao variante="contorno" disabled={ocupada} onClick={aoFechar}>
          Fechar
        </Botao>
      </header>
      <div className="folha-corpo" inert={ocupada}>
        {children}
      </div>
      <footer>{rodape}</footer>
    </dialog>
  );
}
