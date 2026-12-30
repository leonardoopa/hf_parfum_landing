import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { MENSAGEM_TABELA } from "../../dominio/mensagem";
import type { Item, Ml, Perfume } from "../../dominio/tipos";
import { catalogo } from "../../testes/catalogo";
import "../../testes/dialogo";
import type { Quantidade } from "../../ui/Quantidade";
import { Catalogo } from "../catalogo/Catalogo";
import { ProvedorDoCatalogo } from "../contexto";
import { CHAVE, gravar } from "../sacola/guardado";
import { Atacado } from "./Atacado";

const desenhados = vi.hoisted((): string[] => []);
vi.mock("../../ui/Quantidade", async (original) => {
  const { Quantidade: DeVerdade } = await original<{ Quantidade: typeof Quantidade }>();
  return {
    Quantidade(props: Parameters<typeof Quantidade>[0]) {
      desenhados.push(props.rotulo);
      return <DeVerdade {...props} />;
    },
  };
});

const rede = vi.fn<typeof fetch>();

beforeEach(() => {
  rede.mockReset();
  rede.mockResolvedValue(new Response("{}", { status: 201 }));
  vi.stubGlobal("fetch", rede);
  vi.stubGlobal("scrollTo", vi.fn());
  // o jsdom não rola a página
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => vi.unstubAllGlobals());

const umDe = (codigo: string, ml: Ml, qtd: number): Item => ({ codigo, ml, qtd });

function guardar(itens: Item[]) {
  gravar(localStorage, { itens, enviado: null, rascunho: null });
  window.dispatchEvent(new StorageEvent("storage", { key: CHAVE }));
}

function abrir(itens: Item[] = [], perfumes: Perfume[] = catalogo.perfumes) {
  guardar(itens);
  return render(
    <ProvedorDoCatalogo catalogo={{ ...catalogo, perfumes }}>
      <Atacado />
    </ProvedorDoCatalogo>,
  );
}

const esgotar = (codigo: string, ...esgotado: Ml[]) =>
  catalogo.perfumes.map((p) => (p.codigo === codigo ? { ...p, esgotado } : p));
const codigos = () => screen.getAllByRole("rowheader").map((th) => th.textContent);
const linha = (codigo: string) => screen.getByText(codigo, { selector: "th" }).closest("tr")!;
const nomeDe = (codigo: string) =>
  `${codigo} ${catalogo.perfumes.find((p) => p.codigo === codigo)!.ref}`;
const campo = (codigo: string, ml: Ml) =>
  screen.getByLabelText<HTMLInputElement>(`Quantidade de ${nomeDe(codigo)} de ${ml} mL`);
const resumo = () => within(screen.getByRole("region", { name: "Resumo do pedido" }));
const contagem = () => resumo().getAllByRole("status")[0]!.textContent;
const enviar = () => resumo().getByText<HTMLAnchorElement>("Enviar pedido");
const mensagem = (link: HTMLAnchorElement) => new URL(link.href).searchParams.get("text")!;

async function digitar(codigo: string, ml: Ml, texto: string) {
  await userEvent.clear(campo(codigo, ml));
  await userEvent.type(campo(codigo, ml), texto);
}

test("lista os 52 com quantidade de 100 e 30 mL", () => {
  abrir();

  expect(screen.getAllByRole("columnheader").map((th) => th.textContent)).toEqual([
    "Código",
    "Inspirado em",
    "100 mL",
    "30 mL",
  ]);
  expect(codigos()).toEqual(catalogo.perfumes.map((p) => p.codigo));
  expect(document.querySelectorAll("tbody input")).toHaveLength(104);
  expect(linha("HF05").textContent).toContain("Sauvage Dior");
  expect(campo("HF05", 100).inputMode).toBe("numeric");
});

test("convida a revender", () => {
  abrir();

  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Seja um revendedor.");
  expect(
    screen.getByText(
      "A partir de 10 unidades, temos um preço agressivo para você, com a melhor margem de lucro do mercado.",
    ),
  ).toBeTruthy();
  expect(screen.getByText("R$ 59,90").parentElement!.textContent).toBe(
    "R$ 59,90 cada perfume de 100 mL",
  );
  expect(
    screen.getByText("Misture perfumes e tamanhos. O valor do 30 mL a loja informa no WhatsApp."),
  ).toBeTruthy();
});

test("com 10 unidades o resumo mostra o total, sem esconder o que falta combinar", async () => {
  abrir();
  await digitar("HF05", 100, "9");
  expect(contagem()).not.toContain("R$");

  await digitar("HF22", 30, "1");
  expect(contagem()).toBe("10 unidades R$ 539,10 + 30 mL");

  await digitar("HF22", 30, "0");
  await digitar("HF05", 100, "10");
  expect(contagem()).toBe("10 unidades R$ 599");

  await digitar("HF05", 100, "0");
  await digitar("HF22", 30, "10");
  expect(contagem()).toBe("10 unidades A combinar");
});

test("enviar só libera com 10", async () => {
  abrir();
  await digitar("HF05", 100, "9");
  expect(resumo().getByText("Falta 1 para enviar.")).toBeTruthy();
  expect(enviar().getAttribute("aria-disabled")).toBe("true");
  expect(enviar().hasAttribute("href")).toBe(false);
  const motivo = document.getElementById(enviar().getAttribute("aria-describedby")!);
  expect(motivo?.textContent).toBe("Falta 1 para enviar.");

  await digitar("HF22", 30, "1");

  expect(mensagem(enviar())).toContain("1x HF22, ref. Scandal");
  expect(mensagem(enviar())).toContain("Qual é o valor do 30 mL?");
});

test("quantidade aceita digitação", async () => {
  abrir();

  await digitar("HF05", 100, "24");
  expect(contagem()).toContain("24 unidades");

  await userEvent.clear(campo("HF05", 100));
  await userEvent.tab();
  expect(campo("HF05", 100).value).toBe("0");
  expect(contagem()).toContain("0 unidades");

  await digitar("HF05", 100, "1000");
  expect(campo("HF05", 100).value).toBe("999");
});

test("Tab vai de campo em campo, linha por linha", async () => {
  abrir();
  await userEvent.click(campo("HF05", 100));

  await userEvent.keyboard("2{Tab}3{Tab}4");

  expect(campo("HF05", 100).value).toBe("2");
  expect(campo("HF05", 30).value).toBe("3");
  expect(campo("HF06", 100).value).toBe("4");
});

test("digitar em um campo só redesenha a linha dele", async () => {
  abrir([umDe("HF01", 100, 3)]);
  await userEvent.click(campo("HF05", 100));
  desenhados.length = 0;

  await userEvent.keyboard("24");

  expect(campo("HF05", 100).value).toBe("24");
  expect(new Set(desenhados)).toEqual(
    new Set(["HF05 Sauvage Dior de 100 mL", "HF05 Sauvage Dior de 30 mL"]),
  );
});

test("tabela de preços abre mensagem simples e não registra pedido", async () => {
  abrir([umDe("HF05", 100, 12)]);
  const link = resumo().getByRole<HTMLAnchorElement>("link", { name: /tabela de preços/ });

  expect(link.href).toMatch(/^https:\/\/wa\.me\/5581999030349\?text=/);
  expect(mensagem(link)).toBe(MENSAGEM_TABELA);
  await userEvent.click(link);

  expect(rede).not.toHaveBeenCalled();
});

test("a sacola é a mesma do Cliente", async () => {
  guardar([]);
  const pagina = (tela: React.ReactNode) => (
    <ProvedorDoCatalogo catalogo={catalogo}>{tela}</ProvedorDoCatalogo>
  );
  render(pagina(<Catalogo />));
  await userEvent.click(screen.getByRole("button", { name: /^HF05,.*Escolher tamanho$/ }));
  const folha = within(screen.getByRole("dialog"));
  await userEvent.click(folha.getByRole("button", { name: "Aumentar HF05 de 100 mL" }));
  await userEvent.click(folha.getByRole("button", { name: /Pôr na sacola/ }));
  cleanup();

  render(pagina(<Atacado />));

  expect(campo("HF05", 100).value).toBe("2");
  expect(linha("HF05").className).toBe("escolhido");
  expect(resumo().getByText("Faltam 8 para enviar.")).toBeTruthy();
});

test("esgotado não aceita quantidade", () => {
  abrir([], esgotar("HF05", 30));

  expect(within(linha("HF05")).getByText("Esgotado")).toBeTruthy();
  expect(screen.queryByLabelText(/^Quantidade de HF05 .* 30 mL$/)).toBeNull();
  expect(campo("HF05", 100).disabled).toBe(false);
});

test("o que esgotou depois de entrar na sacola sai da conta, com aviso", () => {
  const vigia = new MutationObserver(() => {});
  vigia.observe(document.body, { childList: true, subtree: true });
  abrir([umDe("HF05", 30, 4), umDe("HF22", 100, 8)], esgotar("HF05", 30));
  const mudaram = vigia.takeRecords().map(({ target }) => (target as Element).role);
  vigia.disconnect();

  expect(screen.getByText(/HF05 de 30 mL/).textContent).toContain("não está mais à venda");
  // leitor de tela só lê o que entra em uma região que já estava na página
  expect(mudaram).toContain("status");
  expect(contagem()).toContain("8 unidades");
});

test("o filtro procura por nome, código e gênero", async () => {
  abrir();

  await userEvent.type(screen.getByRole("searchbox"), "sauvage");
  expect(codigos()).toEqual(["HF05", "HF06"]);

  await userEvent.click(screen.getByRole("button", { name: /^Femininos/ }));
  expect(screen.queryByRole("table")).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: "Limpar busca" }));
  expect(codigos()).toHaveLength(23);
});

