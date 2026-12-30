import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import { abrirPainel, fecharPainel } from "../../../testes/painel";
import { SENHA } from "../../../testes/rotasFalsas";
import {
  atacado,
  botao,
  campo,
  conferir,
  digitar,
  folha,
  noPedido,
  pedido,
  tocar,
  varejo,
} from "../../../testes/telaDePedidos";

afterEach(() => {
  fecharPainel();
  vi.unstubAllEnvs();
});

test("vendido abre conferência; vem com o valor do tipo do pedido, que é obrigatório", async () => {
  const api = abrirPainel("/painel/pedidos", { pedidos: [varejo, atacado] });

  await conferir("K7P2");
  expect(campo("Valor da venda").value).toBe("240");
  expect(campo("Data da venda").value).toBe("2026-12-29");
  await tocar("Fechar");

  await conferir("M3XQ");
  expect(campo("Valor da venda").value).toBe("518,80");
  expect(campo("Data da venda").value).toBe("2026-12-29");
  await userEvent.clear(campo("Valor da venda"));
  await tocar("Confirmar venda");
  expect(screen.getByText("Digite o valor da venda, como 950 ou 1.250,50.")).toBeTruthy();
  expect(campo("Valor da venda").getAttribute("aria-invalid")).toBe("true");
  expect(document.activeElement).toBe(campo("Valor da venda"));
  expect(api.enviados("POST /pedidos/2/vendido")).toEqual([]);

  await digitar("Valor da venda", "1.250,50");
  await tocar("Confirmar venda");

  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(api.enviados("POST /pedidos/2/vendido")).toEqual([
    {
      itens: [
        { codigo: "HF22", ml: 30, qtd: 8 },
        { codigo: "HF05", ml: 100, qtd: 4 },
      ],
      valor: 125050,
      data: "2026-12-29",
      tipo: "atacado",
      observacao: "",
    },
  ]);
  expect((await pedido("M3XQ")).textContent).toContain("Vendido");
});

test("a data da venda é hoje em São Paulo, mesmo com o aparelho em outro fuso", async () => {
  vi.stubEnv("TZ", "Asia/Tokyo");
  abrirPainel("/painel/pedidos", { pedidos: [atacado] });
  expect(new Date().getDate()).toBe(30);

  expect((await pedido("M3XQ")).textContent).toContain("Ontem, 23:05");
  await conferir("M3XQ");

  expect(campo("Data da venda").value).toBe("2026-12-29");
  expect(campo("Data da venda").max).toBe("2026-12-29");
});

test("mudar item no varejo sugere novo valor, sem apagar o que o dono digitou", async () => {
  abrirPainel("/painel/pedidos", { pedidos: [varejo] });
  await conferir("K7P2");

  await tocar("Aumentar HF05 100 mL");
  expect(campo("Valor da venda").value).toBe("360");

  await digitar("Valor da venda", "300");
  await tocar("Aumentar HF05 100 mL");
  expect(campo("Valor da venda").value).toBe("300");

  await tocar("Usar R$ 480");
  expect(campo("Valor da venda").value).toBe("480");
});

test("ao passar de 9 unidades vira atacado, com o preço de atacado", async () => {
  abrirPainel("/painel/pedidos", { pedidos: [varejo] });
  await conferir("K7P2");

  await digitar("Quantidade de HF05 100 mL", "10");

  expect(botao("Atacado").getAttribute("aria-pressed")).toBe("true");
  expect(campo("Valor da venda").value).toBe("599");
  expect(screen.getByText(/É o preço do site\. Se combinaram outro valor/)).toBeTruthy();
  await tocar("Varejo");
  expect(campo("Valor da venda").value).toBe("1.200");
});

test("acrescenta e retira perfumes na conferência", async () => {
  const api = abrirPainel("/painel/pedidos", { pedidos: [varejo] });
  await conferir("K7P2");

  await userEvent.type(await screen.findByLabelText("Acrescentar perfume"), "scandal");
  await tocar("Acrescentar HF22 30 mL");
  expect(campo("Valor da venda").value).toBe("290");
  await digitar("Quantidade de HF05 100 mL", "0");
  await tocar("Confirmar venda");

  await waitFor(() => expect(api.enviados("POST /pedidos/1/vendido")).toHaveLength(1));
  expect(api.enviados("POST /pedidos/1/vendido")[0]).toMatchObject({
    itens: [{ codigo: "HF22", ml: 30, qtd: 1 }],
    valor: 5000,
  });
});

test("sem a lista de perfumes, ainda dá para confirmar a venda", async () => {
  const api = abrirPainel("/painel/pedidos", { pedidos: [varejo] }, (falsa) =>
    falsa.falhar("GET /perfumes"),
  );
  await conferir("K7P2");
  const dialogo = within(await folha());

  expect((await dialogo.findByRole("alert")).textContent).toContain("Não foi possível concluir");
  expect(dialogo.getByText("Sauvage Dior")).toBeTruthy();
  await tocar("Confirmar venda");

  await waitFor(() => expect(api.banco.vendas).toHaveLength(1));
});

