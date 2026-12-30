import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { lerCatalogo } from "../modelo/catalogo";
import "../estilo/base.css";
import { App } from "./visao/App";
import { ProvedorDoCatalogo } from "./controle/contexto";

const raiz = createRoot(document.getElementById("root")!);

lerCatalogo().then(
  (catalogo) =>
    raiz.render(
      <StrictMode>
        <ProvedorDoCatalogo catalogo={catalogo}>
          <App />
        </ProvedorDoCatalogo>
      </StrictMode>,
    ),
  () => raiz.render(<p role="alert">Não foi possível carregar o catálogo. Atualize a página.</p>),
);
