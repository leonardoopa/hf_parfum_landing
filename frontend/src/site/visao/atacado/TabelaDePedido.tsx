/* eslint-disable jsx-a11y/no-redundant-roles, jsx-a11y/no-interactive-element-to-noninteractive-role --
   o Safari esquece que isto é uma tabela quando o CSS do celular muda o `display` */
import { memo } from "react";
import { quantidade } from "../../../modelo/sacola";
import type { Ml, Perfume } from "../../../modelo/tipos";
import { Quantidade } from "../../../visao/Quantidade";
import { useSacola } from "../../controle/sacola";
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
    <tr role="row" className={de100 + de30 > 0 ? "escolhido" : undefined}>
      <th scope="row" role="rowheader">
        {codigo}
      </th>
      <td role="cell" className="tabela-ref">
        {perfume.ref}
      </td>
      {tamanhos.map(([ml, qtd]) => (
        <td key={ml} role="cell" className="tabela-qtd">
          <span className="tabela-ml">{ml} mL</span>
          {esgotado.includes(ml) ? (
            <span className="tabela-esgotado">Esgotado</span>
          ) : (
            <Quantidade
              tabSoNoCampo
              valor={qtd}
              rotulo={`${codigo} ${perfume.ref} de ${ml} mL`}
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
    <table role="table" className="tabela" aria-label="Quantidades por perfume">
      <thead role="rowgroup">
        <tr role="row">
          <th scope="col" role="columnheader">
            Código
          </th>
          <th scope="col" role="columnheader">
            Inspirado em
          </th>
          <th scope="col" role="columnheader">
            100 mL
          </th>
          <th scope="col" role="columnheader">
            30 mL
          </th>
        </tr>
      </thead>
      <tbody role="rowgroup">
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
