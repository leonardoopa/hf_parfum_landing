import { afterEach, expect, test, vi } from "vitest";
import { catalogo } from "../testes/catalogo";
import { lerCatalogo } from "./catalogo";

afterEach(() => {
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

test("lê o catálogo embutido na página, sem chamar o servidor", async () => {
  const rede = vi.fn();
  vi.stubGlobal("fetch", rede);
  document.body.innerHTML = `<script id="dados" type="application/json">${JSON.stringify(catalogo)}</script>`;

  await expect(lerCatalogo()).resolves.toEqual(catalogo);
  expect(rede).not.toHaveBeenCalled();
});

test("sem o elemento, busca a API", async () => {
  const rede = vi.fn().mockResolvedValue(new Response(JSON.stringify(catalogo)));
  vi.stubGlobal("fetch", rede);

  await expect(lerCatalogo()).resolves.toEqual(catalogo);
  expect(rede).toHaveBeenCalledWith("/api/catalogo");
});

test("erro do servidor é rejeitado", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", { status: 503 })));

  await expect(lerCatalogo()).rejects.toThrow("503");
});
