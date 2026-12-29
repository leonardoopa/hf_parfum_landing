import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from "react";
import "./Botao.css";

type Variante = "principal" | "contorno";

type DeBotao = ButtonHTMLAttributes<HTMLButtonElement> & { href?: never };
// `href` presente, mesmo indefinido, faz um link; indefinido, um link desabilitado.
type DeLink = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string | undefined };

type Props = { variante?: Variante } & (DeBotao | DeLink);

// Sem href o <a> não é link nem recebe foco: o papel e o foco são postos à mão, sem a ação.
function desabilitado(link: DeLink) {
  return { ...link, onClick: undefined, role: "link", "aria-disabled": true, tabIndex: 0 };
}

export function Botao({ variante = "principal", className = "", children, ...resto }: Props) {
  const classe = `botao botao-${variante} ${className}`.trim();
  if ("href" in resto) {
    const link = resto as DeLink;
    return (
      <a {...(link.href === undefined ? desabilitado(link) : link)} className={classe}>
        {children}
      </a>
    );
  }
  return (
    <button type="button" {...(resto as DeBotao)} className={classe}>
      {children}
    </button>
  );
}
