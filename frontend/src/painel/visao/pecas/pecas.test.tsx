import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { Item } from "../../../modelo/tipos";
import { perfumes } from "../../../testes/catalogo";
import { ErroDaApi } from "../../modelo/cliente";
import { CampoValor } from "./CampoValor";
import { Desfazer } from "./Desfazer";
import { EditorDeItens } from "./EditorDeItens";

describe("Desfazer", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());
  const passar = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
  const botao = (name = "Desfazer") => screen.queryByRole<HTMLButtonElement>("button", { name });

  test("fica 8 segundos, com o foco no botão, e some", async () => {
    render(<Desfazer texto="Pedido K7P2 vendido." acao={vi.fn()} />);

    expect(screen.getByRole("status").textContent).toContain("Pedido K7P2 vendido.");
    expect(document.activeElement).toBe(botao());
    const frase = botao()!.getAttribute("aria-describedby")!;
    expect(document.getElementById(frase)?.textContent).toBe("Pedido K7P2 vendido.");
    fireEvent.pointerDown(document.body);
    await passar(7900);
    expect(botao()).toBeTruthy();
    act(() => botao()!.blur());
    await passar(200);
    expect(botao()).toBeNull();
  });

  test("falha ao desfazer é explicada e pode ser repetida", async () => {
    const acao = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new ErroDaApi(500, "Não foi possível concluir."))
      .mockResolvedValueOnce();
    render(<Desfazer texto="Pedido K7P2 vendido." acao={acao} />);
    await passar(7000);

    fireEvent.click(botao()!);
    await passar(0);
    expect(screen.getByRole("status").textContent).toContain("Não foi possível concluir.");
    await passar(7000);
    fireEvent.click(botao("Tentar de novo")!);
    await passar(0);

    expect(acao).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("status")).toBeNull();
  });
});

function Valor({ inicial = "" }: { inicial?: string }) {
  const [texto, setTexto] = useState(inicial);
  return <CampoValor rotulo="Valor" texto={texto} aoMudar={setTexto} erro="Digite o valor." />;
}

test("CampoValor mostra como leu o número ao sair", async () => {
  render(<Valor />);
  const campo = screen.getByLabelText<HTMLInputElement>("Valor");
  expect(campo.getAttribute("inputmode")).toBe("decimal");
  expect(screen.getByText("Digite o valor.").id).toBe(campo.getAttribute("aria-describedby"));

  await userEvent.type(campo, "R$ 1250.5");
  await userEvent.tab();
  expect(campo.value).toBe("1.250,50");

  await userEvent.clear(campo);
  await userEvent.type(campo, "abc");
  await userEvent.tab();
  expect(campo.value).toBe("abc");
});

function Editor({ inicial, aoMudar }: { inicial: Item[]; aoMudar?: (itens: Item[]) => void }) {
  const [itens, setItens] = useState(inicial);
  const mudar = (novos: Item[]) => {
    setItens(novos);
    aoMudar?.(novos);
  };
  return <EditorDeItens itens={itens} aoMudar={mudar} perfumes={perfumes} />;
}

test("EditorDeItens acha pelo nome, soma repetido e volta para a busca", async () => {
  const aoMudar = vi.fn();
  render(<Editor inicial={[{ codigo: "HF05", ml: 100, qtd: 1 }]} aoMudar={aoMudar} />);
  const busca = screen.getByLabelText<HTMLInputElement>("Acrescentar perfume");

  await userEvent.type(busca, "savage");
  await userEvent.click(screen.getByRole("button", { name: "Acrescentar HF05 100 mL" }));

  expect(aoMudar).toHaveBeenLastCalledWith([{ codigo: "HF05", ml: 100, qtd: 2 }]);
  expect(busca.value).toBe("");
  expect(document.activeElement).toBe(busca);
  await userEvent.type(busca, "xyzw");
  expect(screen.getByText("Nenhum perfume com esse nome ou código.")).toBeTruthy();
});

test("EditorDeItens não perde o foco quando a última unidade sai", async () => {
  render(<Editor inicial={[{ codigo: "HF05", ml: 100, qtd: 1 }]} />);

  await userEvent.click(screen.getByRole("button", { name: "Diminuir HF05 100 mL" }));

  expect(screen.queryByText("Sauvage Dior")).toBeNull();
  expect(document.activeElement).toBe(screen.getByRole("group", { name: "Perfumes" }));
});
