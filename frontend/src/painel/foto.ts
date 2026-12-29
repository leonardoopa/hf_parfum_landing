const FORMATOS = ["image/jpeg", "image/png", "image/webp"];
const MAIOR_TAMANHO = 8 * 1024 * 1024;

export const TIPOS_ACEITOS = FORMATOS.join(",");

/** A foto escolhida, a ordem de tirar a atual, ou nulo para deixar como está. */
export type Foto = File | "tirar" | null;

/** O mesmo que o servidor recusa, dito antes de enviar. */
export function problemaDaFoto({ type, size }: File): string | null {
  if (!FORMATOS.includes(type)) return "Envie uma foto em JPEG, PNG ou WebP.";
  return size > MAIOR_TAMANHO ? "Esta foto é grande demais. O máximo é 8 MB." : null;
}
