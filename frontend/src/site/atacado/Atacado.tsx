import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { filtrar } from "../../dominio/busca";
import { semPreco } from "../../dominio/sacola";
import { avisoDeValorACombinar } from "../../dominio/texto";
import type { Item } from "../../dominio/tipos";
import { Filtros, type Filtro } from "../catalogo/Filtros";
import { SemResultado } from "../catalogo/SemResultado";
import { useCatalogo } from "../contexto";
import { useSacola } from "../sacola/loja";
import { Retirados } from "../sacola/Retirados";
import "./Atacado.css";
import { PrecoDoAtacado } from "./PrecoDoAtacado";
import { ResumoDoPedido } from "./ResumoDoPedido";
import { TabelaDePedido } from "./TabelaDePedido";

export function Atacado() {
  const catalogo = useCatalogo();
  const { perfumes, precos_atacado, minimo_atacado: minimo } = catalogo;
  const { itens, conferir, esvaziar } = useSacola();
  const [retirados, setRetirados] = useState<Item[]>([]);
  const [filtro, setFiltro] = useState<Filtro>({ texto: "", genero: null });
  // guarda os códigos, e não um sim ou não: zerar uma linha não pode tirá-la de baixo do dedo
  const [escolhidos, setEscolhidos] = useState<string[] | null>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const voltarPara = useRef(0);

  useEffect(() => {
    const saiu = conferir(catalogo);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- o leitor de tela só lê o aviso que entra depois, em uma região já montada
    if (saiu.length > 0) setRetirados(saiu);
  }, [conferir, catalogo]);

  // o que entrar por outra aba ou pela sacola também aparece, e fica mesmo se for zerado
  const novos = itens.filter(({ codigo }) => escolhidos && !escolhidos.includes(codigo));
  if (escolhidos && novos.length > 0) {
    setEscolhidos([...escolhidos, ...novos.map(({ codigo }) => codigo)]);
  }

  const verEscolhidos = () => {
    voltarPara.current = window.scrollY;
    flushSync(() => setEscolhidos(itens.map(({ codigo }) => codigo)));
    titulo.current?.scrollIntoView({ block: "nearest" });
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
        <h1>Seja um revendedor.</h1>
        <div>
          <p>
            A partir de {minimo} unidades, temos um preço agressivo para você, com a melhor margem
            de lucro do mercado.
          </p>
          <PrecoDoAtacado />
          <p>Misture perfumes e tamanhos. {avisoDeValorACombinar(semPreco(precos_atacado))}</p>
        </div>
      </header>
      <div className="atacado-lista">
        <Retirados itens={retirados} />
        {escolhidos ? (
          <h2 ref={titulo}>Só os escolhidos</h2>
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
