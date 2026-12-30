import type { ReactNode } from "react";
import "./Topo.css";

/** O nome da tela e o que mais se faz nela. */
export function Topo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="topo">
      <h1>{titulo}</h1>
      {children}
    </div>
  );
}
