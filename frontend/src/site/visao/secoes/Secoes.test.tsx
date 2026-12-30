import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { mensagemDoPedido } from "../../../modelo/mensagem";
import type { Catalogo } from "../../../modelo/tipos";
import { catalogo } from "../../../testes/catalogo";
import { ObservadorFalso, simularTela } from "../../../testes/telaSimulada";
import { ProvedorDoCatalogo } from "../../controle/contexto";
import { ALoja } from "./ALoja";
import { ChamadaAtacado } from "./ChamadaAtacado";
import { Rodape } from "../Rodape";
import { ComoFunciona } from "./ComoFunciona";
import { Duvidas } from "./Duvidas";

beforeEach(() => vi.stubGlobal("IntersectionObserver", ObservadorFalso));
afterEach(() => vi.unstubAllGlobals());

const mostrar = (secao: ReactNode, dados: Catalogo = catalogo) =>
  render(<ProvedorDoCatalogo catalogo={dados}>{secao}</ProvedorDoCatalogo>);

const passos = () => within(screen.getByRole("list")).getAllByRole("listitem");
const telas = () => screen.getAllByRole("img", { name: /^Exemplo/ });

test("três passos em lista, todos no HTML", () => {
  simularTela({ altura: 900 });
  mostrar(<ComoFunciona />);

  const [procurar, escolher, enviar, ...outros] = passos();

  expect(procurar!.textContent).toContain("Procure pelo nome que você conhece.");
  expect(escolher!.textContent).toContain("Escolha o tamanho e a quantidade.");
  expect(enviar!.textContent).toContain("Envie o pedido pronto.");
  expect(outros).toEqual([]);
  expect(telas()).toHaveLength(3);
});

test("as telas do celular seguem as regras de verdade", () => {
  mostrar(<ComoFunciona />);

  const [busca, sacola, conversa] = telas();

  expect(busca!.textContent).toContain("sauvage");
  expect(busca!.textContent).toContain("HF05");
  expect(sacola!.textContent).toContain("R$ 309,70");
  expect(sacola!.textContent).toContain("Faltam 7");
  const pedido = [
    { codigo: "HF05", ml: 100 as const, qtd: 2 },
    { codigo: "HF22", ml: 30 as const, qtd: 1 },
  ];
  const mensagem = mensagemDoPedido(pedido, catalogo, "K7P2");
  expect(conversa!.textContent).toContain(mensagem.replaceAll("*", ""));
  expect(conversa!.querySelector(".tela-mensagem b")!.textContent).toBe("100 mL");
});

test("o exemplo continua de pé quando o dono oculta os perfumes dele", () => {
  const perfumes = catalogo.perfumes.filter(({ codigo }) => !["HF05", "HF22"].includes(codigo));
  mostrar(<ComoFunciona />, { ...catalogo, perfumes });

  const [busca, , conversa] = telas();

  expect(busca!.textContent).toContain("one million");
  expect(busca!.textContent).toContain("HF01");
  expect(conversa!.textContent).toContain("2x HF01, ref. One Million");
});

const linkDe = (name: string | RegExp) => screen.getByRole<HTMLAnchorElement>("link", { name });

test("a chamada convida a revender, com o preço, e leva a /atacado", async () => {
  vi.stubGlobal("scrollTo", vi.fn());
  mostrar(<ChamadaAtacado />, { ...catalogo, minimo_atacado: 12 });
  expect(screen.getByRole("heading", { name: "Seja um revendedor." })).toBeTruthy();
  const texto = screen.getByRole("region").textContent;
  expect(texto).toContain("A partir de 12 unidades, temos um preço agressivo para você.");
  expect(texto).toContain("A melhor margem de lucro do mercado.");
  expect(texto).toContain("R$ 59,90 frasco de 100 mL");
  expect(texto).toContain("R$ 34,90 frasco de 30 mL");

  await userEvent.click(linkDe("Quero revender"));

  expect(window.location.pathname).toBe("/atacado");
  window.history.replaceState(null, "", "/");
});

test("a loja traz os fatos em lista e os dois contatos", () => {
  mostrar(<ALoja />);

  const regiao = screen.getByRole("region");
  expect(regiao.id).toBe("a-loja");
  expect(regiao.textContent).toContain("+50 mil clientes atendidos");
  const termos = screen.getAllByRole("term").map((dt) => dt.textContent);
  expect(termos).toEqual(["Perfumes", "Varejo e atacado", "Entrega", "Eventos"]);
  expect(regiao.textContent).toContain("com 100 mL ou 30 mL.");
  expect(regiao.textContent).toContain("Envio para todo o Brasil.");
  expect(regiao.textContent).toContain("Hairnor 2026");
  const whatsapp = linkDe("WhatsApp (81) 99903-0349 (abre em outra aba)");
  expect(whatsapp.href).toMatch(/^https:\/\/wa\.me\/5581999030349\?text=/);
  const instagram = linkDe("Instagram @hfparfum_1 (abre em outra aba)");
  expect(instagram.href).toBe("https://www.instagram.com/hfparfum_1/");
  expect(instagram.rel).toContain("noopener");
});

const destinos = () =>
  within(screen.getByRole("navigation", { name: "Seções do site" }))
    .getAllByRole("link")
    .map((link) => [link.textContent, link.getAttribute("href")]);

test.each([
  ["/", ""],
  ["/atacado", "/"],
])("em %s o rodapé leva às seções e traz contatos e aviso", (caminho, base) => {
  window.history.replaceState(null, "", caminho);
  mostrar(<Rodape />);

  expect(destinos()).toEqual([
    ["Perfumes", `${base}#perfumes`],
    ["Como funciona", `${base}#como-funciona`],
    ["Atacado", "/atacado"],
    ["A loja", `${base}#a-loja`],
    ["Dúvidas", `${base}#duvidas`],
  ]);
  const texto = screen.getByRole("contentinfo").textContent;
  expect(texto).toContain("Envio para todo o Brasil.");
  expect(texto).toContain(
    "Perfumes inspirados. A HF Parfum não tem vínculo com as marcas citadas: nomes e fotos delas servem só como referência de cheiro.",
  );
  expect(linkDe(/^WhatsApp/)).toBeTruthy();
  expect(linkDe(/^Instagram/)).toBeTruthy();
  window.history.replaceState(null, "", "/");
});

test("dúvidas usam os preços e o mínimo do catálogo", () => {
  mostrar(<Duvidas />, {
    ...catalogo,
    minimo_atacado: 12,
    precos: { 100: 13000, 30: 5550 },
  });

  // o espaço que não quebra a linha conta como espaço
  const resposta = (pergunta: string) =>
    screen.getByText(pergunta).closest("details")!.textContent.replace(/\s/g, " ");
  const precos = resposta("Quais são os tamanhos e os preços?");
  expect(precos).toContain("100 mL por R$ 130");
  expect(precos).toContain("30 mL por R$ 55,50");
  const atacado = resposta("Como eu viro revendedor?");
  expect(atacado).toContain("A partir de 12 unidades");
  expect(atacado).toContain("100 mL por R$ 59,90 e 30 mL por R$ 34,90.");
});

// Enter e espaço num summary viram clique no navegador; o jsdom só faz a parte do clique
test("dúvidas abrem por teclado, com details e summary", async () => {
  mostrar(<Duvidas />);
  const pergunta = screen.getByText("O que é um perfume inspirado?");
  const duvida = pergunta.closest("details")!;
  expect(duvida.firstElementChild!.tagName).toBe("SUMMARY");
  expect(duvida.open).toBe(false);

  await userEvent.click(pergunta);

  expect(duvida.open).toBe(true);
});
