import { act, fireEvent, render, renderHook, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { Item } from "../../../modelo/tipos";
import { catalogo } from "../../../testes/catalogo";
import "../../../testes/dialogo";
import { Cabecalho } from "../Cabecalho";
import { ProvedorDoCatalogo } from "../../controle/contexto";
import { CHAVE, gravar } from "../../modelo/guardado";
import { useSacola } from "../../controle/sacola";
import { Sacola } from "./Sacola";

const DE_100 = { codigo: "HF05", ml: 100 } as const;
const DE_30 = { codigo: "HF22", ml: 30 } as const;

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("{}", { status: 201 })),
  );
});

afterEach(() => vi.unstubAllGlobals());

const botaoDaSacola = () => screen.getByRole("button", { name: /^Sacola/ });
const painel = () => within(screen.getByRole("dialog", { name: "Sacola" }));

function guardar(itens: Item[]) {
  gravar(localStorage, { itens, enviado: null, rascunho: null });
  window.dispatchEvent(new StorageEvent("storage", { key: CHAVE }));
}

async function abrirCom(itens: Item[], dados = catalogo) {
  guardar(itens);
  render(
    <ProvedorDoCatalogo catalogo={dados}>
      <Sacola />
    </ProvedorDoCatalogo>,
  );
  await userEvent.click(botaoDaSacola());
}

test("o contador soma as unidades", async () => {
  await abrirCom([
    { ...DE_100, qtd: 2 },
    { ...DE_30, qtd: 1 },
  ]);

  await userEvent.click(painel().getByRole("button", { name: "Fechar" }));

  expect(botaoDaSacola().textContent).toBe("Sacola 3 unidades");
});

test("vazia, ela leva de volta aos perfumes", async () => {
  await abrirCom([]);
  const perfumes = document.body.appendChild(document.createElement("section"));
  perfumes.id = "perfumes";
  perfumes.scrollIntoView = vi.fn();

  await userEvent.click(painel().getByRole("button", { name: "Escolher perfumes" }));

  expect(screen.queryByRole("dialog")).toBeNull();
  expect(perfumes.scrollIntoView).toHaveBeenCalled();
  perfumes.remove();
});

test("cada linha mostra frasco do gênero, código, referência, tamanho e preço", async () => {
  await abrirCom([{ ...DE_30, qtd: 3 }]);

  const linha = within(painel().getByRole("listitem"));
  expect(linha.getByText("HF22")).toBeTruthy();
  expect(linha.getByText("Scandal")).toBeTruthy();
  expect(linha.getByText("30 mL")).toBeTruthy();
  expect(linha.getByText("R$ 149,70")).toBeTruthy();
  const frasco = painel().getByRole("listitem").querySelector("img")!;
  expect(frasco.getAttribute("srcset")).toContain("frasco-branco");
});

test("9 unidades mostra total e 'Falta 1'; com 10 vale o preço de atacado", async () => {
  await abrirCom([{ ...DE_100, qtd: 9 }]);
  const dialogo = screen.getByRole("dialog");
  expect(painel().getByText("Falta 1 para o preço de atacado.")).toBeTruthy();
  expect(painel().getAllByText("R$ 1.169,10")).toHaveLength(2);

  await userEvent.click(painel().getByRole("button", { name: "Aumentar HF05 de 100 mL" }));

  expect(
    painel().getByText("Preço de atacado: 100 mL por R$ 59,90 e 30 mL por R$ 34,90."),
  ).toBeTruthy();
  expect(painel().getAllByText("R$ 599")).toHaveLength(2);
  expect(dialogo.textContent).not.toContain("129,90");
});

test("depois do envio a sacola continua, com 'Pedido K7P2 aberto no WhatsApp' e 'Esvaziar sacola'", async () => {
  await abrirCom([{ ...DE_100, qtd: 1 }]);
  expect(painel().queryByRole("button", { name: "Esvaziar sacola" })).toBeNull();
  const link = painel().getByRole<HTMLAnchorElement>("link", { name: /WhatsApp/ });
  const codigo = /Pedido (\w{4})$/.exec(new URL(link.href).searchParams.get("text")!)![1];

  await userEvent.click(link);

  expect(painel().getByText(`Pedido ${codigo} aberto no WhatsApp`)).toBeTruthy();
  expect(painel().getAllByRole("listitem")).toHaveLength(1);
  await userEvent.click(painel().getByRole("button", { name: "Esvaziar sacola" }));
  expect(painel().getByText(/sacola está vazia/)).toBeTruthy();
  expect(painel().queryByText(/aberto no WhatsApp/)).toBeNull();
});

