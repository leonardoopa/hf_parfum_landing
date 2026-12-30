import { plural } from "../../../modelo/texto";
import { Botao } from "../../../visao/Botao";
import { BotaoFechar } from "../../../visao/BotaoFechar";
import { IconeSacola } from "../../../visao/Icones";
import { ABRIDOR_DA_SACOLA, usePainelDaSacola } from "../../controle/painelDaSacola";
import { AvisoDaSacola } from "./AvisoDaSacola";
import { ItemDaSacola } from "./ItemDaSacola";
import { ResumoDaSacola } from "./ResumoDaSacola";
import { Retirados } from "./Retirados";
import "./Sacola.css";

/** Botão do cabeçalho e o painel que ele abre. */
export function Sacola() {
  const { painel, titulo, itens, soma, retirados, tabela, soAtacado, ...acoes } =
    usePainelDaSacola();
  const { abrir, fechar, verPerfumes, devolverFoco } = acoes;
  return (
    <>
      <Botao
        id={ABRIDOR_DA_SACOLA}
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
        onClose={devolverFoco}
      >
        <div className="sacola-topo">
          <h2 id="sacola-titulo" ref={titulo} tabIndex={-1}>
            Sacola
          </h2>
          <BotaoFechar aoFechar={fechar} />
        </div>
        <div className="sacola-conteudo">
          <Retirados itens={retirados} />
          {soma === 0 && (
            <div className="sacola-vazia">
              <p>Sua sacola está vazia.</p>
              <Botao variante="contorno" onClick={verPerfumes}>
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
