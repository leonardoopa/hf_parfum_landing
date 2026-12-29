import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from "react";
import "./Botao.css";

type Variante = "principal" | "contorno";

type DeBotao = ButtonHTMLAttributes<HTMLButtonElement> & { href?: never };
// `href` presente, mesmo indefinido, faz um link: é como se desabilita um link.
type DeLink = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string | undefined };

type Props = { variante?: Variante } & (DeBotao | DeLink);

export function Botao({ variante = "principal", className = "", children, ...resto }: Props) {
  const classe = `botao botao-${variante} ${className}`.trim();
  if ("href" in resto) {
    return (
      <a {...(resto as DeLink)} className={classe}>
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
