import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../estilo/base.css";
import { App } from "./visao/App";
import { ProvedorDaSessao } from "./controle/sessao";

if (import.meta.env.DEV && import.meta.env.VITE_API_FALSA) {
  const { ligarDemonstracao } = await import("../testes/demonstracao");
  ligarDemonstracao();
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ProvedorDaSessao>
      <App />
    </ProvedorDaSessao>
  </StrictMode>,
);
