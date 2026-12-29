import { useEffect, useRef, useState } from "react";
import { Botao } from "../../ui/Botao";
import { api, type EstadoDoPedido, type Pedido, type Venda } from "../api";
import { Desfazer } from "../pecas/Desfazer";
import { Falha } from "../pecas/Falha";
import { idDoPedido, LinhaDePedido } from "../pecas/LinhaDePedido";
import { Opcoes } from "../pecas/Opcoes";
import { usePedidos } from "../pedidos";
import { seConflito, useAtrasado } from "../requisicoes";
import { mudarParametro, useRota } from "../rotas";
import { reaisNaFrase } from "../texto";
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

const JA_VENDIDO = "Este pedido já foi marcado como vendido.";

const lerEstado = (texto: string | null) =>
  FILTROS.map(([valor]) => valor).find((valor) => valor && valor === texto) || null;

const filtrarPor = (estado: string) => mudarParametro("estado", estado || null);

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
        <Botao variante="contorno" onClick={() => filtrarPor("")}>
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

export function Pedidos() {
  const estado = lerEstado(useRota().parametros.get("estado"));
  const [texto, setTexto] = useState("");
  const busca = useAtrasado(texto.trim().toUpperCase());
  const lista = usePedidos(estado, busca);
  const { itens, trocar, recarregar, mais } = lista;
  const [conferindo, setConferindo] = useState<Pedido | null>(null);
  const [marcado, setMarcado] = useState<{ pedido: Pedido; texto: string } | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const marcar = (pedido: Pedido, frase: string) => {
    trocar(pedido);
    setAviso(null);
    setMarcado({ pedido, texto: `Pedido ${pedido.codigo} ${frase}` });
  };
  const avisarConflito = () => {
    setConferindo(null);
    setAviso(JA_VENDIDO);
    recarregar();
  };
  const vender = (pedido: Pedido, venda: Venda) => {
    setConferindo(null);
    marcar(
      { ...pedido, estado: "vendido", venda_id: venda.id },
      `vendido por ${reaisNaFrase(venda.valor)}.`,
    );
  };
  const naoFechar = (pedido: Pedido) =>
    api
      .marcarNaoFechou(pedido.id)
      .then((novo) => marcar(novo, "marcado como não fechou."))
      .catch(seConflito(avisarConflito));
  const reabrir = async (pedido: Pedido) => {
    trocar(await api.reabrir(pedido.id));
    setAviso(null);
    setMarcado((atual) => (atual?.pedido.id === pedido.id ? null : atual));
    document.getElementById(idDoPedido(pedido.id))?.focus();
  };

  return (
    <div className="pedidos">
      <h1>Pedidos</h1>
      <div className="pedidos-filtros">
        <Opcoes rotulo="Mostrar" opcoes={FILTROS} valor={estado ?? ""} aoMudar={filtrarPor} />
        <label className="campo">
          Procurar pelo código
          <input
            type="search"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            value={texto}
            onChange={(evento) => setTexto(evento.target.value)}
          />
        </label>
      </div>
      {aviso && <Aviso frase={aviso} />}
      {lista.erro && <Falha texto={lista.erro.mensagem} aoTentar={recarregar} />}
      {!itens && lista.carregando && <p className="carregando">Carregando…</p>}
      {itens && !itens.length && <Vazio estado={estado} busca={busca} />}
      <ul aria-label="Pedidos" aria-busy={lista.carregando}>
        {itens?.map((pedido) => (
          <LinhaDePedido
            key={pedido.id}
            pedido={pedido}
            aoVender={setConferindo}
            aoNaoFechar={naoFechar}
            aoReabrir={reabrir}
          />
        ))}
      </ul>
      {mais.erro && <Falha texto={mais.erro.mensagem} />}
      {lista.temMais && (
        <Botao variante="contorno" disabled={mais.rodando} onClick={mais.rodar}>
          {mais.erro ? "Tentar de novo" : "Mostrar mais"}
        </Botao>
      )}
      {conferindo && (
        <Conferencia
          pedido={conferindo}
          aoFechar={() => setConferindo(null)}
          aoVender={(venda) => vender(conferindo, venda)}
          aoConflito={avisarConflito}
        />
      )}
      {marcado && (
        <Desfazer
          key={`${marcado.pedido.id} ${marcado.texto}`}
          texto={marcado.texto}
          acao={() => reabrir(marcado.pedido)}
        />
      )}
    </div>
  );
}
