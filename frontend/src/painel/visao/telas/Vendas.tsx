import { filtrarPorCanal, useTelaDeVendas } from "../../controle/telas/vendas";
import { porExtenso } from "../../modelo/periodo";
import { NOME_DO_CANAL } from "../../modelo/texto";
import type { Canal } from "../../modelo/tipos";
import { Desfazer } from "../pecas/Desfazer";
import { Espera } from "../pecas/Espera";
import { LinhaDeVenda } from "../pecas/LinhaDeVenda";
import { MostrarMais } from "../pecas/MostrarMais";
import { NovaVenda } from "../pecas/NovaVenda";
import { Opcoes } from "../pecas/Opcoes";
import { Periodo } from "../pecas/Periodo";
import { Topo } from "../pecas/Topo";
import { FormularioDeVenda } from "./FormularioDeVenda";
import "./Vendas.css";

const CANAIS = [["", "Todos"], ...Object.entries(NOME_DO_CANAL)] as [Canal | "", string][];

export function Vendas() {
  const { canal, periodo, mudarPeriodo, lista, editar, excluir, ...resto } = useTelaDeVendas();
  const { comFormulario, aberta, desistir, terminar, feito, desfazer } = resto;
  return (
    <div className="vendas">
      <Topo titulo="Vendas">
        <NovaVenda />
      </Topo>
      <div className="vendas-filtros">
        <Periodo valor={periodo} aoMudar={mudarPeriodo} />
        <Opcoes rotulo="Canal" opcoes={CANAIS} valor={canal ?? ""} aoMudar={filtrarPorCanal} />
      </div>
      <p className="vendas-periodo">{porExtenso(periodo)}</p>
      <Espera busca={lista} />
      {lista.itens?.length === 0 && (
        <p className="vendas-vazio">
          {`Nenhuma venda${canal ? ` pelo canal ${NOME_DO_CANAL[canal]}` : ""} neste período.`}
        </p>
      )}
      <ul aria-label="Vendas" aria-busy={lista.trocando}>
        {lista.itens?.map((venda) => (
          <LinhaDeVenda key={venda.id} venda={venda} aoEditar={editar} aoExcluir={excluir} />
        ))}
      </ul>
      {lista.temMais && <MostrarMais buscar={lista.buscarMais} />}
      {comFormulario && (
        <FormularioDeVenda
          key={aberta?.id ?? "nova"}
          venda={aberta}
          aoFechar={desistir}
          aoSalvar={terminar}
        />
      )}
      {feito && <Desfazer key={feito.vez} texto={feito.texto} acao={() => desfazer(feito)} />}
    </div>
  );
}
