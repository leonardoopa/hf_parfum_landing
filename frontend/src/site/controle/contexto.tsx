import { createContext, useContext, type ReactNode } from "react";
import type { Catalogo } from "../../modelo/tipos";

const ContextoDoCatalogo = createContext<Catalogo | null>(null);

export function ProvedorDoCatalogo(props: { catalogo: Catalogo; children: ReactNode }) {
  return <ContextoDoCatalogo value={props.catalogo}>{props.children}</ContextoDoCatalogo>;
}

export function useCatalogo(): Catalogo {
  const catalogo = useContext(ContextoDoCatalogo);
  if (!catalogo) throw new Error("useCatalogo só funciona dentro de ProvedorDoCatalogo");
  return catalogo;
}
