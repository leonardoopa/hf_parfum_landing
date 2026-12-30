import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import { voltarParaAba } from "../../../testes/aba";
import { comRef, novaVenda, novoPedido } from "../../../testes/exemplos";
import { abrirPainel, fecharPainel } from "../../../testes/painel";
import { SENHA } from "../../../testes/rotasFalsas";

afterEach(fecharPainel);

const dezembro = [
  novaVenda({ id: 1, canal: "site", valor: 24000, data: "2026-12-29" }),
  novaVenda({ id: 2, canal: "feira", valor: 10000, data: "2026-12-24" }),
  novaVenda({
    id: 3,
    canal: "site",
    tipo: "atacado",
    valor: 90050,
    data: "2026-12-01",
    itens: comRef([{ codigo: "HF22", ml: 30, qtd: 12 }]),
  }),
];
const novembro = novaVenda({ id: 4, valor: 500000, data: "2026-11-30" });

const periodo = (name: string) => userEvent.click(screen.getByRole("button", { name }));
const total = () => screen.getByText("Total vendido").parentElement!.textContent;
const linhas = async (name: string) => {
  const lista = await screen.findByRole("list", { name });
  return within(lista)
    .getAllByRole("listitem")
    .map((li) => li.textContent);
};

test("abre no mês atual e mostra os números", async () => {
  const api = abrirPainel("/painel", { vendas: [...dezembro, novembro] });

  expect((await screen.findByText("Total vendido")).parentElement?.textContent).toContain(
    "R$ 1.240,50",
  );
  expect(screen.getByText("3 vendas, 16 unidades")).toBeTruthy();
  expect(screen.getByText("1 a 29 de dezembro de 2026")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Este mês" }).getAttribute("aria-pressed")).toBe(
    "true",
  );
  expect(api.chamadas.find((c) => c.rota === "GET /resumo")?.consulta).toBe(
    "?de=2026-12-01&ate=2026-12-29",
  );
});

test("canais, tipos e mais vendidos têm o valor escrito, do maior para o menor", async () => {
  abrirPainel("/painel", { vendas: dezembro });

  expect(await linhas("Por canal")).toEqual(["SiteR$ 1.140,502 vendas", "FeiraR$ 1001 venda"]);
  expect(await linhas("Varejo e atacado")).toEqual([
    "AtacadoR$ 900,501 venda, 12 unidades",
    "VarejoR$ 3402 vendas, 4 unidades",
  ]);
  expect(await linhas("Mais vendidos")).toEqual([
    "HF22 Scandal12 unidades",
    "HF05 Sauvage Dior4 unidades",
  ]);
});

test("aguardando fica separado do total vendido", async () => {
  abrirPainel("/painel", { vendas: dezembro, pedidos: [novoPedido(), novoPedido({ id: 2 })] });

  const link = await screen.findByRole("link", { name: /2 pedidos aguardando/ });
  expect(screen.getByText("Total vendido").parentElement?.textContent).not.toContain("aguardando");
  expect(screen.getByText("3 vendas, 16 unidades")).toBeTruthy();

  await userEvent.click(link);

  expect(await screen.findByRole("heading", { level: 1, name: "Pedidos" })).toBeTruthy();
  expect(window.location.search).toBe("?estado=aguardando");
});

test("muda o período por atalho e por datas", async () => {
  const api = abrirPainel("/painel", { vendas: [...dezembro, novembro] });
  const pedidas = () => api.chamadas.filter((c) => c.rota === "GET /resumo").at(-1)?.consulta;
  await screen.findByText("Total vendido");

  await periodo("Hoje");
  await waitFor(() => expect(total()).toContain("1 venda, 2 unidades"));
  await periodo("7 dias");
  await waitFor(() => expect(total()).toContain("2 vendas, 4 unidades"));
  expect(pedidas()).toBe("?de=2026-12-23&ate=2026-12-29");

  await periodo("Datas");
  fireEvent.change(screen.getByLabelText("De"), { target: { value: "2026-11-30" } });
  await waitFor(() => expect(pedidas()).toBe("?de=2026-11-30&ate=2026-12-29"));

  const antes = api.chamadas.length;
  fireEvent.change(screen.getByLabelText("Até"), { target: { value: "2026-11-01" } });
  expect((await screen.findByRole("alert")).textContent).toBe(
    "A primeira data precisa vir antes da última.",
  );
  expect(api.chamadas).toHaveLength(antes);
});

