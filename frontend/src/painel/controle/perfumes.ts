import { comPerfume, semPerfume } from "../modelo/perfumes";
import type { PerfumePainel } from "../modelo/tipos";
import { useCatalogoDoPainel } from "./catalogo";

export function usePerfumes() {
  const { dados, alterar, ...lista } = useCatalogoDoPainel();
  const mudarPerfumes = (mudar: (perfumes: PerfumePainel[]) => PerfumePainel[]) =>
    alterar((atual) => ({ ...atual, perfumes: mudar(atual.perfumes) }));
  return {
    ...lista,
    perfumes: dados?.perfumes,
    colocar: (perfume: PerfumePainel) => mudarPerfumes((atuais) => comPerfume(atuais, perfume)),
    tirar: (codigo: string) => mudarPerfumes((atuais) => semPerfume(atuais, codigo)),
  };
}
