import { useState, type PointerEvent } from "react";
import type { Perfume } from "../../dominio/tipos";
import { Frasco } from "../Frasco";
import "./Palco.css";

type Props = {
  perfume: Perfume;
  aberto: boolean;
  aoAlternar: (abrir: boolean) => void;
};

/** Imagem do cartão: o frasco HF, que se desfaz em névoa e mostra o original quando há foto. */
export function Palco({ perfume: { codigo, ref, genero, foto }, aberto, aoAlternar }: Props) {
  const [original, setOriginal] = useState<"carregando" | "pronto" | "falhou">("carregando");
  const frasco = <Frasco genero={genero} largura="190px" className="palco-hf" />;
  if (!foto || original === "falhou") return <div className="palco">{frasco}</div>;

  const sairComCursor = (evento: PointerEvent) => {
    if (evento.pointerType === "mouse") aoAlternar(false);
  };
  const classes = ["palco", "palco-troca"];
  if (original === "pronto") classes.push("palco-pronto");
  if (aberto) classes.push("palco-aberto");
  return (
    <button
      type="button"
      className={classes.join(" ")}
      aria-pressed={aberto}
      aria-label={`Ver o original: ${ref}, ${codigo}`}
      onClick={() => aoAlternar(!aberto)}
      onPointerLeave={sairComCursor}
    >
      {frasco}
      <img
        className="palco-original"
        src={foto}
        alt=""
        loading="lazy"
        decoding="async"
        onLoad={() => setOriginal("pronto")}
        onError={() => setOriginal("falhou")}
      />
      <span className="palco-legenda">
        <span>Ver o original</span>
        <span>Original: {ref}</span>
      </span>
    </button>
  );
}
