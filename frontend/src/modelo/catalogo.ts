import type { Catalogo } from "./tipos";

export async function lerCatalogo(): Promise<Catalogo> {
  const embutido = document.getElementById("dados")?.textContent;
  if (embutido) return JSON.parse(embutido) as Catalogo;
  const resposta = await fetch("/api/catalogo");
  if (!resposta.ok) throw new Error(`Catálogo indisponível: ${resposta.status}`);
  return (await resposta.json()) as Catalogo;
}