test("os avisos entram em regiões que já estavam na página", async () => {
  await abrirCom([{ ...DE_100, qtd: 1 }]);
  const regioes = () => painel().getAllByRole("status");
  const antes = regioes();

  await userEvent.click(painel().getByRole("link", { name: /WhatsApp/ }));
  expect(regioes().every((regiao, i) => regiao === antes[i])).toBe(true);
  expect(antes.some((regiao) => /aberto no WhatsApp/.test(regiao.textContent!))).toBe(true);

  await userEvent.click(painel().getByRole("button", { name: "Fechar" }));
  gravar(localStorage, {
    itens: [{ codigo: "HF99", ml: 100, qtd: 1 }],
    enviado: null,
    rascunho: null,
  });
  window.dispatchEvent(new StorageEvent("storage", { key: CHAVE }));
  await userEvent.click(botaoDaSacola());
  expect(antes.some((regiao) => /HF99 de 100 mL/.test(regiao.textContent!))).toBe(true);
});

test("mudar a sacola depois do envio tira o aviso, porque já é outro pedido", async () => {
  await abrirCom([{ ...DE_100, qtd: 1 }]);
  await userEvent.click(painel().getByRole("link", { name: /WhatsApp/ }));

  await userEvent.click(painel().getByRole("button", { name: "Aumentar HF05 de 100 mL" }));

  expect(painel().queryByText(/aberto no WhatsApp/)).toBeNull();
});

test("item que saiu do catálogo é retirado com aviso ao abrir a sacola", async () => {
  const perfumes = catalogo.perfumes.map((p) =>
    p.codigo === "HF22" ? { ...p, esgotado: [30 as const] } : p,
  );
  const fora: Item = { codigo: "HF99", ml: 100, qtd: 1 };
  await abrirCom([{ ...DE_100, qtd: 1 }, { ...DE_30, qtd: 2 }, fora], { ...catalogo, perfumes });

  expect(painel().getAllByRole("listitem")).toHaveLength(1);
  expect(painel().getByText(/HF22 de 30 mL/).textContent).toContain("HF99 de 100 mL");
  await userEvent.click(painel().getByRole("button", { name: "Fechar" }));
  await userEvent.click(botaoDaSacola());
  expect(painel().queryByText(/HF22 de 30 mL/)).toBeNull();
});

test("remover tira a linha e o foco continua no diálogo", async () => {
  await abrirCom([
    { ...DE_100, qtd: 24 },
    { ...DE_30, qtd: 1 },
  ]);

  await userEvent.click(painel().getByRole("button", { name: "Remover HF05 de 100 mL" }));

  expect(painel().getAllByRole("listitem")).toHaveLength(1);
  expect(screen.getByRole("dialog").contains(document.activeElement)).toBe(true);
});

test("foco entra no diálogo e volta ao botão ao fechar com Esc", async () => {
  await abrirCom([]);
  expect(screen.getByRole("dialog").contains(document.activeElement)).toBe(true);
  expect(painel().getByText(/sacola está vazia/)).toBeTruthy();
  expect(painel().queryByRole("link", { name: /WhatsApp/ })).toBeNull();

  await userEvent.keyboard("{Escape}");

  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(botaoDaSacola());
});

