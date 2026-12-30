import { act, renderHook } from "@testing-library/react";
import { expect, test } from "vitest";
import { useSacola } from "./sacola";

test("useSacola é uma só para a página e atualiza quem usa", () => {
  const { result } = renderHook(() => [useSacola(), useSacola()] as const);

  act(() => result.current[0].mudar("HF05", 100, 2));

  expect(result.current[1].itens).toEqual([{ codigo: "HF05", ml: 100, qtd: 2 }]);
});
