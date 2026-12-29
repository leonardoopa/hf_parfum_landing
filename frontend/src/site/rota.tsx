import {
  useSyncExternalStore,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from "react";

export type Rota = "cliente" | "atacado";
export type Caminho = "/" | "/atacado";

const rotaDoCaminho = (caminho: string): Rota =>
  caminho.replace(/\/+$/, "") === "/atacado" ? "atacado" : "cliente";
const rotaAtual = () => rotaDoCaminho(window.location.pathname);

const ouvintes = new Set<() => void>();
let exibida = rotaAtual();

// Âncoras também disparam popstate: só a troca de página leva ao topo.
function trocar() {
  if (rotaAtual() === exibida) return;
  exibida = rotaAtual();
  ouvintes.forEach((ouvir) => ouvir());
  window.scrollTo({ top: 0, behavior: "instant" });
  document.querySelector("main")?.focus({ preventScroll: true });
}

window.history.scrollRestoration = "manual";
window.addEventListener("popstate", trocar);

function assinar(ouvir: () => void) {
  exibida = rotaAtual();
  ouvintes.add(ouvir);
  return () => void ouvintes.delete(ouvir);
}

export function useRota(): Rota {
  return useSyncExternalStore(assinar, rotaAtual);
}

const doNavegador = (evento: MouseEvent) =>
  evento.defaultPrevented ||
  evento.button !== 0 ||
  evento.metaKey ||
  evento.ctrlKey ||
  evento.shiftKey ||
  evento.altKey;

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "onClick"> & {
  para: Caminho;
  children: ReactNode;
};

export function Ligacao({ para, children, ...resto }: Props) {
  const atual = useRota() === rotaDoCaminho(para);
  const irPara = (evento: MouseEvent) => {
    if (doNavegador(evento)) return;
    evento.preventDefault();
    window.history.pushState(null, "", para);
    trocar();
  };
  return (
    <a {...resto} href={para} aria-current={atual ? "page" : undefined} onClick={irPara}>
      {children}
    </a>
  );
}
