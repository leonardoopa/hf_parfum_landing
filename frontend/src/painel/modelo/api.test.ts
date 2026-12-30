import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api } from "./api";
import { ErroDaApi, quandoSessaoVencer } from "./cliente";

const rede = vi.fn<typeof fetch>();
const responder = (status: number, corpo?: string) =>
  rede.mockResolvedValueOnce(new Response(corpo ?? null, { status }));

beforeEach(() => vi.stubGlobal("fetch", rede.mockReset()));
afterEach(() => vi.unstubAllGlobals());

test("envia JSON e deixa os filtros vazios fora do endereço", async () => {
  responder(200, '{"itens":[],"proximo":null}');
  responder(204);

  await api.pedidos({ estado: "aguardando", busca: "", antes: null });
  await api.entrar("abc");

  expect(rede.mock.calls[0]![0]).toBe("/api/painel/pedidos?estado=aguardando");
  expect(rede.mock.calls[1]).toMatchObject([
    "/api/painel/entrar",
    { method: "POST", body: '{"senha":"abc"}' },
  ]);
});

test("o erro traz status, frase e campo do contrato", async () => {
  responder(422, '{"erro":"A data não pode ser futura.","campo":"data"}');

  const erro = await api.reabrir(1).catch((e: unknown) => e);

  expect(erro).toBeInstanceOf(ErroDaApi);
  expect(erro).toMatchObject({
    status: 422,
    mensagem: "A data não pode ser futura.",
    campo: "data",
  });
});

test("rede fora e resposta que não é do contrato viram frases que ajudam", async () => {
  rede.mockRejectedValueOnce(new TypeError("Failed to fetch"));
  responder(502, "<html>Bad gateway</html>");
  responder(200, "<html>Entre no Wi-Fi</html>");

  await expect(api.eu()).rejects.toMatchObject({ status: 0, mensagem: /Confira a internet/ });
  await expect(api.eu()).rejects.toMatchObject({ status: 502, mensagem: /falhou no servidor/ });
  await expect(api.eu()).rejects.toMatchObject({ status: 0, mensagem: /Confira a internet/ });
});

test("401 avisa que a sessão venceu, menos na própria entrada", async () => {
  const aoVencer = vi.fn();
  const parar = quandoSessaoVencer(aoVencer);
  responder(401, "{}");
  responder(401, "{}");
  responder(401, "{}");

  await api.entrar("errada").catch(() => {});
  expect(aoVencer).not.toHaveBeenCalled();
  await api.perfumes().catch(() => {});
  expect(aoVencer).toHaveBeenCalledOnce();
  parar();
  await api.perfumes().catch(() => {});
  expect(aoVencer).toHaveBeenCalledOnce();
});
