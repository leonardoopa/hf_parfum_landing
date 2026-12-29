import { Logo } from "../ui/Logo";
import "./Cabecalho.css";
import { Ligacao } from "./rota";
import { Sacola } from "./sacola/Sacola";
import "./segmentos.css";

export function Cabecalho() {
  return (
    <header className="cabecalho">
      <Ligacao para="/" className="cabecalho-logo">
        <Logo variante="cabecalho" />
      </Ligacao>
      <nav className="segmentos" aria-label="Tipo de compra">
        <Ligacao para="/" className="segmento">
          Cliente
        </Ligacao>
        <Ligacao para="/atacado" className="segmento">
          Atacado
        </Ligacao>
      </nav>
      <Sacola />
    </header>
  );
}
