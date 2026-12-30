import { useState } from "react";
import { filtrar } from "../../../modelo/busca";
import type { PerfumePainel } from "../../modelo/tipos";
import { useAoVoltar } from "../aba";
import { usePerfumes } from "../perfumes";
import { useRascunho } from "../rascunho";

const NOVO = "novo";

export function useTelaDePerfumes() {
  const { perfumes, colocar, tirar, ...busca } = usePerfumes();
  const [texto, digitar] = useState("");
  const [aviso, setAviso] = useState<string | null>(null);
  /** O código do perfume no formulário, ou "novo". */
  const [aberto, setAberto] = useRascunho<string | null>("perfume-aberto", () => null);
  useAoVoltar(busca.recarregar);

  const editado = perfumes?.find(({ codigo }) => codigo === aberto) ?? null;
  const abrir = (qual: string) => {
    setAviso(null);
    setAberto(qual);
  };

  return {
    busca,
    achados: perfumes && filtrar(perfumes, { texto, genero: null }),
    texto,
    digitar,
    aviso,
    colocar,
    aberto: aberto === NOVO || editado ? aberto : null,
    editado,
    incluir: () => abrir(NOVO),
    editar: abrir,
    fechar: () => setAberto(null),
    terminar: (perfume: PerfumePainel) => {
      colocar(perfume);
      if (aberto === NOVO) {
        digitar("");
        setAviso(`Perfume ${perfume.codigo} incluído.`);
      }
      setAberto(null);
    },
    apagar: (codigo: string) => {
      setAberto(null);
      tirar(codigo);
      setAviso(`Perfume ${codigo} apagado.`);
    },
  };
}
