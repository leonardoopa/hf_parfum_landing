import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../estilo/base.css";
import { Logo } from "../ui/Logo";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <main>
      <Logo variante="completa" />
    </main>
  </StrictMode>,
);
