import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const api = "http://localhost:8000";

export default defineConfig({
  plugins: [react()],
  server: { proxy: { "/api": api, "/fotos": api } },
  build: {
    // a política de segurança de conteúdo não aceita recurso embutido como data:
    assetsInlineLimit: 0,
    rolldownOptions: { input: ["index.html", "painel.html"] },
  },
  test: {
    environment: "jsdom",
    setupFiles: "./src/testes/preparacao.ts",
  },
});
