import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { filtrar } from "../../dominio/busca";
import * as sacola from "../../dominio/sacola";
import { Filtros, type Filtro } from "../catalogo/Filtros";
import { SemResultado } from "../catalogo/SemResultado";
import { useCatalogo } from "../contexto";
import { useSacola } from "../sacola/loja";
import { Retirados } from "../sacola/Retirados";
import "./Atacado.css";
import { ResumoDoPedido } from "./ResumoDoPedido";
import { TabelaDePedido } from "./TabelaDePedido";

export function Atacado() {
  const catalogo = useCatalogo();
  const { perfumes, minimo_atacado: minimo } = catalogo;
  const { itens, conferir, esvaziar } = useSacola();
  const [retirados] = useState(() => sacola.conferir(itens, catalogo).retirados);
  const [filtro, setFiltro] = useState<Filtro>({ texto: "", genero: null });
  // guarda os códigos, e não um sim ou não: zerar uma linha não pode tirá-la de baixo do dedo
  const [escolhidos, setEscolhidos] = useState<string[] | null>(null);
  const lista = useRef<HTMLDivElement>(null);
  const voltarPara = useRef(0);

  useEffect(() => void conferir(catalogo), [conferir, catalogo]);

  const verEscolhidos = () => {
    voltarPara.current = window.scrollY;
    flushSync(() => setEscolhidos(itens.map(({ codigo }) => codigo)));
    const topo = lista.current?.getBoundingClientRect().top ?? 0;
    if (topo < 0) lista.current?.scrollIntoView({ behavior: "instant" });
  };
  const verTodos = () => {
    flushSync(() => setEscolhidos(null));
    window.scrollTo({ top: voltarPara.current, behavior: "instant" });
  };
  const esvaziarTudo = () => {
    esvaziar();
    setEscolhidos(null);
  };

  const visiveis = escolhidos
    ? perfumes.filter(({ codigo }) => escolhidos.includes(codigo))
    : filtrar(perfumes, filtro);

  return (
    <div className="largura atacado">
      <header className="atacado-topo">
        <h1>Atacado a partir de {minimo} unidades.</h1>
        <p>
          Misture perfumes e tamanhos como quiser: o preço de atacado é melhor, e a loja informa o
          valor por unidade no WhatsApp.
        </p>
      </header>
      <div ref={lista} className="atacado-lista">
        <Retirados itens={retirados} />
        {escolhidos ? (
          <h2>Só os escolhidos</h2>
        ) : (
          <div className="atacado-filtros">
            <Filtros filtro={filtro} aoMudar={setFiltro} />
          </div>
        )}
        {visiveis.length > 0 ? (
          <TabelaDePedido perfumes={visiveis} />
        ) : (
          <SemResultado filtro={filtro} aoLimpar={() => setFiltro({ ...filtro, texto: "" })} />
        )}
      </div>
      <ResumoDoPedido
        vendoEscolhidos={escolhidos !== null}
        aoAlternar={escolhidos ? verTodos : verEscolhidos}
        aoEsvaziar={esvaziarTudo}
      />
    </div>
  );
}
