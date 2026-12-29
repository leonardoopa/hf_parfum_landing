import { useEffect, useRef, useState, type MouseEvent } from "react";
import { tipoDe, unidades } from "../../dominio/sacola";
import { plural } from "../../dominio/texto";
import type { Item } from "../../dominio/tipos";
import { Botao } from "../../ui/Botao";
import { useCatalogo } from "../contexto";
import { ItemDaSacola } from "./ItemDaSacola";
import { useSacola } from "./loja";
import { ResumoDaSacola } from "./ResumoDaSacola";
import "./Sacola.css";

const emLista = new Intl.ListFormat("pt-BR");

function avisoDeRetirados(itens: Item[]): string {
  const nomes = emLista.format(itens.map(({ codigo, ml }) => `${codigo} de ${ml} mL`));
  const [saiu, esta] = [
    plural(itens.length, "Saiu", "Saíram"),
    plural(itens.length, "está", "estão"),
  ];
  return `${saiu} da sacola, porque não ${esta} mais à venda: ${nomes}.`;
}

/** Botão do cabeçalho e o painel que ele abre. */
export function Sacola() {
  const catalogo = useCatalogo();
  const { itens, conferir } = useSacola();
  const [retirados, setRetirados] = useState<Item[]>([]);
  const painel = useRef<HTMLDialogElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const soma = unidades(itens);
  const atacado = tipoDe(itens, catalogo.minimo_atacado) === "atacado";

  const abrir = (evento: MouseEvent<HTMLButtonElement>) => {
    botao.current = evento.currentTarget;
    setRetirados(conferir(catalogo));
    painel.current?.showModal();
  };

  // a linha removida leva junto o controle que tinha o foco
  useEffect(() => {
    if (painel.current?.open && document.activeElement === document.body) titulo.current?.focus();
  }, [itens.length]);

  return (
    <>
      <Botao variante="contorno" className="sacola-abrir" aria-haspopup="dialog" onClick={abrir}>
        Sacola <span className="sacola-contador">{soma}</span>{" "}
        <span className="vh">{plural(soma, "unidade", "unidades")}</span>
      </Botao>
      <dialog
        ref={painel}
        className="sacola"
        aria-labelledby="sacola-titulo"
        closedby="any"
        onClose={() => botao.current?.focus()}
      >
        <div className="sacola-topo">
          <h2 id="sacola-titulo" ref={titulo} tabIndex={-1}>
            Sacola
          </h2>
          <Botao variante="contorno" onClick={() => painel.current?.close()}>
            Fechar
          </Botao>
        </div>
        <div className="sacola-conteudo">
          <div role="status">
            {retirados.length > 0 && (
              <p className="sacola-retirados">{avisoDeRetirados(retirados)}</p>
            )}
          </div>
          {soma === 0 && <p>Sua sacola está vazia. Escolha um perfume na lista.</p>}
          <ul>
            {itens.map((item) => (
              <ItemDaSacola key={`${item.codigo}-${item.ml}`} item={item} atacado={atacado} />
            ))}
          </ul>
        </div>
        {soma > 0 && <ResumoDaSacola />}
      </dialog>
    </>
  );
}
