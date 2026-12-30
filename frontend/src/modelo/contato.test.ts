import { expect, test } from "vitest";
import { CLIENTES_ATENDIDOS, INSTAGRAM, telefone } from "./contato";

test("telefone formatado, e o desconhecido sai com o + na frente", () => {
  expect(telefone("5581999030349")).toBe("(81) 99903-0349");
  expect(telefone("558133334444")).toBe("(81) 3333-4444");
  expect(telefone("351912345678")).toBe("+351912345678");
});

test("Instagram e clientes atendidos", () => {
  expect(INSTAGRAM.link).toBe("https://www.instagram.com/hfparfum_1/");
  expect(INSTAGRAM.usuario).toBe("@hfparfum_1");
  expect(CLIENTES_ATENDIDOS).toBe("+50 mil clientes atendidos");
});
