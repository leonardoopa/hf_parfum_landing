import { reais } from "../../dominio/dinheiro";
import { unidades } from "../../dominio/sacola";
import { Botao } from "../../ui/Botao";
import type { Venda } from "../api";
import { diaCurto, diaDe } from "../periodo";
import { useAcao } from "../requisicoes";
import { contarUnidades, NOME_DO_CANAL, NOME_DO_TIPO } from "../texto";
import { Falha } from "./Falha";
import { Itens } from "./Itens";
import "./Linha.css";
import "./LinhaDeVenda.css";

export const idDaVenda = (id: number) => `venda-${id}`;

type Props = {
  venda: Venda;
  aoEditar: (venda: Venda) => void;
  aoExcluir: (venda: Venda) => Promise<void>;
};

export function LinhaDeVenda({ venda, aoEditar, aoExcluir }: Props) {
  const { id, valor, data, canal, tipo, itens, observacao, pedido_codigo } = venda;
  const { rodando, erro, rodar } = useAcao(() => aoExcluir(venda));
  return (
    <li id={idDaVenda(id)} className="linha" tabIndex={-1}>
      <div className="linha-cabeca">
        <h2>{reais(valor)}</h2>
        <p className="venda-dia">{diaCurto(data, diaDe(new Date()))}</p>
        <p>{`${NOME_DO_CANAL[canal]}. ${NOME_DO_TIPO[tipo]}`}</p>
        <p>{contarUnidades(unidades(itens))}</p>
      </div>
      <div className="linha-corpo">
        <Itens itens={itens} />
        {pedido_codigo && <p className="venda-detalhe">Pedido {pedido_codigo}</p>}
        {observacao && <p className="venda-detalhe">{observacao}</p>}
      </div>
      <div className="linha-acoes">
        {erro && <Falha texto={erro.mensagem} />}
        <Botao variante="contorno" disabled={rodando} onClick={() => aoEditar(venda)}>
          Editar
        </Botao>
        <Botao variante="contorno" disabled={rodando} onClick={rodar}>
          Excluir
        </Botao>
      </div>
    </li>
  );
}
