import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "vitest";
import type { ApiFalsa } from "../../testes/apiFalsa";
import type { Banco } from "../../testes/bancoFalso";
import { comRef, novaVenda, novoPedido } from "../../testes/exemplos";
import { abrirPainel, fecharPainel } from "../../testes/painel";
import { SENHA } from "../../testes/rotasFalsas";
import { botao, campo, dialogo, digitar, tocar } from "../../testes/tela";
import type { NovaVenda } from "../api";

afterEach(fecharPainel);

const linha = async (valor: string) =>
  (await screen.findByRole("heading", { level: 2, name: valor })).closest("li")!;
const naLinha = async (valor: string, name: string) =>
  userEvent.click(within(await linha(valor)).getByRole("button", { name }));
const valores = () => {
  const lista = within(screen.getByRole("list", { name: "Vendas" }));
  return lista.queryAllByRole("heading").map((titulo) => titulo.textContent);
};
const enviadas = (api: ApiFalsa) => api.enviados("POST /vendas") as NovaVenda[];
const semFormulario = () => waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

async function acrescentar(texto: string, tamanho: string) {
  await userEvent.type(await screen.findByLabelText("Acrescentar perfume"), texto);
  await userEvent.click(await screen.findByRole("button", { name: `Acrescentar ${tamanho}` }));
}

/** Formulário aberto com 2 x HF05 de 100 mL, faltando só salvar. */
async function abrirPreenchida(inicial: Partial<Banco> = {}) {
  const api = abrirPainel("/painel/vendas?nova=1", inicial);
  await dialogo("Nova venda");
  await acrescentar("sauvage", "HF05 100 mL");
  await tocar("Aumentar HF05 100 mL");
  await userEvent.click((await dialogo("Nova venda")).getByRole("button", { name: "Feira" }));
  return api;
}

function recarregarPagina(api: ApiFalsa) {
  const endereco = window.location.pathname + window.location.search;
  cleanup();
  return abrirPainel(endereco, api.banco);
}

test("nova venda sugere valor e tipo, e o dono pode mudar", async () => {
  const api = await abrirPreenchida();
  expect(campo("Valor da venda").value).toBe("240");
  expect(botao("Varejo").getAttribute("aria-pressed")).toBe("true");
  expect(campo("Data da venda").value).toBe("2026-12-29");

  await digitar("Quantidade de HF05 100 mL", "10");
  expect(botao("Atacado").getAttribute("aria-pressed")).toBe("true");
  expect(campo("Valor da venda").value).toBe("");
  expect(screen.queryByRole("button", { name: /^Usar R\$/ })).toBeNull();

  await tocar("Varejo");
  expect(campo("Valor da venda").value).toBe("1.200");
  await digitar("Valor da venda", "950");
  await userEvent.type(campo("Observação, se quiser"), "pago no Pix");
  await tocar("Salvar venda");

  await semFormulario();
  expect(enviadas(api)).toEqual([
    {
      chave: expect.stringMatching(/^[0-9a-f-]{36}$/),
      canal: "feira",
      itens: [{ codigo: "HF05", ml: 100, qtd: 10 }],
      valor: 95000,
      data: "2026-12-29",
      tipo: "varejo",
      observacao: "pago no Pix",
    },
  ]);
  expect(window.location.search).toBe("");
  const nova = await linha("R$ 950");
  expect(nova.textContent).toContain("Hoje");
  expect(nova.textContent).toContain("Feira. Varejo");
  expect(nova.textContent).toContain("pago no Pix");
});

test("o que falta aparece no campo, e o foco vai para o primeiro", async () => {
  const api = abrirPainel("/painel/vendas");
  await userEvent.click(await screen.findByRole("link", { name: "Nova venda" }));
  await dialogo("Nova venda");

  await tocar("Salvar venda");
  expect(screen.getByText("Acrescente pelo menos um perfume.")).toBeTruthy();
  expect(screen.getByText("Escolha por onde a venda foi feita.")).toBeTruthy();
  expect(document.activeElement).toBe(campo("Acrescentar perfume"));
  expect(campo("Valor da venda").getAttribute("aria-invalid")).toBe("true");

  await acrescentar("HF22", "HF22 30 mL");
  // o perfume trouxe o valor sugerido: não falta mais
  expect(campo("Valor da venda").value).toBe("50");
  expect(campo("Valor da venda").getAttribute("aria-invalid")).toBe("false");
  await tocar("Salvar venda");
  const canais = (await dialogo("Nova venda")).getByRole("group", { name: "Canal da venda" });
  expect(document.activeElement).toBe(within(canais).getByRole("button", { name: "WhatsApp" }));
  expect(enviadas(api)).toEqual([]);

  await userEvent.click(within(canais).getByRole("button", { name: "Instagram" }));
  expect(screen.queryByText("Escolha por onde a venda foi feita.")).toBeNull();
  api.falhar("POST /vendas", 422, "data");
  await tocar("Salvar venda");
  await waitFor(() => expect(document.activeElement).toBe(campo("Data da venda")));
  expect(campo("Data da venda").getAttribute("aria-invalid")).toBe("true");
});

