import { useEffect, useRef } from "react";
import "./Aviso.css";

/** O que acabou de acontecer, quando o lugar em que se estava sumiu. Usar com `key`. */
export function Aviso({ frase }: { frase: string }) {
  const aviso = useRef<HTMLParagraphElement>(null);
  useEffect(() => aviso.current?.focus(), []);
  return (
    <p ref={aviso} className="aviso" role="status" tabIndex={-1}>
      {frase}
    </p>
  );
}
