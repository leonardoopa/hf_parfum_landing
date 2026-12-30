import { useState } from "react";
import type { Perfume } from "../../../modelo/tipos";
import { Frasco } from "../Frasco";
import "./Palco.css";

/** Imagem do cartão: o frasco HF, que se desfaz em névoa e mostra em que perfume foi inspirado. */
export function Palco({ perfume: { ref, genero, foto } }: { perfume: Perfume }) {
  const [estado, setEstado] = useState<"carregando" | "pronto" | "falhou">("carregando");
  const frasco = <Frasco genero={genero} largura="190px" className="palco-hf" />;
  if (!foto || estado === "falhou") return <div className="palco">{frasco}</div>;

  return (
    <div className={estado === "pronto" ? "palco palco-troca palco-pronto" : "palco palco-troca"}>
      {frasco}
      <img
        className="palco-inspiracao"
        src={foto}
        alt=""
        loading="lazy"
        decoding="async"
        onLoad={() => setEstado("pronto")}
        onError={() => setEstado("falhou")}
      />
      {/* o cartão já diz o nome: a legenda é só para quem vê a foto */}
      <span className="palco-legenda" aria-hidden="true">
        Inspirado em {ref}
      </span>
    </div>
  );
}
