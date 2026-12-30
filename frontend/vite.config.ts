import react from "@vitejs/plugin-react";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

const { HF_API: api = "http://localhost:8000" } = loadEnv("", ".", "HF_");
/** Como em produção: recarregar /painel/pedidos abre o painel, e não o site. */
const telasDoPainel = { target: api, bypass: () => "/painel.html" };

export default defineConfig({
  plugins: [react()],
  server: { proxy: { "/api": api, "/fotos": api, "^/painel/": telasDoPainel } },
  build: {
    // a política de segurança de conteúdo não aceita recurso embutido como data:
    assetsInlineLimit: 0,
    rolldownOptions: { input: ["index.html", "painel.html", "nao-encontrada.html"] },
  },
  test: {
    environment: "jsdom",
    setupFiles: "./src/testes/preparacao.ts",
  },
});
