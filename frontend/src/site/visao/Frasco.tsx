import branco from "../../assets/frasco-branco.webp";
import brancoPequeno from "../../assets/frasco-branco-p.webp";
import preto from "../../assets/frasco-preto.webp";
import pretoPequeno from "../../assets/frasco-preto-p.webp";
import type { Genero } from "../../modelo/tipos";

const IMAGENS = {
  m: { pequena: pretoPequeno, grande: preto },
  f: { pequena: brancoPequeno, grande: branco },
};

type Props = {
  genero: Genero;
  /** Largura em que o frasco aparece, no formato do atributo `sizes`. */
  largura: string;
  className?: string;
};

/** Frasco HF: rótulo preto nos masculinos, branco nos femininos. O nome fica no texto ao lado. */
export function Frasco({ genero, largura, className }: Props) {
  const { pequena, grande } = IMAGENS[genero];
  return (
    <img
      className={className}
      src={pequena}
      srcSet={`${pequena} 384w, ${grande} 720w`}
      sizes={largura}
      width={384}
      height={640}
      alt=""
      loading="lazy"
      decoding="async"
    />
  );
}