describe("na página de atacado", () => {
  function abrirCabecalho(caminho: string, qtd: number) {
    vi.stubGlobal("scrollTo", vi.fn());
    window.history.replaceState(null, "", caminho);
    guardar(qtd ? [{ ...DE_100, qtd }] : []);
    return render(
      <ProvedorDoCatalogo catalogo={catalogo}>
        <Cabecalho />
      </ProvedorDoCatalogo>,
    ).container;
  }
  // 9 unidades de 100 mL: uma linha a R$ 129,90 cada, ou a R$ 59,90
  const DE_VAREJO = /R\$ 1\.169,10/;
  const DE_ATACADO = /R\$ 539,10/;
  const enviar = () => painel().getByRole("link", { name: "Enviar pelo WhatsApp" });

  test("abaixo do mínimo, a linha já tem o preço de atacado e o total espera", async () => {
    abrirCabecalho("/atacado", 9);
    await userEvent.click(botaoDaSacola());

    expect(painel().getAllByText(DE_ATACADO)).toHaveLength(1);
  });

  test("enviar só libera com 10, e diz quantas faltam", async () => {
    abrirCabecalho("/atacado", 9);
    await userEvent.click(botaoDaSacola());
    expect(painel().getByText("9 unidades")).toBeTruthy();
    expect(enviar().getAttribute("aria-disabled")).toBe("true");
    expect(enviar().hasAttribute("href")).toBe(false);
    const motivo = document.getElementById(enviar().getAttribute("aria-describedby")!);
    expect(motivo?.textContent).toBe("Falta 1 para enviar.");

    await userEvent.click(painel().getByRole("button", { name: "Aumentar HF05 de 100 mL" }));

    expect(enviar().getAttribute("href")).toContain("wa.me");
    expect(enviar().hasAttribute("aria-describedby")).toBe(false);
  });

  test("o preço da linha acompanha a troca de página", async () => {
    const cabecalho = abrirCabecalho("/", 9);
    expect(cabecalho.textContent).toMatch(DE_VAREJO);

    await userEvent.click(screen.getByRole("link", { name: "Atacado" }));
    expect(cabecalho.textContent).toMatch(DE_ATACADO);
    expect(cabecalho.textContent).not.toMatch(DE_VAREJO);

    await userEvent.click(screen.getByRole("link", { name: "Cliente" }));
    expect(cabecalho.textContent).toMatch(DE_VAREJO);
  });
});

describe("aviso do que entrou na sacola", () => {
  afterEach(() => vi.useRealTimers());

  function porUma() {
    vi.useFakeTimers();
    render(
      <ProvedorDoCatalogo catalogo={catalogo}>
        <Sacola />
      </ProvedorDoCatalogo>,
    );
    const { result } = renderHook(() => useSacola());
    act(() => result.current.por("HF05", 100, 1));
  }
  const passar = (ms: number) => act(() => vi.advanceTimersByTime(ms));
  const verSacola = () => screen.queryByRole("button", { name: "Ver sacola" });

  test("é um status que some em 6 segundos", () => {
    porUma();
    const regiao = screen.getByRole("status");
    expect(regiao.textContent).toContain("HF05 de 100 mL na sacola.");

    passar(5999);
    expect(verSacola()).toBeTruthy();
    passar(1);

    expect(verSacola()).toBeNull();
    expect(screen.getByRole("status")).toBe(regiao);
  });

  test("não some com o cursor ou o foco nele", () => {
    porUma();
    const aviso = verSacola()!.parentElement!;

    fireEvent.pointerEnter(aviso, { pointerType: "mouse" });
    passar(20000);
    expect(verSacola()).toBeTruthy();
    fireEvent.pointerLeave(aviso, { pointerType: "mouse" });
    act(() => verSacola()!.focus());
    passar(20000);
    expect(verSacola()).toBeTruthy();

    act(() => verSacola()!.blur());
    passar(6000);
    expect(verSacola()).toBeNull();
  });

  test("Ver sacola abre a sacola, e fechar leva o foco ao botão do cabeçalho", () => {
    porUma();

    fireEvent.click(verSacola()!);

    expect(painel().getAllByRole("listitem")).toHaveLength(1);
    expect(verSacola()).toBeNull();
    fireEvent.click(painel().getByRole("button", { name: "Fechar" }));
    expect(document.activeElement).toBe(botaoDaSacola());
  });

  test("some quando a sacola abre pelo cabeçalho", () => {
    porUma();

    fireEvent.click(botaoDaSacola());

    expect(verSacola()).toBeNull();
  });

  test("some se o item sai da sacola", () => {
    porUma();

    act(() => guardar([]));

    expect(verSacola()).toBeNull();
  });
});
