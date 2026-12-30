import type { AnchorHTMLAttributes, ReactNode } from "react";
import { useLigacao, type Caminho } from "../controle/rota";

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "onClick"> & {
  para: Caminho;
  children: ReactNode;
};

export function Ligacao({ para, children, ...resto }: Props) {
  const { atual, irPara } = useLigacao(para);
  return (
    <a {...resto} href={para} aria-current={atual ? "page" : undefined} onClick={irPara}>
      {children}
    </a>
  );
}
