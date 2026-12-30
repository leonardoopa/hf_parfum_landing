import { useState } from "react";
import type { Canal, Venda } from "../../modelo/tipos";
import { useMudancas } from "../../controle/mudancas";
import { Desfazer } from "../pecas/Desfazer";
import { Falha } from "../pecas/Falha";
import { LinhaDeVenda } from "../pecas/LinhaDeVenda";
import { MostrarMais } from "../pecas/MostrarMais";
import { NovaVenda } from "../pecas/NovaVenda";
import { Opcoes } from "../pecas/Opcoes";
import { Periodo } from "../pecas/Periodo";
import { Topo } from "../pecas/Topo";
import { periodoDe, porExtenso } from "../../modelo/periodo";
import { useRascunho } from "../../modelo/rascunho";
import { useAoVoltar } from "../../controle/requisicoes";
import { mudarParametro, useNoHistorico, useRota } from "../../controle/rotas";
import { NOME_DO_CANAL } from "../../modelo/texto";
import { useVendas } from "../../modelo/vendas";
import { FormularioDeVenda } from "./FormularioDeVenda";
import "./Vendas.css";

const CANAIS = [["", "Todos"], ...Object.entries(NOME_DO_CANAL)] as [Canal | "", string][];

const lerCanal = (texto: string | null) =>
  CANAIS.map(([valor]) => valor).find((valor) => valor && valor === texto) || null;

export function Vendas() {
  const { parametros } = useRota();
  const canal = lerCanal(parametros.get("canal"));
  const nova = parametros.has("nova");
  const [periodo, setPeriodo] = useState(() => periodoDe("mes", new Date()));
  const filtro = { ...periodo, canal };
  const lista = useVendas(filtro);
  const { itens, recarregar } = lista;
  const { feito, salvar, excluir, desfazer } = useMudancas(lista, filtro);
  // a venda fica guardada inteira: depois de recarregar, ela pode não estar na primeira página
  const [editando, setEditando] = useRascunho<Venda | null>("venda-aberta", () => null);
  useAoVoltar(recarregar);

  const aberta = nova ? null : editando;
  const fechar = () => (nova ? mudarParametro("nova", null) : setEditando(null));
  // sem resposta ao salvar, a venda pode ter sido gravada: a lista precisa mostrar
  const desistir = () => {
    fechar();
    recarregar();
  };
  useNoHistorico(() => {
    setEditando(null);
    recarregar();
  });

  return (
    <div className="vendas">
      <Topo titulo="Vendas">
        <NovaVenda />
      </Topo>
      <div className="vendas-filtros">
        <Periodo valor={periodo} aoMudar={setPeriodo} />
        <Opcoes
          rotulo="Canal"
          opcoes={CANAIS}
          valor={canal ?? ""}
          aoMudar={(novo) => mudarParametro("canal", novo || null)}
        />
      </div>
      <p className="vendas-periodo">{porExtenso(periodo)}</p>
      {lista.erro && <Falha texto={lista.erro.mensagem} aoTentar={recarregar} />}
      {!itens && lista.carregando && <p className="carregando">Carregando…</p>}
      {itens && !itens.length && (
        <p className="vendas-vazio">
          {`Nenhuma venda${canal ? ` pelo canal ${NOME_DO_CANAL[canal]}` : ""} neste período.`}
        </p>
      )}
      <ul aria-label="Vendas" aria-busy={lista.trocando}>
        {itens?.map((venda) => (
          <LinhaDeVenda key={venda.id} venda={venda} aoEditar={setEditando} aoExcluir={excluir} />
        ))}
      </ul>
      {lista.temMais && <MostrarMais buscar={lista.buscarMais} />}
      {(nova || aberta) && (
        <FormularioDeVenda
          key={aberta?.id ?? "nova"}
          venda={aberta}
          aoFechar={desistir}
          aoSalvar={(salva) => {
            fechar();
            salvar(salva, aberta);
          }}
        />
      )}
      {feito && <Desfazer key={feito.vez} texto={feito.texto} acao={() => desfazer(feito)} />}
    </div>
  );
}
