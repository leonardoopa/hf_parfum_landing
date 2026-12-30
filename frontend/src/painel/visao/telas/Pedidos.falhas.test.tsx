import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "vitest";
import { voltarParaAba } from "../../../testes/aba";
import { abrirPainel, fecharPainel } from "../../../testes/painel";
import { conferir, noPedido, pedido, tocar, varejo } from "../../../testes/telaDePedidos";

afterEach(fecharPainel);

const NAO_FECHOU = "POST /pedidos/1/nao-fechou";
const REABRIR = "POST /pedidos/1/reabrir";
const falhaNoPedido = async () => within(await pedido("K7P2")).queryByRole("alert");

test("repetir uma ação que falhou repete a mesma ação", async () => {
  const api = abrirPainel("/painel/pedidos", { pedidos: [varejo] });
  api.falhar(NAO_FECHOU);
  await userEvent.click(await noPedido("K7P2", "Não fechou"));

  await userEvent.click(await noPedido("K7P2", "Tentar de novo"));

  expect(await noPedido("K7P2", "Reabrir pedido")).toBeTruthy();
  expect(api.enviados(NAO_FECHOU)).toHaveLength(2);
  expect(await falhaNoPedido()).toBeNull();
});

test("depois da venda, a falha de 'Não fechou' não fica na linha", async () => {
  const api = abrirPainel("/painel/pedidos", { pedidos: [varejo] });
  api.falhar(NAO_FECHOU);
  await userEvent.click(await noPedido("K7P2", "Não fechou"));
  await noPedido("K7P2", "Tentar de novo");

  await conferir("K7P2");
  await tocar("Confirmar venda");

  expect(await noPedido("K7P2", "Desfazer venda")).toBeTruthy();
  expect(await falhaNoPedido()).toBeNull();
});

test("a falha some quando a lista mostra que o pedido mudou", async () => {
  const api = abrirPainel("/painel/pedidos", { pedidos: [varejo] });
  api.falhar(NAO_FECHOU, "sem rede");
  await userEvent.click(await noPedido("K7P2", "Não fechou"));
  await noPedido("K7P2", "Tentar de novo");

  api.banco.pedidos = [{ ...varejo, estado: "nao_fechou" }];
  await voltarParaAba();

  await waitFor(async () => expect(await noPedido("K7P2", "Reabrir pedido")).toBeTruthy());
  expect(await falhaNoPedido()).toBeNull();
  expect(api.enviados(REABRIR)).toEqual([]);
});

test("a falha de 'Desfazer venda' some quando o aviso desfaz a venda", async () => {
  const api = abrirPainel("/painel/pedidos", { pedidos: [varejo] });
  await conferir("K7P2");
  await tocar("Confirmar venda");
  api.falhar(REABRIR);
  await userEvent.click(await noPedido("K7P2", "Desfazer venda"));
  await noPedido("K7P2", "Tentar de novo");

  await tocar("Desfazer");

  expect(await noPedido("K7P2", "Vendido")).toBeTruthy();
  expect(await falhaNoPedido()).toBeNull();
  expect(screen.queryByRole("status")).toBeNull();
});

test("a falha de desfazer uma venda não vale para outra venda do mesmo pedido", async () => {
  const vendido = { ...varejo, estado: "vendido" as const, venda_id: 1 };
  const api = abrirPainel("/painel/pedidos", { pedidos: [vendido] });
  api.falhar(REABRIR);
  await userEvent.click(await noPedido("K7P2", "Desfazer venda"));
  await noPedido("K7P2", "Tentar de novo");

  api.banco.pedidos = [{ ...vendido, venda_id: 2 }];
  await voltarParaAba();

  await waitFor(async () => expect(await falhaNoPedido()).toBeNull());
});
