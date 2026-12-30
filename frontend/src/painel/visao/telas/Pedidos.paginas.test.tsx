import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "vitest";
import { voltarParaAba } from "../../../testes/aba";
import { novoPedido } from "../../../testes/exemplos";
import { abrirPainel, fecharPainel } from "../../../testes/painel";
import { SENHA } from "../../../testes/rotasFalsas";
import {
  botao,
  campo,
  conferir,
  digitar,
  folha,
  noPedido,
  pedido,
  tocar,
} from "../../../testes/telaDePedidos";

afterEach(fecharPainel);

/** AB10 é o mais antigo. Cada página tem 30. */
const pedidosAte = (ultimo: number) =>
  Array.from({ length: ultimo - 9 }, (_, i) => novoPedido({ id: i + 1, codigo: `AB${i + 10}` }));
const codigos = () => screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
const quantos = () => screen.queryAllByRole("heading", { level: 2 }).length;

async function abrirDuasPaginas(ultimo = 74) {
  const api = abrirPainel("/painel/pedidos?estado=aguardando", { pedidos: pedidosAte(ultimo) });
  await pedido(`AB${ultimo}`);
  await tocar("Mostrar mais");
  await waitFor(() => expect(quantos()).toBe(60));
  return api;
}

test("quem entra de novo com um pedido da segunda página aberto acha o pedido vendido", async () => {
  const api = await abrirDuasPaginas();
  await conferir("AB20");
  api.banco.dentro = false;
  await tocar("Confirmar venda");
  await userEvent.type(await screen.findByLabelText("Senha"), SENHA);
  await tocar("Entrar");

  await folha();
  await tocar("Tentar de novo");

  expect(await screen.findByText("Pedido AB20 vendido por R$ 240.")).toBeTruthy();
  expect(await noPedido("AB20", "Desfazer venda")).toBeTruthy();
  expect(quantos()).toBe(60);
});

test("voltar para a aba atualiza todas as páginas, sem fechar o formulário", async () => {
  const api = await abrirDuasPaginas();
  await conferir("AB20");
  await digitar("Valor da venda", "215");
  api.banco.pedidos.push(novoPedido({ id: 66, codigo: "AB75" }));
  api.banco.pedidos[11]!.estado = "nao_fechou";

  await voltarParaAba();

  await waitFor(() => expect(codigos()).toContain("AB75"));
  expect(codigos()).not.toContain("AB21");
  expect(codigos().filter((codigo) => codigo?.startsWith("AB"))).toHaveLength(60);
  expect(await folha()).toBeTruthy();
  expect(campo("Valor da venda").value).toBe("215");
});

test("um pedido que saiu do filtro volta para a lista quando a marca é desfeita", async () => {
  abrirPainel("/painel/pedidos?estado=aguardando", { pedidos: pedidosAte(11) });
  await userEvent.click(await noPedido("AB10", "Não fechou"));
  await screen.findByText("Pedido AB10 marcado como não fechou.");
  await voltarParaAba();
  await waitFor(() => expect(codigos()).toEqual(["AB11"]));

  await tocar("Desfazer");

  expect(await noPedido("AB10", "Vendido")).toBeTruthy();
  expect(codigos()).toEqual(["AB11", "AB10"]);
  expect(document.activeElement).toBe(await pedido("AB10"));
});

test("desfazer um pedido que não é do filtro atual não o põe na lista errada", async () => {
  const api = abrirPainel("/painel/pedidos", { pedidos: pedidosAte(11) });
  await userEvent.click(await noPedido("AB10", "Não fechou"));
  await screen.findByText("Pedido AB10 marcado como não fechou.");
  await tocar("Vendidos");
  await screen.findByText("Nenhum pedido vendido.");

  await tocar("Desfazer");

  await waitFor(() => expect(screen.queryByRole("status")).toBeNull());
  expect(api.banco.pedidos[0]!.estado).toBe("aguardando");
  expect(screen.getByText("Nenhum pedido vendido.")).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByRole("main"));
});

test("uma lista pedida antes da marca não devolve o estado antigo", async () => {
  let entrega = Promise.resolve();
  const api = abrirPainel("/painel/pedidos", { pedidos: pedidosAte(10) }, (falsa) => {
    const responder = falsa.fetch;
    falsa.fetch = async (rota, opcoes) => {
      const pronta = await responder(rota, opcoes);
      if (opcoes?.method === "GET") await entrega;
      return pronta;
    };
  });
  await pedido("AB10");
  let entregar = () => {};
  entrega = new Promise((pronto) => (entregar = pronto));
  await voltarParaAba();

  await userEvent.click(await noPedido("AB10", "Não fechou"));
  await noPedido("AB10", "Reabrir pedido");
  await act(async () => entregar());

  await waitFor(() => expect(api.enviados("GET /pedidos")).toHaveLength(3));
  expect(await noPedido("AB10", "Reabrir pedido")).toBeTruthy();
});

test("'Mostrar mais' e a falha dele não passam para o filtro seguinte", async () => {
  const api = abrirPainel("/painel/pedidos?estado=aguardando", { pedidos: pedidosAte(74) });
  await pedido("AB74");
  api.falhar("GET /pedidos");
  await tocar("Mostrar mais");
  await screen.findByRole("alert");
  const soltar = api.segurar("GET /pedidos");

  await tocar("Todos");

  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.queryByRole("button", { name: "Tentar de novo" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Mostrar mais" })).toBeNull();
  await act(async () => soltar());
  await waitFor(() => expect(botao("Mostrar mais").disabled).toBe(false));
  expect(screen.queryByRole("alert")).toBeNull();
});
