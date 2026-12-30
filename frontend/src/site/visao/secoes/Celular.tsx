import type { CSSProperties, ReactNode } from "react";
import { Logo } from "../../../visao/Logo";
import "./Celular.css";

const CAMADAS_DA_BORDA = [1, 2, 3, 4];

// distância do centro e recuo no alto, em em: três degraus acompanham o canto redondo
const LADOS = [
  [10.6, 3],
  [10.04, 1.5],
  [8.9, 0.45],
].flatMap(([centro = 0, recuo]) => [
  { "--centro": `${centro}em`, "--recuo": `${recuo}em` },
  { "--centro": `${-centro}em`, "--recuo": `${recuo}em` },
]);

/** Aparelho com espessura e verso; as medidas são em `em`, então o tamanho vem da letra. */
export function Celular({ children }: { children: ReactNode }) {
  return (
    <div className="celular">
      <div className="celular-costas" aria-hidden="true">
        <Logo variante="completa" />
      </div>
      {CAMADAS_DA_BORDA.map((camada) => (
        <div key={camada} className="celular-borda" />
      ))}
      {LADOS.map((medidas) => (
        <div key={medidas["--centro"]} className="celular-lado" style={medidas as CSSProperties} />
      ))}
      <div className="celular-frente">
        <div className="celular-vidro">{children}</div>
        <div className="celular-brilho">
          <i />
        </div>
      </div>
    </div>
  );
}
