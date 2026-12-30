import type { Tela } from "../../controle/rotas";

const TRACOS: Record<Tela, string> = {
  resumo: "M4 20V11M10 20V4M16 20V14M22 20H2",
  pedidos: "M5 3H19V21L15.5 18.5L12 21L8.5 18.5L5 21ZM9 8H15M9 12.5H15",
  vendas: "M3 6H21V18H3ZM12 9.25A2.75 2.75 0 1 1 12 14.75A2.75 2.75 0 1 1 12 9.25M6 9V15M18 9V15",
  perfumes: "M6 9H18V21H6ZM9.5 9V4H14.5V9M9 13H15V17.5H9Z",
  ajustes: "M3 7H13M18 7H21M15.5 4.5V9.5M3 17H6M11 17H21M8.5 14.5V19.5",
};

export function Icone({ tela }: { tela: Tela }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <path d={TRACOS[tela]} fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}
