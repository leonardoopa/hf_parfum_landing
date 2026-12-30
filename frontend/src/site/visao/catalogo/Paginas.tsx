import type { MouseEvent, ReactNode } from "react";
import { IconeSeta } from "../../../visao/Icones";
import { doNavegador } from "../../../controle/clique";
import "./Paginas.css";
import { enderecoDaPagina } from "../../controle/usarPagina";

type Props = { pagina: number; total: number; aoMudar: (pagina: number) => void };

export function Paginas({ pagina, total, aoMudar }: Props) {
  if (total <= 1) return null;
  const link = (destino: number) => ({
    href: enderecoDaPagina(destino),
    onClick(evento: MouseEvent) {
      if (doNavegador(evento)) return;
      evento.preventDefault();
      aoMudar(destino);
    },
  });
  // na ponta, a palavra continua no lugar, sem ser link, para os números não andarem
  const vizinha = (classe: string, conteudo: ReactNode, destino: number) =>
    destino < 1 || destino > total ? (
      <span className={classe} aria-hidden="true">
        {conteudo}
      </span>
    ) : (
      <a className={classe} {...link(destino)}>
        {conteudo}
      </a>
    );
  return (
    <nav className="paginas" aria-label="Páginas do catálogo">
      {vizinha(
        "paginas-anterior",
        <>
          <IconeSeta para="esquerda" /> Anterior
        </>,
        pagina - 1,
      )}
      <ul>
        {Array.from({ length: total }, (_, indice) => indice + 1).map((numero) => (
          <li key={numero}>
            <a
              {...link(numero)}
              aria-label={`Página ${numero}`}
              aria-current={numero === pagina ? "page" : undefined}
            >
              {numero}
            </a>
          </li>
        ))}
      </ul>
      {vizinha(
        "paginas-proxima",
        <>
          Próxima <IconeSeta para="direita" />
        </>,
        pagina + 1,
      )}
    </nav>
  );
}
