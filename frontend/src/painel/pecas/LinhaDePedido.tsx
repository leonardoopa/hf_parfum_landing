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

type Props = {
  pedido: Pedido;
  aoVender: (pedido: Pedido) => void;
  aoNaoFechar: (pedido: Pedido) => Promise<void>;
  aoReabrir: (pedido: Pedido) => Promise<void>;
};

export function LinhaDePedido({ pedido, aoVender, aoNaoFechar, aoReabrir }: Props) {
  const { id, codigo, tipo, estado, total, criado_em, itens } = pedido;
  const aberto = estado === "aguardando";
  const { rodando, erro, rodar } = useAcao(() =>
    aberto ? aoNaoFechar(pedido) : aoReabrir(pedido),
  );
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
      <div className="pedido-acoes">
        {erro && <Falha texto={erro.mensagem} aoTentar={rodar} />}
        {aberto ? (
          <>
            <Botao disabled={rodando} onClick={() => aoVender(pedido)}>
              Vendido
            </Botao>
            <Botao variante="contorno" disabled={rodando} onClick={rodar}>
              Não fechou
            </Botao>
          </>
        ) : (
          <button type="button" className="em-texto" disabled={rodando} onClick={rodar}>
            {estado === "vendido" ? "Desfazer venda" : "Reabrir pedido"}
          </button>
        )}
      </div>
    </li>
  );
}
