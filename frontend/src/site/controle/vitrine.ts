import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { emDestaque, filtrar, SEM_FILTRO, type Filtro } from "../../modelo/busca";
import { paginar } from "../../modelo/paginas";
import type { Perfume } from "../../modelo/tipos";
import { useCatalogo } from "./contexto";
import { usePagina } from "./pagina";

/** Os perfumes da página atual do catálogo e o que está com a escolha de tamanho aberta. */
export function useVitrine() {
  const { perfumes } = useCatalogo();
  const { pagina: pedida, irPara, voltarAoInicio } = usePagina();
  const [filtro, setFiltro] = useState(SEM_FILTRO);
  const [escolhido, setEscolhido] = useState<Perfume | null>(null);
  const lista = useRef<HTMLUListElement>(null);
  const abridor = useRef<HTMLButtonElement>(null);

  const achados = filtrar(emDestaque(perfumes), filtro);
  const filtrarPor = (novo: Filtro) => {
    setFiltro(novo);
    voltarAoInicio();
  };

  return {
    ...paginar(achados, pedida),
    lista,
    mudarPagina: (nova: number) => {
      flushSync(() => irPara(nova));
      lista.current?.scrollIntoView({ behavior: "instant", block: "start" });
      lista.current?.focus({ preventScroll: true });
    },
    filtro,
    filtrarPor,
    semResultado: achados.length === 0 && filtro.texto.trim() !== "",
    limparBusca: () => filtrarPor({ ...filtro, texto: "" }),
    escolhido,
    escolher: (perfume: Perfume, botao: HTMLButtonElement) => {
      abridor.current = botao;
      setEscolhido(perfume);
    },
    fecharEscolha: () => {
      setEscolhido(null);
      abridor.current?.focus({ preventScroll: true });
    },
  };
}
