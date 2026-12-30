import { useState } from "react";
import { NOME_DO_ESTADO, umDe } from "../../modelo/texto";
import type { EstadoDoPedido } from "../../modelo/tipos";
import { useAoVoltar } from "../aba";
import { useAtrasado } from "../atraso";
import { useMarcacao } from "../marcacao";
import { usePedidos } from "../pedidos";
import { mudarParametro, useRota } from "../rotas";

export const filtrarPorEstado = (estado: EstadoDoPedido | "") =>
  mudarParametro("estado", estado || null);

export function useTelaDePedidos() {
  const estado = umDe(NOME_DO_ESTADO, useRota().parametros.get("estado"));
  const [texto, digitar] = useState("");
  const busca = useAtrasado(texto.trim().toUpperCase());
  const lista = usePedidos(estado, busca);
  const marcacao = useMarcacao(lista);
  useAoVoltar(lista.recarregar);
  return { estado, texto, digitar, busca, lista, marcacao };
}
