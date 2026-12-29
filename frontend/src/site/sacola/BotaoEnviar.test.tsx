import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { catalogo } from "../../testes/catalogo";
import { ProvedorDoCatalogo } from "../contexto";
import { BotaoEnviar } from "./BotaoEnviar";
import { useSacola } from "./loja";

const UM_DIA = 24 * 60 * 60 * 1000;
const rede = vi.fn<typeof fetch>();

beforeEach(() => {
  rede.mockReset();
  rede.mockResolvedValue(new Response("{}", { status: 201 }));
  vi.stubGlobal("fetch", rede);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function Pagina({ minimo }: { minimo?: number }) {
  const { mudar } = useSacola();
  return (
    <>
      <button onClick={() => mudar("HF05", 100, 2)}>pôr</button>
      <button onClick={() => mudar("HF22", 30, 8)}>pôr mais</button>
      <BotaoEnviar minimo={minimo}>Enviar</BotaoEnviar>
    </>
  );
}

const abrir = (minimo?: number) =>
  render(
    <ProvedorDoCatalogo catalogo={catalogo}>
      <Pagina minimo={minimo} />
    </ProvedorDoCatalogo>,
  );
const clicar = (nome: string) => userEvent.click(screen.getByRole("button", { name: nome }));
const enviar = () => screen.getByRole<HTMLAnchorElement>("link", { name: "Enviar" });
const mensagem = () => new URL(enviar().href).searchParams.get("text")!;
const registros = () => rede.mock.calls.map(([, opcoes]) => JSON.parse(String(opcoes?.body)));

test("enviar é um link com o pedido e registra uma vez", async () => {
  abrir();
  await clicar("pôr");
  expect(enviar().href).toMatch(/^https:\/\/wa\.me\/5581999030349\?text=/);
  expect(enviar().target).toBe("_blank");
  expect(mensagem()).toContain("HF05 (ref. Sauvage Dior), 100 mL: 2\n\nTotal: R$ 240");

  await userEvent.click(enviar());

  expect(rede).toHaveBeenCalledTimes(1);
  expect(rede.mock.calls[0]![0]).toBe("/api/pedidos");
  const [registro] = registros();
  expect(registro).toMatchObject({ total: 24000, itens: [{ codigo: "HF05", ml: 100, qtd: 2 }] });
  expect(mensagem()).toContain(`Pedido ${registro.codigo}`);
});

test("no atacado, o link e o registro vão sem valor", async () => {
  abrir();
  await clicar("pôr");
  await clicar("pôr mais");

  await userEvent.click(enviar());

  expect(mensagem()).toContain("Total: 10 unidades. Pode me passar o valor por unidade?");
  expect(mensagem()).not.toContain("R$");
  expect(registros()[0].total).toBeNull();
});

test("tocar de novo repete o mesmo pedido", async () => {
  abrir();
  await clicar("pôr");

  await userEvent.click(enviar());
  await userEvent.click(enviar());

  const [um, dois] = registros();
  expect(dois.id).toBe(um.id);
});

test("página aberta há mais de 24 h envia outro pedido, já no link que o navegador segue", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  abrir();
  await clicar("pôr");
  await userEvent.click(enviar());
  const [primeiro] = registros();
  let seguido = "";
  document.addEventListener("click", () => (seguido = enviar().href), { once: true });

  act(() => vi.setSystemTime(Date.now() + UM_DIA + 1000));
  expect(mensagem()).toContain(`Pedido ${primeiro.codigo}`);
  await userEvent.click(enviar());

  const [, segundo] = registros();
  expect(segundo.id).not.toBe(primeiro.id);
  expect(new URL(seguido).searchParams.get("text")).toContain(`Pedido ${segundo.codigo}`);
  expect(mensagem()).toContain(`Pedido ${segundo.codigo}`);
});

test("abaixo do mínimo, o botão não envia nada", async () => {
  abrir(10);
  await clicar("pôr");
  expect(enviar().getAttribute("aria-disabled")).toBe("true");
  expect(enviar().getAttribute("href")).toBeNull();
  await userEvent.click(enviar());
  expect(rede).not.toHaveBeenCalled();

  await clicar("pôr mais");

  expect(enviar().getAttribute("href")).toContain("wa.me");
});
