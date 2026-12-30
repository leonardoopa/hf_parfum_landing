import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "vitest";
import { itensDePedido, novoPedido } from "../../../testes/exemplos";
import { abrirPainel, fecharPainel } from "../../../testes/painel";
import {
  atacado,
  botao,
  conferir,
  folha,
  noPedido,
  pedido,
  tocar,
  varejo,
} from "../../../testes/telaDePedidos";

afterEach(fecharPainel);

test("pedido de atacado de antes do preço no site mostra as unidades", async () => {
  abrirPainel("/painel/pedidos", { pedidos: [{ ...atacado, total: null, total_visto: null }] });

  const antigo = await pedido("M3XQ");

  expect(antigo.textContent).toContain("12 unidades");
  expect(antigo.textContent).not.toContain("R$");
});

test("lista do mais novo para o mais antigo, com hora de São Paulo e tipo escrito", async () => {
  abrirPainel("/painel/pedidos", { pedidos: [varejo, atacado] });

  const primeiro = await pedido("M3XQ");
  expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
    "M3XQ",
    "K7P2",
  ]);
  expect(primeiro.textContent).toContain("Atacado");
  expect(primeiro.textContent).toContain("R$ 518,80");
  expect(primeiro.textContent).toContain("Ontem, 23:05");
  const segundo = await pedido("K7P2");
  expect(segundo.textContent).toContain("Varejo");
  expect(segundo.textContent).toContain("R$ 240");
  expect(segundo.textContent).toContain("Hoje, 14:32");
  expect(segundo.textContent).toContain("Aguardando");
});

test("vendido e não fechou podem ser desfeitos", async () => {
  const api = abrirPainel("/painel/pedidos", { pedidos: [varejo, atacado] });

  await userEvent.click(await noPedido("M3XQ", "Não fechou"));
  expect(await screen.findByText("Pedido M3XQ marcado como não fechou.")).toBeTruthy();
  expect(document.activeElement).toBe(botao("Desfazer"));
  await tocar("Desfazer");
  await waitFor(() => expect(api.banco.pedidos[1]!.estado).toBe("aguardando"));
  expect(await noPedido("M3XQ", "Vendido")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Desfazer" })).toBeNull();
  expect(document.activeElement).toBe(await pedido("M3XQ"));

  await conferir("K7P2");
  await tocar("Confirmar venda");
  expect(await screen.findByText("Pedido K7P2 vendido por R$ 240.")).toBeTruthy();
  expect(api.banco.vendas.filter((v) => !v.excluida)).toHaveLength(1);
  await userEvent.click(await noPedido("K7P2", "Desfazer venda"));

  expect(await noPedido("K7P2", "Vendido")).toBeTruthy();
  expect(api.banco.vendas.filter((v) => !v.excluida)).toHaveLength(0);
  expect(screen.queryByText("Pedido K7P2 vendido por R$ 240.")).toBeNull();
});

test("total diferente mostra os dois valores", async () => {
  const diferente = novoPedido({ total_visto: 22000, divergente: true });
  abrirPainel("/painel/pedidos", { pedidos: [diferente] });
  const aviso = "O cliente viu R$ 220 no site. Pelos preços da loja, são R$ 240.";

  expect(within(await pedido("K7P2")).getByText(aviso)).toBeTruthy();
  await conferir("K7P2");
  expect(within(await folha()).getByText(aviso)).toBeTruthy();
});

test("os botões ficam desabilitados enquanto o pedido é gravado", async () => {
  const api = abrirPainel("/painel/pedidos", { pedidos: [varejo] });
  const soltar = api.segurar("POST /pedidos/1/nao-fechou");

  await userEvent.click(await noPedido("K7P2", "Não fechou"));

  expect((await noPedido("K7P2", "Não fechou")).disabled).toBe(true);
  expect((await noPedido("K7P2", "Vendido")).disabled).toBe(true);
  await act(async () => soltar());
  expect(await screen.findByText("Pedido K7P2 marcado como não fechou.")).toBeTruthy();
  expect(api.enviados("POST /pedidos/1/nao-fechou")).toHaveLength(1);
});

test("filtra por estado e procura pelo código", async () => {
  const fechado = novoPedido({ id: 3, codigo: "K7ZZ", estado: "nao_fechou" });
  const api = abrirPainel("/painel/pedidos?estado=aguardando", {
    pedidos: [varejo, atacado, fechado],
  });
  await pedido("K7P2");
  expect(botao("Aguardando").getAttribute("aria-pressed")).toBe("true");
  expect(screen.queryByRole("heading", { name: "K7ZZ" })).toBeNull();

  await userEvent.type(screen.getByLabelText("Procurar pelo código"), "k7z");
  expect(await screen.findByText("Nenhum pedido aguardando com o código K7Z.")).toBeTruthy();
  await tocar("Procurar em todos");

  expect(await pedido("K7ZZ")).toBeTruthy();
  expect(window.location.search).toBe("");
  expect(api.chamadas.at(-1)?.consulta).toBe("?busca=K7Z");
});

test("mostra mais pedidos, e a marca não tira o pedido do lugar", async () => {
  const pedidos = Array.from({ length: 31 }, (_, i) =>
    novoPedido({ id: i + 1, codigo: `AB${String(i + 10)}` }),
  );
  abrirPainel("/painel/pedidos?estado=aguardando", { pedidos });
  await pedido("AB40");
  expect(screen.queryByRole("heading", { name: "AB10" })).toBeNull();

  await userEvent.click(await noPedido("AB40", "Não fechou"));
  await tocar("Mostrar mais");

  expect(await pedido("AB10")).toBeTruthy();
  expect((await pedido("AB40")).textContent).toContain("Não fechou");
  expect(screen.queryByRole("button", { name: "Mostrar mais" })).toBeNull();
});

test("pedido grande mostra o começo e abre o resto", async () => {
  const itens = itensDePedido(
    ["HF01", "HF02", "HF03", "HF04", "HF05", "HF06", "HF07"].map((codigo) => ({
      codigo,
      ml: 100,
      qtd: 2,
    })),
  );
  abrirPainel("/painel/pedidos", { pedidos: [novoPedido({ itens })] });
  const linha = within(await pedido("K7P2"));
  expect(linha.queryByText("HF07")).toBeNull();

  await userEvent.click(linha.getByRole("button", { name: "Ver mais 3 perfumes" }));

  expect(linha.getByText("HF07")).toBeTruthy();
});

test("sem pedidos, explica de onde eles vêm", async () => {
  abrirPainel("/painel/pedidos");

  expect(await screen.findByText("Nenhum pedido ainda.")).toBeTruthy();
});

test("desfazer devagar não tira o foco de um aviso mais novo", async () => {
  const api = abrirPainel("/painel/pedidos", { pedidos: [varejo, atacado] });
  await userEvent.click(await noPedido("K7P2", "Não fechou"));
  await screen.findByText("Pedido K7P2 marcado como não fechou.");
  const soltar = api.segurar("POST /pedidos/1/reabrir");
  await tocar("Desfazer");

  await userEvent.click(await noPedido("M3XQ", "Não fechou"));
  await screen.findByText("Pedido M3XQ marcado como não fechou.");
  await act(async () => soltar());

  expect(await noPedido("K7P2", "Vendido")).toBeTruthy();
  expect(document.activeElement).toBe(botao("Desfazer"));
  expect(screen.getByText("Pedido M3XQ marcado como não fechou.")).toBeTruthy();
});
