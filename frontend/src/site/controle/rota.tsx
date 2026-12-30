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

function irAoTopo() {
  window.scrollTo({ top: 0, behavior: "instant" });
  document.querySelector("main")?.focus({ preventScroll: true });
}

// Âncoras também disparam popstate: só a troca de página leva ao topo.
function trocar(): boolean {
  if (rotaAtual() === exibida) return false;
  exibida = rotaAtual();
  ouvintes.forEach((ouvir) => ouvir());
  irAoTopo();
  return true;
}

window.addEventListener("popstate", () => {
  if (!trocar()) return;
  // o navegador pode restaurar a rolagem depois do popstate; o quadro seguinte vence
  window.requestAnimationFrame(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    window.history.scrollRestoration = "auto";
  });
});

/** A entrada que se deixa não restaura a rolagem; a nova volta a restaurar, por causa das âncoras. */
function empilhar(caminho: Caminho) {
  window.history.scrollRestoration = "manual";
  window.history.pushState(null, "", caminho);
  window.history.scrollRestoration = "auto";
  trocar();
}

function assinar(ouvir: () => void) {
  exibida = rotaAtual();
  ouvintes.add(ouvir);
  return () => void ouvintes.delete(ouvir);
}

export function useRota(): Rota {
  return useSyncExternalStore(assinar, rotaAtual);
}

/** Clique que abre em outra aba ou janela: não é a página que responde. */
export const doNavegador = (evento: MouseEvent) =>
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
    if (atual) irAoTopo();
    else empilhar(para);
  };
  return (
    <a {...resto} href={para} aria-current={atual ? "page" : undefined} onClick={irPara}>
      {children}
    </a>
  );
}
