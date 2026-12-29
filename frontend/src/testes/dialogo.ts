// O jsdom não implementa showModal nem close. Aqui só o que o navegador garante:
// abrir leva o foco ao primeiro elemento focável, e Esc fecha avisando com "close".
const FOCAVEIS = "button:enabled, a[href], input:enabled, [tabindex]";

function fechar(this: HTMLDialogElement) {
  if (!this.open) return;
  this.open = false;
  this.dispatchEvent(new Event("close"));
}

function abrir(this: HTMLDialogElement) {
  this.open = true;
  this.querySelector<HTMLElement>(FOCAVEIS)?.focus();
  const aoTeclar = (evento: KeyboardEvent) => {
    if (evento.key === "Escape") this.close();
  };
  document.addEventListener("keydown", aoTeclar);
  this.addEventListener("close", () => document.removeEventListener("keydown", aoTeclar), {
    once: true,
  });
}

Object.assign(HTMLDialogElement.prototype, { showModal: abrir, close: fechar });
