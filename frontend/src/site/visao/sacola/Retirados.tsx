import { plural } from "../../../modelo/texto";
import type { Item } from "../../../modelo/tipos";
import "./Retirados.css";

const emLista = new Intl.ListFormat("pt-BR");

function aviso(itens: Item[]): string {
  const nomes = emLista.format(itens.map(({ codigo, ml }) => `${codigo} de ${ml} mL`));
  const [saiu, esta] = [
    plural(itens.length, "Saiu", "Saíram"),
    plural(itens.length, "está", "estão"),
  ];
  return `${saiu} da sacola, porque não ${esta} mais à venda: ${nomes}.`;
}

/** O que esgotou ou saiu do catálogo depois de entrar na sacola. */
export function Retirados({ itens }: { itens: Item[] }) {
  return <div role="status">{itens.length > 0 && <p className="retirados">{aviso(itens)}</p>}</div>;
}
