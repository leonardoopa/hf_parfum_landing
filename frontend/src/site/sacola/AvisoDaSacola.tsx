import { useEffect, useState, type PointerEvent } from "react";
import type { Item } from "../../dominio/tipos";
import { Botao } from "../../ui/Botao";
import "./AvisoDaSacola.css";
import { useSacola } from "./loja";

const DURACAO = 6000;

/** Confirma, abaixo do botão Sacola, o que a escolha acabou de pôr. */
export function AvisoDaSacola({ aoVer }: { aoVer: () => void }) {
  const { posto, esquecerPosto } = useSacola();
  const ver = () => {
    esquecerPosto();
    aoVer();
  };
  return (
    <div className="aviso-da-sacola" role="status">
      {posto && <Recado item={posto} aoSumir={esquecerPosto} aoVer={ver} />}
    </div>
  );
}

type Props = { item: Item; aoSumir: () => void; aoVer: () => void };

function Recado({ item, aoSumir, aoVer }: Props) {
  const { codigo, ml, qtd } = item;
  const [sobCursor, setSobCursor] = useState(false);
  const [comFoco, setComFoco] = useState(false);
  const parado = sobCursor || comFoco;

  useEffect(() => {
    if (parado) return;
    const relogio = window.setTimeout(aoSumir, DURACAO);
    return () => window.clearTimeout(relogio);
  }, [item, parado, aoSumir]);

  // no toque, o "cursor" ficaria sobre o aviso até tocar em outro lugar
  const cursor = (sobre: boolean) => (evento: PointerEvent) => {
    if (evento.pointerType === "mouse") setSobCursor(sobre);
  };
  return (
    <div
      onPointerEnter={cursor(true)}
      onPointerLeave={cursor(false)}
      onFocus={() => setComFoco(true)}
      onBlur={() => setComFoco(false)}
    >
      <p>
        {qtd === 1
          ? `${codigo} de ${ml} mL na sacola.`
          : `${qtd} unidades de ${codigo}, ${ml} mL, na sacola.`}
      </p>
      <Botao variante="contorno" onClick={aoVer}>
        Ver sacola
      </Botao>
    </div>
  );
}
