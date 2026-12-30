import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef } from "react";
import { expect, test, vi } from "vitest";
import { useFocoForaDaNevoa } from "./usarFocoForaDaNevoa";

function Pagina({ viva }: { viva: boolean }) {
  const secao = useRef<HTMLElement>(null);
  useFocoForaDaNevoa(secao, viva);
  return (
    <>
      <section ref={secao}>
        <button>Pausar</button>
      </section>
      <section aria-label="Próxima">
        <input aria-label="Buscar" />
      </section>
      <footer>
        <button>Fim</button>
      </footer>
    </>
  );
}

/** Abre a página com a próxima seção a tantas telas do alto. */
function abrir(telas: number, viva = true) {
  render(<Pagina viva={viva} />);
  const proxima = screen.getByRole("region", { name: "Próxima" });
  const busca = screen.getByLabelText("Buscar");
  const top = telas * window.innerHeight;
  vi.spyOn(proxima, "getBoundingClientRect").mockReturnValue({ top } as DOMRect);
  const trazidos: Element[] = [];
  for (const peca of [proxima, busca]) peca.scrollIntoView = () => trazidos.push(peca);
  return { proxima, busca, trazidos };
}

test("o teclado sob a névoa leva a seção ao alto e confere se o campo aparece", async () => {
  const { proxima, busca, trazidos } = abrir(0.35);
  await userEvent.click(screen.getByRole("button", { name: "Pausar" }));
  expect(trazidos).toEqual([]);

  await userEvent.tab();
  expect(document.activeElement).toBe(busca);
  expect(trazidos).toEqual([proxima, busca]);
});

test("o toque não mexe na rolagem", async () => {
  const { busca, trazidos } = abrir(0.35);
  await userEvent.click(busca);
  expect(document.activeElement).toBe(busca);
  expect(trazidos).toEqual([]);
});

test.each([
  ["com a névoa já aberta", 0.08, true],
  ["sem a cena", 0.35, false],
])("%s, o teclado não mexe na rolagem", async (_, telas, viva) => {
  const { busca, trazidos } = abrir(telas, viva);
  await userEvent.tab();
  await userEvent.tab();
  expect(document.activeElement).toBe(busca);
  expect(trazidos).toEqual([]);
});

test("o foco fora da próxima seção não mexe na rolagem", async () => {
  const { trazidos } = abrir(0.35);
  await userEvent.tab({ shift: true });
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Fim" }));
  expect(trazidos).toEqual([]);
});
