import { act, renderHook } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { catalogo } from "../../testes/catalogo";
import { criarLoja, useSacola } from "./loja";

const CHAVE = "hf:sacola";
const { precos } = catalogo;

function armazemQueFalha(): Storage {
  const falhar = () => {
    throw new DOMException("bloqueado", "SecurityError");
  };
  return {
    length: 0,
    clear: falhar,
    getItem: falhar,
    key: falhar,
    removeItem: falhar,
    setItem: falhar,
  };
}

const comConteudo = (conteudo: string) => {
  localStorage.setItem(CHAVE, conteudo);
  return localStorage;
};

describe("armazenamento ruim", () => {
  test.each([
    ["JSON corrompido", () => comConteudo("{nada")],
    ["versão antiga", () => comConteudo('{"HF05-100":2}')],
    ["itens inválidos", () => comConteudo('{"versao":1,"itens":[{"codigo":5}],"enviado":null}')],
    ["null", () => comConteudo("null")],
    ["armazenamento que lança erro", armazemQueFalha],
  ])("sacola com %s abre vazia e funciona", (_, armazem) => {
    const loja = criarLoja(armazem());

    expect(loja.estado().itens).toEqual([]);
    loja.mudar("HF05", 100, 1);
    expect(loja.estado().itens).toEqual([{ codigo: "HF05", ml: 100, qtd: 1 }]);
  });
});

test("fica salva no aparelho", () => {
  criarLoja().definir("HF05", 100, 3);

  expect(criarLoja().estado().itens).toEqual([{ codigo: "HF05", ml: 100, qtd: 3 }]);
});

test("duas abas ficam iguais", () => {
  const [uma, outra] = [criarLoja(), criarLoja()];
  let avisos = 0;
  outra.assinar(() => avisos++);

  uma.mudar("HF05", 100, 2);
  window.dispatchEvent(new StorageEvent("storage", { key: CHAVE }));

  expect(outra.estado()).toEqual(uma.estado());
  const pedido = outra.pedidoAtual(precos);
  window.dispatchEvent(new StorageEvent("storage", { key: CHAVE }));
  expect(uma.pedidoAtual(precos)).toEqual(pedido);
  expect(avisos).toBeGreaterThan(0);
});

/** Armazenamento de uma aba: cada escrita vira um evento na fila, entregue depois. */
function armazemDeAba(eventos: StorageEvent[]): Storage {
  return {
    length: 0,
    clear: () => localStorage.clear(),
    key: () => null,
    removeItem: (chave) => localStorage.removeItem(chave),
    getItem: (chave) => localStorage.getItem(chave),
    setItem(chave, valor) {
      localStorage.setItem(chave, valor);
      eventos.push(new StorageEvent("storage", { key: chave }));
    },
  };
}

test("duas abas com preços diferentes sossegam", () => {
  const eventos: StorageEvent[] = [];
  const abas = [precos, { ...precos, 100: 13000 }].map((tabela) => {
    const loja = criarLoja(armazemDeAba(eventos));
    // o que a tela faz: a cada aviso, renderiza e pede o pedido atual
    loja.assinar(() => loja.pedidoAtual(tabela));
    return loja;
  });

  abas[0]!.mudar("HF05", 100, 1);
  let entregues = 0;
  while (eventos.length && entregues < 20) {
    window.dispatchEvent(eventos.shift()!);
    entregues++;
  }

  expect(eventos).toHaveLength(0);
  expect(entregues).toBeLessThan(5);
  expect(abas[1]!.estado()).toEqual(abas[0]!.estado());
});

test("evento que não muda a sacola mantém o mesmo estado", () => {
  const loja = criarLoja();
  loja.mudar("HF05", 100, 1);
  const antes = loja.estado();

  window.dispatchEvent(new StorageEvent("storage", { key: CHAVE }));

  expect(loja.estado()).toBe(antes);
});

test("pedidoAtual repete o código sem avisar ninguém, mesmo ao reabrir", () => {
  const loja = criarLoja();
  loja.mudar("HF05", 100, 1);
  let avisos = 0;
  loja.assinar(() => avisos++);

  const pedido = loja.pedidoAtual(precos);

  expect(loja.pedidoAtual(precos)).toBe(pedido);
  expect(criarLoja().pedidoAtual(precos)).toEqual(pedido);
  expect(avisos).toBe(0);
});

test("o pedido enviado volta quando a sacola volta a ser a mesma", () => {
  const loja = criarLoja();
  loja.mudar("HF05", 100, 1);
  loja.marcarEnviado(loja.pedidoAtual(precos), Date.now());
  const enviado = loja.estado().enviado;

  loja.mudar("HF05", 100, 1);
  expect(loja.pedidoAtual(precos).id).not.toBe(enviado?.id);
  loja.mudar("HF05", 100, -1);

  expect(loja.pedidoAtual(precos)).toEqual(enviado);
});

test("enviar de novo não renova o prazo do primeiro envio", () => {
  const loja = criarLoja();
  loja.mudar("HF05", 100, 1);
  loja.marcarEnviado(loja.pedidoAtual(precos), 1000);
  loja.marcarEnviado(loja.estado().enviado!, 5000);

  expect(loja.estado().enviado?.enviadoEm).toBe(1000);
});

test("passadas 24 h do envio, a mesma sacola é outro pedido", () => {
  const loja = criarLoja();
  loja.mudar("HF05", 100, 1);
  const primeiro = loja.pedidoAtual(precos, 0);
  loja.marcarEnviado(primeiro, 0);

  expect(loja.pedidoAtual(precos, 24 * 60 * 60 * 1000).id).not.toBe(primeiro.id);
});

test("conferir devolve e retira o que não vende mais; esvaziar zera", () => {
  const loja = criarLoja();
  loja.mudar("HF99", 100, 1);
  loja.mudar("HF05", 100, 1);

  expect(loja.conferir(catalogo)).toEqual([{ codigo: "HF99", ml: 100, qtd: 1 }]);
  expect(loja.estado().itens).toHaveLength(1);
  loja.esvaziar();
  expect(loja.estado().itens).toEqual([]);
});

test("useSacola é uma só para a página e atualiza quem usa", () => {
  const { result } = renderHook(() => [useSacola(), useSacola()] as const);

  act(() => result.current[0].mudar("HF05", 100, 2));

  expect(result.current[1].itens).toEqual([{ codigo: "HF05", ml: 100, qtd: 2 }]);
});