test("'Ver só os escolhidos' aparece com quantidade e, na volta, a lista está como estava", async () => {
  abrir();
  expect(screen.queryByRole("button", { name: "Ver só os escolhidos" })).toBeNull();
  await digitar("HF22", 30, "6");
  await digitar("HF05", 100, "2");
  await userEvent.type(screen.getByRole("searchbox"), "invictus");

  await userEvent.click(screen.getByRole("button", { name: "Ver só os escolhidos" }));
  expect(codigos()).toEqual(["HF05", "HF22"]);

  // zerar aqui não faz a linha fugir de quem está digitando
  await digitar("HF05", 100, "0");
  expect(codigos()).toEqual(["HF05", "HF22"]);

  await userEvent.click(screen.getByRole("button", { name: "Ver a lista toda" }));
  expect(codigos()).toEqual(["HF12"]);
  expect(document.activeElement?.textContent).toBe("Ver só os escolhidos");
});

test("voltar à lista com tudo zerado deixa o foco no resumo", async () => {
  abrir([umDe("HF05", 100, 2)]);
  await userEvent.click(screen.getByRole("button", { name: "Ver só os escolhidos" }));
  await digitar("HF05", 100, "0");

  await userEvent.click(screen.getByRole("button", { name: "Ver a lista toda" }));

  expect(screen.queryByRole("button", { name: "Ver só os escolhidos" })).toBeNull();
  expect(document.activeElement).toBe(screen.getByRole("region", { name: "Resumo do pedido" }));
});

