import { memo } from "react";
import { quantidade } from "../../dominio/sacola";
import type { Ml, Perfume } from "../../dominio/tipos";
import { Quantidade } from "../../ui/Quantidade";
import { useSacola } from "../sacola/loja";
import "./TabelaDePedido.css";

type Definir = (codigo: string, ml: Ml, qtd: number) => void;

/** As quantidades chegam como números soltos para o `memo` deixar quietas as outras linhas. */
type PropsDaLinha = { perfume: Perfume; de100: number; de30: number; definir: Definir };

const Linha = memo(function Linha({ perfume, de100, de30, definir }: PropsDaLinha) {
  const { codigo, esgotado } = perfume;
  const tamanhos: [Ml, number][] = [
    [100, de100],
    [30, de30],
  ];
  return (
    <tr className={de100 + de30 > 0 ? "escolhido" : undefined}>
      <th scope="row">{codigo}</th>
      <td className="tabela-ref">{perfume.ref}</td>
      {tamanhos.map(([ml, qtd]) => (
        <td key={ml} className="tabela-qtd">
          <span className="tabela-ml">{ml} mL</span>
          {esgotado.includes(ml) ? (
            <span className="tabela-esgotado">Esgotado</span>
          ) : (
            <Quantidade
              tabSoNoCampo
              valor={qtd}
              rotulo={`${codigo} de ${ml} mL`}
              aoMudar={(nova) => definir(codigo, ml, nova)}
            />
          )}
        </td>
      ))}
    </tr>
  );
});

export function TabelaDePedido({ perfumes }: { perfumes: Perfume[] }) {
  const { itens, definir } = useSacola();
  return (
    <table className="tabela" aria-label="Quantidades por perfume">
      <thead>
        <tr>
          <th scope="col">Código</th>
          <th scope="col">Referência</th>
          <th scope="col">100 mL</th>
          <th scope="col">30 mL</th>
        </tr>
      </thead>
      <tbody>
        {perfumes.map((perfume) => (
          <Linha
            key={perfume.codigo}
            perfume={perfume}
            de100={quantidade(itens, perfume.codigo, 100)}
            de30={quantidade(itens, perfume.codigo, 30)}
            definir={definir}
          />
        ))}
      </tbody>
    </table>
  );
}
