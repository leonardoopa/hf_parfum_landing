import { reais } from "../../../modelo/dinheiro";
import { unidades } from "../../../modelo/sacola";
import type { Ml, Perfume } from "../../../modelo/tipos";
import { useCatalogo } from "../../controle/contexto";
import { useSacola } from "../../modelo/loja";
import "./Cartao.css";
import { Palco } from "./Palco";

const TAMANHOS: Ml[] = [100, 30];

type Props = { perfume: Perfume; aoEscolher: (botao: HTMLButtonElement) => void };

/** O cartão inteiro abre a escolha: o botão do título se estende por cima dele. */
export function Cartao({ perfume, aoEscolher }: Props) {
  const { codigo, ref, notas, esgotado } = perfume;
  const { precos } = useCatalogo();
  const { itens } = useSacola();
  const naSacola = unidades(itens.filter((item) => item.codigo === codigo));
  return (
    <li className={naSacola ? "cartao cartao-na-sacola" : "cartao"}>
      <Palco perfume={perfume} />
      <div className="cartao-nome">
        <h3>
          <button
            type="button"
            aria-label={`${codigo}, inspirado em ${ref}. Escolher tamanho`}
            aria-haspopup="dialog"
            onClick={(evento) => aoEscolher(evento.currentTarget)}
          >
            {codigo}
          </button>
        </h3>
        <p className="cartao-ref">
          <span>Inspirado em</span> {ref}
        </p>
        <p className="cartao-notas">{notas}</p>
      </div>
      <div className="cartao-pe">
        {naSacola > 0 && <p className="cartao-quantos">{naSacola} na sacola</p>}
        <div className="cartao-precos">
          {TAMANHOS.map((ml) => (
            <p key={ml}>
              <span>{ml} mL</span>{" "}
              {esgotado.includes(ml) ? <span>Esgotado</span> : <b>{reais(precos[ml])}</b>}
            </p>
          ))}
        </div>
        <p className="cartao-acao">Escolher tamanho</p>
      </div>
    </li>
  );
}