test("falha ao salvar mantém o formulário e mostra 'Tentar de novo'", async () => {
  const api = abrirPainel("/painel/pedidos", { pedidos: [varejo] });
  api.falhar("POST /pedidos/1/vendido", "sem rede");
  await conferir("K7P2");
  await digitar("Valor da venda", "200");
  await userEvent.type(campo("Observação, se quiser"), "pago no Pix");

  await tocar("Confirmar venda");
  await screen.findByText("Não houve resposta. Confira a internet e tente de novo.");
  expect(campo("Valor da venda").value).toBe("200");
  expect(campo("Observação, se quiser").value).toBe("pago no Pix");
  await tocar("Tentar de novo");

  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(api.banco.vendas).toMatchObject([{ valor: 20000, observacao: "pago no Pix" }]);
});

test("mexer no formulário durante a gravação não libera um segundo envio", async () => {
  const api = abrirPainel("/painel/pedidos", { pedidos: [varejo] });
  await conferir("K7P2");
  const soltar = api.segurar("POST /pedidos/1/vendido");
  await tocar("Confirmar venda");

  fireEvent.change(campo("Valor da venda"), { target: { value: "1" } });

  expect(botao("Confirmar venda").disabled).toBe(true);
  expect(campo("Valor da venda").closest("[inert]")).toBeTruthy();
  await act(async () => soltar());
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(api.enviados("POST /pedidos/1/vendido")).toHaveLength(1);
});

test("fechar à força durante a gravação não perde a falha", async () => {
  const api = abrirPainel("/painel/pedidos", { pedidos: [varejo] });
  await conferir("K7P2");
  const soltar = api.segurar("POST /pedidos/1/vendido");
  api.falhar("POST /pedidos/1/vendido", "sem rede");
  await tocar("Confirmar venda");

  await userEvent.keyboard("{Escape}{Escape}");
  expect(await folha()).toBeTruthy();
  await act(async () => soltar());

  expect(await screen.findByText(/Não houve resposta/)).toBeTruthy();
  expect(botao("Tentar de novo")).toBeTruthy();
  await userEvent.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("erro de um campo aparece no campo, venha da tela ou do servidor", async () => {
  const api = abrirPainel("/painel/pedidos", { pedidos: [varejo] });
  await conferir("K7P2");
  const data = campo("Data da venda");

  await userEvent.clear(data);
  await tocar("Confirmar venda");
  expect(screen.getByText("Escolha a data da venda.")).toBeTruthy();
  expect(data.getAttribute("aria-invalid")).toBe("true");
  expect(document.activeElement).toBe(data);

  fireEvent.change(data, { target: { value: "2026-12-28" } });
  expect(data.getAttribute("aria-invalid")).toBe("false");
  api.falhar("POST /pedidos/1/vendido", 422, "data");
  await tocar("Confirmar venda");
  await waitFor(() => expect(data.getAttribute("aria-invalid")).toBe("true"));
  expect(document.activeElement).toBe(data);
  expect(botao("Confirmar venda")).toBeTruthy();
});

test.each([
  ["observacao", () => campo("Observação, se quiser")],
  ["tipo", () => botao("Varejo")],
  ["qtd", () => botao("Tentar de novo")],
])("recusa do servidor em '%s' aparece na tela, com o foco no lugar", async (nome, lugar) => {
  const api = abrirPainel("/painel/pedidos", { pedidos: [varejo] });
  await conferir("K7P2");
  api.falhar("POST /pedidos/1/vendido", 422, nome);

  await tocar("Confirmar venda");

  expect(await screen.findByText("Não foi possível concluir. Tente de novo.")).toBeTruthy();
  expect(document.activeElement).toBe(lugar());
});

test("409 explica e atualiza a lista", async () => {
  const api = abrirPainel("/painel/pedidos", { pedidos: [varejo] });
  await conferir("K7P2");
  api.banco.pedidos = [{ ...varejo, estado: "vendido", venda_id: 9 }];

  await tocar("Confirmar venda");

  expect((await screen.findByRole("alert")).textContent).toBe(
    "Este pedido já foi marcado como vendido.",
  );
  expect(screen.queryByRole("dialog")).toBeNull();
  await waitFor(async () => expect(await noPedido("K7P2", "Desfazer venda")).toBeTruthy());
});

test("sessão vencida na conferência: entra de novo e encontra o que digitou", async () => {
  const api = abrirPainel("/painel/pedidos", { pedidos: [varejo] });
  await conferir("K7P2");
  await digitar("Valor da venda", "215");
  api.banco.dentro = false;

  await tocar("Confirmar venda");
  expect(
    await screen.findByText("Sua sessão terminou. Entre de novo para continuar."),
  ).toBeTruthy();
  await userEvent.type(screen.getByLabelText("Senha"), SENHA);
  await tocar("Entrar");

  await folha();
  expect(campo("Valor da venda").value).toBe("215");
  expect(screen.getByText("A sessão tinha terminado. Tente de novo.")).toBeTruthy();
  await tocar("Tentar de novo");
  await waitFor(() => expect(api.banco.vendas).toMatchObject([{ valor: 21500 }]));
});
