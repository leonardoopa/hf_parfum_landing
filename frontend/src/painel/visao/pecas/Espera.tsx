import type { ErroDaApi } from "../../modelo/cliente";
import { Falha } from "./Falha";

type Busca = { erro?: ErroDaApi; esperando: boolean; recarregar: () => void };

/** Enquanto a primeira resposta não chega, e quando a busca falha. */
export function Espera({ busca: { erro, esperando, recarregar } }: { busca: Busca }) {
  return (
    <>
      {erro && <Falha texto={erro.mensagem} aoTentar={recarregar} />}
      {esperando && <p className="carregando">Carregando…</p>}
    </>
  );
}
