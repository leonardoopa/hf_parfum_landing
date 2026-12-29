import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, test, vi } from "vitest";
import { Botao } from "./Botao";
import { Logo } from "./Logo";
import { Quantidade } from "./Quantidade";

test("Logo tem nome acessível e segue a cor do texto", () => {
  render(<Logo variante="completa" />);

  const logo = screen.getByRole("img", { name: "HF Parfum" });
  expect(logo.innerHTML).toContain('fill="currentColor"');
});

test("Botao sem href é um link desabilitado, alcançável pelo teclado e sem ação", async () => {
  const aoClicar = vi.fn();
  render(
    <Botao href={undefined} onClick={aoClicar}>
      Enviar
    </Botao>,
  );

  await userEvent.tab();
  const link = screen.getByRole("link", { name: "Enviar" });
  expect(document.activeElement).toBe(link);
  expect(link.getAttribute("aria-disabled")).toBe("true");
  expect(link.hasAttribute("href")).toBe(false);
  await userEvent.click(link);
  expect(aoClicar).not.toHaveBeenCalled();
});

test("Botao é botão, ou link quando recebe href", () => {
  render(
    <>
      <Botao>Fechar</Botao>
      <Botao href="/atacado">Atacado</Botao>
      <Botao href={undefined} aria-disabled>
        Enviar
      </Botao>
    </>,
  );

  expect(screen.getByRole("button", { name: "Fechar" }).getAttribute("type")).toBe("button");
  expect(screen.getByRole("link", { name: "Atacado" })).toBeTruthy();
  expect(screen.getByText("Enviar").getAttribute("aria-disabled")).toBe("true");
});

function Controlada({ aoMudar }: { aoMudar: (n: number) => void }) {
  const [valor, setValor] = useState(0);
  return (
    <Quantidade
      rotulo="HF05 100 mL"
      valor={valor}
      aoMudar={(n) => {
        setValor(n);
        aoMudar(n);
      }}
    />
  );
}

test("Quantidade soma, subtrai e aceita digitação de 0 a 999", async () => {
  const aoMudar = vi.fn();
  render(<Controlada aoMudar={aoMudar} />);
  const campo = screen.getByRole<HTMLInputElement>("textbox", { name: /HF05 100 mL/ });
  const menos = screen.getByRole<HTMLButtonElement>("button", { name: "Diminuir HF05 100 mL" });
  expect(menos.disabled).toBe(true);

  await userEvent.click(screen.getByRole("button", { name: "Aumentar HF05 100 mL" }));
  expect(campo.value).toBe("1");
  await userEvent.click(menos);
  expect(campo.value).toBe("0");

  await userEvent.clear(campo);
  await userEvent.type(campo, "24");
  expect(aoMudar).toHaveBeenLastCalledWith(24);
  await userEvent.clear(campo);
  await userEvent.tab();
  expect(campo.value).toBe("0");
  await userEvent.type(campo, "1000x");
  expect(campo.value).toBe("999");
});

test("com tabSoNoCampo, Tab vai de um campo ao outro", async () => {
  render(
    <>
      <Quantidade rotulo="HF05 100 mL" valor={1} aoMudar={vi.fn()} tabSoNoCampo />
      <Quantidade rotulo="HF05 30 mL" valor={1} aoMudar={vi.fn()} tabSoNoCampo />
    </>,
  );

  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByLabelText("Quantidade de HF05 100 mL"));
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByLabelText("Quantidade de HF05 30 mL"));
});

test.each([
  ["2,0", 2],
  ["1,5", 1],
  ["1.000", 1],
  ["1e3", 1],
  ["24 un", 24],
  [" 24", 24],
])("colar %j vale %i", async (texto, esperado) => {
  const aoMudar = vi.fn();
  render(<Controlada aoMudar={aoMudar} />);
  const campo = screen.getByRole<HTMLInputElement>("textbox");

  await userEvent.click(campo);
  await userEvent.paste(texto);
  expect(aoMudar).toHaveBeenLastCalledWith(esperado);
  await userEvent.tab();

  expect(campo.value).toBe(String(esperado));
});

test("digitar 2,0 tecla por tecla também vale 2", async () => {
  const aoMudar = vi.fn();
  render(<Controlada aoMudar={aoMudar} />);

  await userEvent.type(screen.getByRole("textbox"), "2,0", {
    initialSelectionStart: 0,
    initialSelectionEnd: 1,
  });

  expect(aoMudar).toHaveBeenLastCalledWith(2);
  expect(aoMudar).not.toHaveBeenCalledWith(20);
});
