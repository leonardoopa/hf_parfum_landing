import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { filtrar, SEM_FILTRO } from "../../modelo/busca";
import type { Item } from "../../modelo/tipos";
import { useCatalogo } from "./contexto";
import { useSacola } from "./sacola";

/** A tabela do atacado: a lista toda, com busca, ou só os perfumes escolhidos. */
export function useAtacado() {
  const catalogo = useCatalogo();
  const { itens, conferir, esvaziar } = useSacola();
  const [retirados, setRetirados] = useState<Item[]>([]);
  const [filtro, filtrarPor] = useState(SEM_FILTRO);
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

  return {
    retirados,
    filtro,
    filtrarPor,
    limparBusca: () => filtrarPor({ ...filtro, texto: "" }),
    titulo,
    vendoEscolhidos: escolhidos !== null,
    alternar: escolhidos ? verTodos : verEscolhidos,
    esvaziar: () => {
      esvaziar();
      setEscolhidos(null);
    },
    visiveis: escolhidos
      ? catalogo.perfumes.filter(({ codigo }) => escolhidos.includes(codigo))
      : filtrar(catalogo.perfumes, filtro),
  };
}