test("sem venda no período, diz isso e oferece Nova venda", async () => {
  abrirPainel("/painel", { vendas: [novembro] });

  expect(await screen.findByText("Nenhuma venda neste período.")).toBeTruthy();
  expect(screen.queryByText("Por canal")).toBeNull();
  expect(screen.getByRole("link", { name: "Nova venda" }).getAttribute("href")).toBe(
    "/painel/vendas?nova=1",
  );
  expect(screen.getByRole("link", { name: /Nenhum pedido aguardando/ })).toBeTruthy();
});

test("falha ao carregar explica e tenta de novo", async () => {
  abrirPainel("/painel", { vendas: dezembro }, (api) => api.falhar("GET /resumo", "sem rede"));

  expect((await screen.findByRole("alert")).textContent).toContain("Confira a internet");
  await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));

  expect(await screen.findByText("3 vendas, 16 unidades")).toBeTruthy();
  expect(screen.queryByRole("alert")).toBeNull();
});

test("enquanto o período novo não chega, os números dizem de quando são", async () => {
  const api = abrirPainel("/painel", { vendas: dezembro });
  await screen.findByText("3 vendas, 16 unidades");
  const soltar = api.segurar("GET /resumo");

  await periodo("Hoje");

  expect(total()).toContain("1 a 29 de dezembro de 2026");
  await act(async () => soltar());
  await waitFor(() => expect(total()).toContain("1 venda, 2 unidades"));
  expect(total()).toContain("29 de dezembro de 2026");
  expect(total()).not.toContain("1 a 29");
});

const MES_QUE_VEM = new Date("2027-01-02T12:00:00Z");
const pedidas = (api: ReturnType<typeof abrirPainel>) =>
  api.chamadas.filter((c) => c.rota === "GET /resumo").map((c) => c.consulta);

test("aba aberta desde o mês passado mostra o mês atual quando o dono volta", async () => {
  const api = abrirPainel("/painel", { vendas: dezembro });
  await screen.findByText("3 vendas, 16 unidades");

  vi.setSystemTime(MES_QUE_VEM);
  await voltarParaAba();

  expect(await screen.findByText("1 a 2 de janeiro de 2027")).toBeTruthy();
  expect(pedidas(api)).toEqual(["?de=2026-12-01&ate=2026-12-29", "?de=2027-01-01&ate=2027-01-02"]);
});

test("sessão que venceu em outro dia volta com o período do dia", async () => {
  const api = abrirPainel("/painel", { vendas: dezembro });
  await screen.findByText("3 vendas, 16 unidades");
  api.banco.dentro = false;
  await periodo("Hoje");
  await screen.findByLabelText("Senha");

  vi.setSystemTime(MES_QUE_VEM);
  await userEvent.type(screen.getByLabelText("Senha"), SENHA);
  await periodo("Entrar");

  expect(await screen.findByText("2 de janeiro de 2027")).toBeTruthy();
});

test("voltar para a aba atualiza os números, e sem internet eles continuam na tela", async () => {
  const api = abrirPainel("/painel", { vendas: dezembro });
  await screen.findByText("3 vendas, 16 unidades");

  api.falhar("GET /resumo", "sem rede");
  await voltarParaAba();
  expect((await screen.findByRole("alert")).textContent).toContain("Confira a internet");
  expect(total()).toContain("3 vendas, 16 unidades");

  api.banco.vendas.push(novaVenda({ id: 9, canal: "feira" }));
  await voltarParaAba();
  expect(await screen.findByText("4 vendas, 18 unidades")).toBeTruthy();
  expect(screen.queryByRole("alert")).toBeNull();
});