test("os escolhidos incluem o que entrou depois por outra aba, e zerar não tira a linha", async () => {
  abrir([umDe("HF05", 100, 2)]);
  await userEvent.click(screen.getByRole("button", { name: "Ver só os escolhidos" }));

  act(() => guardar([umDe("HF05", 100, 2), umDe("HF22", 30, 1)]));
  expect(codigos()).toEqual(["HF05", "HF22"]);

  await digitar("HF22", 30, "0");
  expect(codigos()).toEqual(["HF05", "HF22"]);
});

test("a tabela diz seus papéis, porque o Safari os perde quando o CSS muda o display", () => {
  abrir();

  const papeis = (seletor: string) =>
    new Set([...document.querySelectorAll(seletor)].map((el) => el.getAttribute("role")));
  expect(papeis("table")).toEqual(new Set(["table"]));
  expect(papeis("thead, tbody")).toEqual(new Set(["rowgroup"]));
  expect(papeis("tr")).toEqual(new Set(["row"]));
  expect(papeis("thead th")).toEqual(new Set(["columnheader"]));
  expect(papeis("tbody th")).toEqual(new Set(["rowheader"]));
  expect(papeis("td")).toEqual(new Set(["cell"]));
});

test("depois de enviar, avisa o código do pedido e deixa esvaziar", async () => {
  abrir([umDe("HF05", 100, 10)]);
  await userEvent.click(screen.getByRole("button", { name: "Ver só os escolhidos" }));

  await userEvent.click(enviar());

  expect(rede).toHaveBeenCalledTimes(1);
  const registro = JSON.parse(String(rede.mock.calls[0]![1]?.body));
  expect(registro).toMatchObject({ total: 59900, itens: [umDe("HF05", 100, 10)] });
  expect(screen.getByText(`Pedido ${registro.codigo} aberto no WhatsApp`)).toBeTruthy();

  await userEvent.click(screen.getByRole("button", { name: "Esvaziar sacola" }));

  expect(codigos()).toHaveLength(52);
  expect(campo("HF05", 100).value).toBe("0");
  expect(screen.queryByText(/aberto no WhatsApp/)).toBeNull();
  expect(document.activeElement).toBe(screen.getByRole("region", { name: "Resumo do pedido" }));
});
