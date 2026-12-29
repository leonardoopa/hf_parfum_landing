import { reais } from "../../dominio/dinheiro";
import { quantidade } from "../../dominio/sacola";
import type { Ml, Perfume } from "../../dominio/tipos";
import { useCatalogo } from "../contexto";
import { useSacola } from "../sacola/loja";
import "./Cartao.css";
import { Palco } from "./Palco";

const TAMANHOS: Ml[] = [100, 30];

type Props = {
  perfume: Perfume;
  /** Mostra o frasco original no lugar do HF. */
  aberto: boolean;
  aoAlternar: (abrir: boolean) => void;
  aoPor: (ml: Ml) => void;
};

export function Cartao({ perfume, aberto, aoAlternar, aoPor }: Props) {
  return (
    <li className={aberto ? "cartao cartao-aberto" : "cartao"} tabIndex={-1}>
      <Palco perfume={perfume} aberto={aberto} aoAlternar={aoAlternar} />
      <div className="cartao-nome">
        <h3>{perfume.codigo}</h3>
        <p className="cartao-ref">{perfume.ref}</p>
        <p className="cartao-notas">{perfume.notas}</p>
      </div>
      <div className="cartao-tamanhos">
        {TAMANHOS.map((ml) => (
          <Tamanho key={ml} perfume={perfume} ml={ml} aoPor={() => aoPor(ml)} />
        ))}
      </div>
    </li>
  );
}

function Tamanho({ perfume, ml, aoPor }: { perfume: Perfume; ml: Ml; aoPor: () => void }) {
  const { precos } = useCatalogo();
  const { itens } = useSacola();
  if (perfume.esgotado.includes(ml)) {
    return (
      <p className="tamanho tamanho-esgotado">
        <span>{ml} mL</span> <span>Esgotado</span>
      </p>
    );
  }
  const naSacola = quantidade(itens, perfume.codigo, ml);
  return (
    <button
      type="button"
      className={naSacola ? "tamanho tamanho-na-sacola" : "tamanho"}
      onClick={aoPor}
    >
      <span>
        {ml} mL{naSacola > 0 && ` (${naSacola})`}
      </span>{" "}
      <b>{reais(precos[ml])}</b>
      <svg viewBox="0 0 14 14" aria-hidden="true">
        <path d="M7 1v12M1 7h12" />
      </svg>
      <span className="vh">: pôr {perfume.codigo} na sacola</span>
    </button>
  );
}
