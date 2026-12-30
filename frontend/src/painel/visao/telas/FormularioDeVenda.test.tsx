import { act, cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "vitest";
import type { ApiFalsa } from "../../../testes/apiFalsa";
import type { Banco } from "../../../testes/bancoFalso";
import { novaVenda, novoPedido } from "../../../testes/exemplos";
import { abrirPainel, fecharPainel } from "../../../testes/painel";
import { SENHA } from "../../../testes/rotasFalsas";
import { botao, campo, dialogo, digitar, semFormulario, tocar } from "../../../testes/tela";
import { linha, naLinha, valores } from "../../../testes/telaDeVendas";
import type { NovaVenda } from "../../modelo/tipos";

afterEach(fecharPainel);

const enviadas = (api: ApiFalsa) => api.enviados("POST /vendas") as NovaVenda[];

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
  expect(campo("Valor da venda").value).toBe("599");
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

/** O botão Voltar do navegador, ou o gesto de voltar do celular. */
const voltar = () =>
  act(async () => {
    const voltou = new Promise((pronto) =>
      window.addEventListener("popstate", pronto, { once: true }),
    );
    window.history.back();
    await voltou;
  });

const abrirNova = () => userEvent.click(screen.getByRole("link", { name: "Nova venda" }));

async function preencher(perfume: string, tamanho: string) {
  await dialogo("Nova venda");
  await acrescentar(perfume, tamanho);
  await userEvent.click((await dialogo("Nova venda")).getByRole("button", { name: "Feira" }));
}

test.each(["/painel", "/painel/vendas"])(
  "voltar de %s depois de uma resposta perdida não mistura a próxima venda com a anterior",
  async (origem) => {
    const api = abrirPainel(origem);
    await waitFor(abrirNova);
    await preencher("sauvage", "HF05 100 mL");
    api.falhar("POST /vendas", "resposta perdida");
    await tocar("Salvar venda");
    await screen.findByText("Não houve resposta. Confira a internet e tente de novo.");

    await voltar();
    await semFormulario();
    expect(sessionStorage).toHaveLength(0);
    if (origem === "/painel/vendas") await linha("R$ 120");
    await userEvent.click(await screen.findByRole("link", { name: "Vendas" }));
    await linha("R$ 120");
    await abrirNova();
    await dialogo("Nova venda");
    expect(screen.queryByLabelText("Quantidade de HF05 100 mL")).toBeNull();
    await preencher("sauvage", "HF05 30 mL");
    await tocar("Salvar venda");

    await linha("R$ 50");
    expect(valores()).toEqual(["R$ 50", "R$ 120"]);
    const [primeira, segunda] = enviadas(api);
    expect(segunda!.chave).not.toBe(primeira!.chave);
  },
);

test("Nova venda começa vazia, mesmo com o rascunho de uma página abandonada", async () => {
  let api = await abrirPreenchida();
  const abandonada = sessionStorage.getItem("hf:rascunho:venda-nova");
  cleanup();
  api = abrirPainel("/painel/vendas", api.banco);

  await waitFor(abrirNova);
  await dialogo("Nova venda");

  expect(abandonada).toContain("HF05");
  expect(screen.queryByLabelText("Quantidade de HF05 100 mL")).toBeNull();
  expect(enviadas(api)).toHaveLength(0);
});

test("fechar depois de uma resposta perdida mostra a venda que foi gravada", async () => {
  const api = await abrirPreenchida();
  expect(valores()).toEqual([]);
  api.falhar("POST /vendas", "resposta perdida");
  await tocar("Salvar venda");
  await screen.findByText("Não houve resposta. Confira a internet e tente de novo.");

  await tocar("Fechar");

  await linha("R$ 240");
  expect(valores()).toEqual(["R$ 240"]);
});

test("voltar com uma edição aberta fecha e descarta a edição", async () => {
  abrirPainel("/painel", { vendas: [novaVenda()] });
  await userEvent.click(await screen.findByRole("link", { name: "Vendas" }));
  await naLinha("R$ 240", "Editar");
  await digitar("Valor da venda", "99");

  await voltar();
  await userEvent.click(await screen.findByRole("link", { name: "Vendas" }));

  await linha("R$ 240");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(sessionStorage).toHaveLength(0);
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
