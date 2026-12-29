import { useState } from "react";
import { flushSync } from "react-dom";
import { api, type Pedido, type Venda } from "./api";
import { idDoPedido } from "./pecas/LinhaDePedido";
import type { usePedidos } from "./pedidos";
import { seConflito } from "./requisicoes";
import { reaisNaFrase } from "./texto";

const JA_VENDIDO = "Este pedido já foi marcado como vendido.";

/** O botão que desfez sai da tela. Se o foco já foi para outro lugar, fica onde está. */
function focarSeSolto(id: string) {
  if (document.activeElement === document.body) document.getElementById(id)?.focus();
}

/** Marca pedidos, desfaz a marca e avisa quando o pedido já tinha mudado em outra aba. */
export function useMarcacao({
  trocar,
  recarregar,
}: Pick<ReturnType<typeof usePedidos>, "trocar" | "recarregar">) {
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
    setAviso(null);
    const novo = await api.reabrir(pedido.id);
    flushSync(() => {
      trocar(novo);
      setMarcado((atual) => (atual?.pedido.id === novo.id ? null : atual));
    });
    focarSeSolto(idDoPedido(novo.id));
  };

  return {
    conferindo,
    conferir: setConferindo,
    marcado,
    aviso,
    vender,
    naoFechar,
    reabrir,
    avisarConflito,
  };
}
