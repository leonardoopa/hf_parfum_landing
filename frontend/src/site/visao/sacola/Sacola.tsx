import { useEffect, useRef, useState } from "react";
import { tabelaDe, unidades } from "../../../modelo/sacola";
import { plural } from "../../../modelo/texto";
import type { Item } from "../../../modelo/tipos";
import { Botao } from "../../../visao/Botao";
import { BotaoFechar } from "../../../visao/BotaoFechar";
import { IconeSacola } from "../../../visao/Icones";
import { useCatalogo } from "../../controle/contexto";
import { useRota } from "../../controle/rota";
import { AvisoDaSacola } from "./AvisoDaSacola";
import { ItemDaSacola } from "./ItemDaSacola";
import { useSacola } from "../../modelo/loja";
import { ResumoDaSacola } from "./ResumoDaSacola";
import { Retirados } from "./Retirados";
import "./Sacola.css";

const ABRIDOR = "abrir-sacola";

/** Botão do cabeçalho e o painel que ele abre. */
export function Sacola() {
  const catalogo = useCatalogo();
  const { itens, conferir, esquecerPosto } = useSacola();
  const [retirados, setRetirados] = useState<Item[]>([]);
  const painel = useRef<HTMLDialogElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const soma = unidades(itens);
  const soAtacado = useRota() === "atacado";
  const tabela = soAtacado ? catalogo.precos_atacado : tabelaDe(itens, catalogo);

  const abrir = () => {
    esquecerPosto();
    setRetirados(conferir(catalogo));
    painel.current?.showModal();
  };
  // no atacado a lista já está atrás da sacola
  const escolher = () => {
    painel.current?.close();
    document.getElementById("perfumes")?.scrollIntoView();
  };

  // a linha removida leva junto o controle que tinha o foco
  useEffect(() => {
    if (painel.current?.open && document.activeElement === document.body) titulo.current?.focus();
  }, [itens.length]);

  return (
    <>
      <Botao
        id={ABRIDOR}
        variante="contorno"
        className="sacola-abrir"
        aria-haspopup="dialog"
        onClick={abrir}
      >
        <IconeSacola />
        <span className="sacola-palavra">Sacola</span>{" "}
        <span className={soma > 0 ? "sacola-contador sacola-contador-cheio" : "sacola-contador"}>
          {soma}
        </span>{" "}
        <span className="vh">{plural(soma, "unidade", "unidades")}</span>
      </Botao>
      <AvisoDaSacola aoVer={abrir} />
      <dialog
        ref={painel}
        className="sacola"
        aria-labelledby="sacola-titulo"
        closedby="any"
        // quem abriu pode ter sido o aviso, que já sumiu: o foco vai ao botão do cabeçalho
        onClose={() => document.getElementById(ABRIDOR)?.focus()}
      >
        <div className="sacola-topo">
          <h2 id="sacola-titulo" ref={titulo} tabIndex={-1}>
            Sacola
          </h2>
          <BotaoFechar aoFechar={() => painel.current?.close()} />
        </div>
        <div className="sacola-conteudo">
          <Retirados itens={retirados} />
          {soma === 0 && (
            <div className="sacola-vazia">
              <p>Sua sacola está vazia.</p>
              <Botao variante="contorno" onClick={escolher}>
                Escolher perfumes
              </Botao>
            </div>
          )}
          <ul>
            {itens.map((item) => (
              <ItemDaSacola key={`${item.codigo}-${item.ml}`} item={item} tabela={tabela} />
            ))}
          </ul>
        </div>
        {soma > 0 && <ResumoDaSacola soAtacado={soAtacado} />}
      </dialog>
    </>
  );
}
