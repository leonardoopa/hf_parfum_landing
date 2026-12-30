import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { comRef, novaVenda } from "../../../testes/exemplos";
import { abrirPainel, fecharPainel } from "../../../testes/painel";
import { campo, dialogo, digitar, tocar } from "../../../testes/tela";
import { linha, naLinha, valores } from "../../../testes/telaDeVendas";

afterEach(fecharPainel);

test("editar e excluir com Desfazer", async () => {
  const antiga = novaVenda({ id: 7, valor: 15000, data: "2026-12-10", canal: "instagram" });
  const api = abrirPainel("/painel/vendas", { vendas: [novaVenda({ id: 8 }), antiga] });

  await naLinha("R$ 150", "Editar");
  await dialogo("Editar venda");
  expect(campo("Valor da venda").value).toBe("150");
  await digitar("Valor da venda", "180");
  await tocar("Salvar venda");
  await linha("R$ 180");
  expect(api.enviados("PUT /vendas/7")).toEqual([
    {
      canal: "instagram",
      itens: [{ codigo: "HF05", ml: 100, qtd: 2 }],
      valor: 18000,
      data: "2026-12-10",
      tipo: "varejo",
      observacao: "",
    },
  ]);
  expect(screen.getByText("Venda de R$ 180 salva.")).toBeTruthy();
  await tocar("Desfazer");
  await linha("R$ 150");
  expect(api.banco.vendas[1]).toMatchObject({ id: 7, valor: 15000 });

  await naLinha("R$ 150", "Excluir");
  expect(await screen.findByText("Venda de R$ 150 excluída.")).toBeTruthy();
  expect(valores()).toEqual(["R$ 240"]);
  await tocar("Desfazer");
  const volta = await linha("R$ 150");
  expect(valores()).toEqual(["R$ 240", "R$ 150"]);
  expect(document.activeElement).toBe(volta);
  expect(api.chamadas.at(-1)?.rota).toBe("POST /vendas/7/restaurar");
});

test("filtra por canal e período", async () => {
  const vendas = [
    novaVenda({ id: 1, valor: 10000, data: "2026-11-30" }),
    novaVenda({ id: 2, valor: 20000, data: "2026-12-28", canal: "feira" }),
    novaVenda({ id: 3, valor: 30000 }),
  ];
  const api = abrirPainel("/painel/vendas", { vendas });
  await linha("R$ 300");
  expect(valores()).toEqual(["R$ 300", "R$ 200"]);
  expect((await linha("R$ 200")).textContent).toContain("Ontem");

  await tocar("Feira");
  await waitFor(() => expect(valores()).toEqual(["R$ 200"]));
  expect(window.location.search).toBe("?canal=feira");
  await tocar("Hoje");
  expect(await screen.findByText("Nenhuma venda pelo canal Feira neste período.")).toBeTruthy();

  await tocar("Todos");
  await tocar("Datas");
  fireEvent.change(campo("De"), { target: { value: "2026-11-01" } });
  await linha("R$ 100");
  expect(valores()).toEqual(["R$ 300", "R$ 200", "R$ 100"]);
  expect(api.chamadas.at(-1)?.consulta).toBe("?de=2026-11-01&ate=2026-12-29");
});

test("venda salva fora do filtro sai da lista, e a tela avisa", async () => {
  abrirPainel("/painel/vendas", { vendas: [novaVenda()] });
  await naLinha("R$ 240", "Editar");
  fireEvent.change(campo("Data da venda"), { target: { value: "2026-11-15" } });
  await tocar("Salvar venda");

  const frase = "Venda de R$ 240 salva. Ela está fora do período ou do canal escolhido.";
  expect(await screen.findByText(frase)).toBeTruthy();
  expect(valores()).toEqual([]);
});

test("mostra mais vendas e devolve o cursor como veio", async () => {
  const vendas = Array.from({ length: 31 }, (_, i) => novaVenda({ id: i + 1, valor: 1000 + i }));
  const api = abrirPainel("/painel/vendas", { vendas });
  await linha("R$ 10,30");
  expect(valores()).toHaveLength(30);

  await tocar("Mostrar mais");

  await linha("R$ 10");
  expect(valores()).toHaveLength(31);
  expect(screen.queryByRole("button", { name: "Mostrar mais" })).toBeNull();
  const consulta = new URLSearchParams(api.chamadas.at(-1)?.consulta);
  expect(consulta.get("antes")).toBe("2026-12-29.000000002");
});

test("falha ao excluir é explicada na venda, que continua na lista", async () => {
  const itens = comRef([{ codigo: "HF22", ml: 30, qtd: 1 }]);
  const api = abrirPainel("/painel/vendas", { vendas: [novaVenda({ itens })] });
  await linha("R$ 240");
  api.falhar("DELETE /vendas/1", "sem rede");

  await naLinha("R$ 240", "Excluir");

  const aviso = await within(await linha("R$ 240")).findByRole("alert");
  expect(aviso.textContent).toContain("Não houve resposta");
  expect(screen.queryByRole("button", { name: "Tentar de novo" })).toBeNull();
  await naLinha("R$ 240", "Excluir");
  await waitFor(() => expect(valores()).toEqual([]));
});

test("sem vendas, explica o período e oferece lançar", async () => {
  abrirPainel("/painel/vendas");

  expect(await screen.findByText("Nenhuma venda neste período.")).toBeTruthy();
  expect(screen.getByText("1 a 29 de dezembro de 2026")).toBeTruthy();
});
