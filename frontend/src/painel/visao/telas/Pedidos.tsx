import { useEffect, useRef } from "react";
import { Botao } from "../../../visao/Botao";
import { filtrarPorEstado, useTelaDePedidos } from "../../controle/telas/pedidos";
import type { EstadoDoPedido } from "../../modelo/tipos";
import { Desfazer } from "../pecas/Desfazer";
import { Espera } from "../pecas/Espera";
import { LinhaDePedido } from "../pecas/LinhaDePedido";
import { MostrarMais } from "../pecas/MostrarMais";
import { Opcoes } from "../pecas/Opcoes";
import { Conferencia } from "./Conferencia";
import "./Pedidos.css";

const FILTROS = [
  ["", "Todos"],
  ["aguardando", "Aguardando"],
  ["vendido", "Vendidos"],
  ["nao_fechou", "Não fechou"],
] as const;

const NO_VAZIO: Record<EstadoDoPedido, string> = {
  aguardando: " aguardando",
  vendido: " vendido",
  nao_fechou: " marcado como não fechou",
};

function Vazio({ estado, busca }: { estado: EstadoDoPedido | null; busca: string }) {
  if (!estado && !busca) {
    return (
      <div className="pedidos-vazio">
        <p>Nenhum pedido ainda.</p>
        <p>Quando um cliente envia o pedido pelo site, ele aparece aqui.</p>
      </div>
    );
  }
  return (
    <div className="pedidos-vazio">
      <p>{`Nenhum pedido${estado ? NO_VAZIO[estado] : ""}${busca && ` com o código ${busca}`}.`}</p>
      {estado && busca && (
        <Botao variante="contorno" onClick={() => filtrarPorEstado("")}>
          Procurar em todos
        </Botao>
      )}
    </div>
  );
}

function Aviso({ frase }: { frase: string }) {
  const aviso = useRef<HTMLParagraphElement>(null);
  useEffect(() => aviso.current?.focus(), []);
  return (
    <p ref={aviso} className="pedidos-aviso" role="alert" tabIndex={-1}>
      {frase}
    </p>
  );
}

type PropsDosFiltros = {
  estado: EstadoDoPedido | null;
  texto: string;
  aoDigitar: (texto: string) => void;
};

function Filtros({ estado, texto, aoDigitar }: PropsDosFiltros) {
  return (
    <div className="pedidos-filtros">
      <Opcoes rotulo="Mostrar" opcoes={FILTROS} valor={estado ?? ""} aoMudar={filtrarPorEstado} />
      <label className="campo">
        Procurar pelo código
        <input
          type="search"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          value={texto}
          onChange={(evento) => aoDigitar(evento.target.value)}
        />
      </label>
    </div>
  );
}

export function Pedidos() {
  const { estado, texto, digitar, busca, lista, marcacao } = useTelaDePedidos();
  const { conferindo, marcado, aviso } = marcacao;
  return (
    <div className="pedidos">
      <h1>Pedidos</h1>
      <Filtros estado={estado} texto={texto} aoDigitar={digitar} />
      {aviso && <Aviso frase={aviso} />}
      <Espera busca={lista} />
      {lista.itens?.length === 0 && <Vazio estado={estado} busca={busca} />}
      <ul aria-label="Pedidos" aria-busy={lista.trocando}>
        {lista.itens?.map((pedido) => (
          <LinhaDePedido
            key={pedido.id}
            pedido={pedido}
            aoVender={marcacao.conferir}
            aoNaoFechar={marcacao.naoFechar}
            aoReabrir={marcacao.reabrir}
          />
        ))}
      </ul>
      {lista.temMais && <MostrarMais buscar={lista.buscarMais} />}
      {conferindo && (
        <Conferencia
          pedido={conferindo}
          aoFechar={() => marcacao.conferir(null)}
          aoVender={(venda) => marcacao.vender(conferindo, venda)}
          aoConflito={marcacao.avisarConflito}
        />
      )}
      {marcado && (
        <Desfazer
          key={`${marcado.pedido.id} ${marcado.texto}`}
          texto={marcado.texto}
          acao={() => marcacao.reabrir(marcado.pedido)}
        />
      )}
    </div>
  );
}
