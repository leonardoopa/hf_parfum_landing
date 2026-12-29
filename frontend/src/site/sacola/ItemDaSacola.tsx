import { reais } from "../../dominio/dinheiro";
import type { Item } from "../../dominio/tipos";
import { Quantidade } from "../../ui/Quantidade";
import { useCatalogo } from "../contexto";
import { Frasco } from "../Frasco";
import "./ItemDaSacola.css";
import { useSacola } from "./loja";

/** No atacado a linha fica sem preço: o valor por unidade é combinado no WhatsApp. */
export function ItemDaSacola({ item, semPreco }: { item: Item; semPreco: boolean }) {
  const { perfumes, precos } = useCatalogo();
  const { definir } = useSacola();
  const { codigo, ml, qtd } = item;
  const perfume = perfumes.find((p) => p.codigo === codigo);
  const rotulo = `${codigo} de ${ml} mL`;
  return (
    <li className="item">
      <Frasco genero={perfume?.genero ?? "m"} largura="54px" />
      <div className="item-nome">
        <p>
          <b>{codigo}</b> <span>{ml} mL</span>
        </p>
        <p>{perfume?.ref}</p>
      </div>
      {!semPreco && <p className="item-preco">{reais(qtd * precos[ml])}</p>}
      <div className="item-acoes">
        <Quantidade valor={qtd} rotulo={rotulo} aoMudar={(nova) => definir(codigo, ml, nova)} />
        <button
          type="button"
          className="item-remover"
          aria-label={`Remover ${rotulo}`}
          onClick={() => definir(codigo, ml, 0)}
        >
          Remover
        </button>
      </div>
    </li>
  );
}
