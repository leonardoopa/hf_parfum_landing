import { useState } from "react";
import { reais } from "../../dominio/dinheiro";
import { unidades } from "../../dominio/sacola";
import { Botao } from "../../ui/Botao";
import type { Pedido } from "../api";
import { quando } from "../periodo";
import { useAcao } from "../requisicoes";
import { avisoDeTotal, contar, contarUnidades, NOME_DO_ESTADO, NOME_DO_TIPO } from "../texto";
import { Falha } from "./Falha";
import "./LinhaDePedido.css";

const ITENS_A_VISTA = 4;

function Itens({ itens }: { itens: Pedido["itens"] }) {
  const [aberto, setAberto] = useState(false);
  // esconder uma linha só ocuparia o mesmo espaço
  const tudo = aberto || itens.length <= ITENS_A_VISTA + 1;
  const visiveis = tudo ? itens : itens.slice(0, ITENS_A_VISTA);
  return (
    <div className="pedido-itens">
      <ul>
        {visiveis.map(({ codigo, ref, ml, qtd }) => (
          <li key={`${codigo}-${ml}`}>
            <span>{qtd}</span> <b>{codigo}</b>{" "}
            <span>
              {ref}, {ml} mL
            </span>
          </li>
        ))}
      </ul>
      {!tudo && (
        <button type="button" className="em-texto" onClick={() => setAberto(true)}>
          Ver mais {contar(itens.length - ITENS_A_VISTA, "perfume")}
        </button>
      )}
    </div>
  );
}

export const idDoPedido = (id: number) => `pedido-${id}`;

type Marcar = (pedido: Pedido) => Promise<void>;
type Props = {
  pedido: Pedido;
  aoVender: (pedido: Pedido) => void;
  aoNaoFechar: Marcar;
  aoReabrir: Marcar;
};

function Aberto({ pedido, aoVender, aoNaoFechar }: Omit<Props, "aoReabrir">) {
  const { rodando, erro, rodar } = useAcao(() => aoNaoFechar(pedido));
  return (
    <div className="pedido-acoes">
      {erro && <Falha texto={erro.mensagem} aoTentar={rodar} />}
      <Botao disabled={rodando} onClick={() => aoVender(pedido)}>
        Vendido
      </Botao>
      <Botao variante="contorno" disabled={rodando} onClick={rodar}>
        Não fechou
      </Botao>
    </div>
  );
}

function Marcado({ pedido, aoReabrir }: Pick<Props, "pedido" | "aoReabrir">) {
  const { rodando, erro, rodar } = useAcao(() => aoReabrir(pedido));
  return (
    <div className="pedido-acoes">
      {erro && <Falha texto={erro.mensagem} aoTentar={rodar} />}
      <button type="button" className="em-texto" disabled={rodando} onClick={rodar}>
        {pedido.estado === "vendido" ? "Desfazer venda" : "Reabrir pedido"}
      </button>
    </div>
  );
}

export function LinhaDePedido({ pedido, aoVender, aoNaoFechar, aoReabrir }: Props) {
  const { id, codigo, tipo, estado, total, criado_em, itens, venda_id } = pedido;
  const aviso = avisoDeTotal(pedido);
  return (
    <li id={idDoPedido(id)} className="pedido" tabIndex={-1}>
      <div className="pedido-cabeca">
        <h2>{codigo}</h2>
        <p className="pedido-total">
          {total === null ? contarUnidades(unidades(itens)) : reais(total)}
        </p>
        <p>
          {NOME_DO_TIPO[tipo]}. {quando(criado_em, new Date())}
        </p>
        <p className={`pedido-estado pedido-${estado}`}>{NOME_DO_ESTADO[estado]}</p>
      </div>
      <div className="pedido-corpo">
        <Itens itens={itens} />
        {aviso && <p className="pedido-aviso">{aviso}</p>}
      </div>
      {estado === "aguardando" ? (
        <Aberto pedido={pedido} aoVender={aoVender} aoNaoFechar={aoNaoFechar} />
      ) : (
        // "Tentar de novo" vale só para a marca em que a ação falhou, nunca para a seguinte
        <Marcado key={`${estado} ${venda_id}`} pedido={pedido} aoReabrir={aoReabrir} />
      )}
    </li>
  );
}