test("toque duplo em Salvar envia a mesma chave e mostra uma venda", async () => {
  const api = await abrirPreenchida();
  const salvar = botao("Salvar venda");

  // os dois toques chegam antes de a tela desabilitar o botão
  act(() => {
    salvar.click();
    salvar.click();
  });

  await semFormulario();
  const [primeira, segunda] = enviadas(api);
  expect(segunda?.chave).toBe(primeira?.chave);
  await linha("R$ 240");
  expect(valores()).toEqual(["R$ 240"]);
  expect(api.banco.vendas).toHaveLength(1);
});

test("resposta perdida: tentar de novo não repete a venda e grava o que mudou", async () => {
  const api = await abrirPreenchida();
  api.falhar("POST /vendas", "resposta perdida");
  await tocar("Salvar venda");
  await screen.findByText("Não houve resposta. Confira a internet e tente de novo.");
  expect(api.banco.vendas).toHaveLength(1);

  await digitar("Valor da venda", "200");
  await tocar("Salvar venda");

  await linha("R$ 200");
  expect(valores()).toEqual(["R$ 200"]);
  expect(api.banco.vendas).toMatchObject([{ valor: 20000, canal: "feira" }]);
});

test("sessão vencida: entra de novo e o formulário continua preenchido", async () => {
  const api = await abrirPreenchida();
  await digitar("Valor da venda", "215");
  api.banco.dentro = false;

  await tocar("Salvar venda");
  await userEvent.type(await screen.findByLabelText("Senha"), SENHA);
  await tocar("Entrar");

  await dialogo("Nova venda");
  expect(campo("Valor da venda").value).toBe("215");
  expect(campo("Quantidade de HF05 100 mL").value).toBe("2");
  await tocar("Tentar de novo");
  await linha("R$ 215");
  expect(sessionStorage).toHaveLength(0);
});

test("recarregar a página mantém a venda nova, e fechar descarta", async () => {
  let api = await abrirPreenchida();
  await digitar("Valor da venda", "215");

  api = recarregarPagina(api);
  await dialogo("Nova venda");
  expect(campo("Valor da venda").value).toBe("215");
  expect(campo("Quantidade de HF05 100 mL").value).toBe("2");

  await tocar("Fechar");
  expect(window.location.search).toBe("");
  await userEvent.click(screen.getByRole("link", { name: "Nova venda" }));
  await dialogo("Nova venda");
  expect(campo("Valor da venda").value).toBe("");
  expect(screen.queryByLabelText("Quantidade de HF05 100 mL")).toBeNull();
  expect(api.banco.vendas).toHaveLength(0);
});

test("recarregar a página mantém a edição aberta, mesmo fora da primeira página", async () => {
  const vendas = Array.from({ length: 31 }, (_, i) => novaVenda({ id: i + 1, valor: 1000 + i }));
  let api = abrirPainel("/painel/vendas", { vendas });
  await linha("R$ 10,30");
  await tocar("Mostrar mais");
  await naLinha("R$ 10", "Editar");
  await digitar("Valor da venda", "99");

  api = recarregarPagina(api);
  await dialogo("Editar venda");
  expect(campo("Valor da venda").value).toBe("99");
  await tocar("Salvar venda");

  await semFormulario();
  expect(api.banco.vendas[0]).toMatchObject({ id: 1, valor: 9900 });
});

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

test("venda do site não muda de canal, e excluir devolve o pedido", async () => {
  const pedido = novoPedido({ estado: "vendido", venda_id: 5 });
  const doSite = novaVenda({ id: 5, canal: "site", pedido_codigo: "K7P2" });
  const api = abrirPainel("/painel/vendas", { vendas: [doSite], pedidos: [pedido] });
  expect((await linha("R$ 240")).textContent).toContain("K7P2");

  await naLinha("R$ 240", "Editar");
  const formulario = await dialogo("Editar venda");
  expect(formulario.queryByRole("group", { name: "Canal da venda" })).toBeNull();
  expect(formulario.getByText("Site, pedido K7P2")).toBeTruthy();
  await digitar("Valor da venda", "230");
  await tocar("Salvar venda");
  await naLinha("R$ 230", "Excluir");

  expect(api.enviados("PUT /vendas/5")).toMatchObject([{ canal: "site", valor: 23000 }]);
  const frase = "Venda de R$ 230 excluída. O pedido K7P2 voltou para aguardando.";
  expect(await screen.findByText(frase)).toBeTruthy();
  expect(api.banco.pedidos[0]!.estado).toBe("aguardando");
});

test("nas outras vendas, o site não é uma opção de canal", async () => {
  abrirPainel("/painel/vendas", { vendas: [novaVenda()] });
  await naLinha("R$ 240", "Editar");

  const canais = (await dialogo("Editar venda")).getByRole("group", { name: "Canal da venda" });
  const nomes = within(canais).getAllByRole("button");
  expect(nomes.map((b) => b.textContent)).toEqual(["WhatsApp", "Instagram", "Feira"]);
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
