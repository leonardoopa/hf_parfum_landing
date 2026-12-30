import type { Genero, Perfume } from "../../modelo/tipos";
import {
  api,
  ErroDaApi,
  type CatalogoDoPainel,
  type PerfumeEditado,
  type PerfumePainel,
} from "./api";
import type { ErrosDe } from "../controle/formulario";
import type { Foto } from "./foto";
import { useCarregamento } from "../controle/requisicoes";

export const MAIOR_REF = 60;
export const MAIORES_NOTAS = 80;
const CODIGO = /^HF\d{2,4}$/;

/** O que está no formulário de perfume. */
export type DadosDoPerfume = Pick<PerfumePainel, "codigo" | "ref" | "notas" | "oculto"> & {
  genero: Genero | null;
};

const VAZIO: DadosDoPerfume = { codigo: "", ref: "", notas: "", genero: null, oculto: false };

export function dadosDoPerfume(perfume: PerfumePainel | null): DadosDoPerfume {
  if (!perfume) return VAZIO;
  const { codigo, ref, notas, genero, oculto } = perfume;
  return { codigo, ref, notas, genero, oculto };
}

const limpo = (dados: DadosDoPerfume): DadosDoPerfume => ({
  ...dados,
  codigo: dados.codigo.trim().toUpperCase(),
  ref: dados.ref.trim(),
  notas: dados.notas.trim(),
});

export function errosDoPerfume(dados: DadosDoPerfume): ErrosDe<DadosDoPerfume> {
  const { codigo, ref, notas, genero } = limpo(dados);
  return {
    ...(!CODIGO.test(codigo) && { codigo: "Use HF e de 2 a 4 números, como HF54." }),
    ...(!ref && { ref: "Escreva o nome do perfume original." }),
    ...(!notas && { notas: "Escreva as características." }),
    ...(!genero && { genero: "Escolha masculino ou feminino." }),
  };
}

const editavel = ({ ref, notas, genero, esgotado, oculto }: PerfumePainel): PerfumeEditado => ({
  ref,
  notas,
  genero,
  esgotado,
  oculto,
});

export const mudarEsgotado = (perfume: PerfumePainel, esgotado: Perfume["esgotado"]) =>
  api.editarPerfume(perfume.codigo, { ...editavel(perfume), esgotado });

/** `gravado` é nulo no perfume que ainda não existe. */
export function gravarPerfume(gravado: PerfumePainel | null, digitados: DadosDoPerfume) {
  const { codigo, oculto, ...textos } = limpo(digitados) as DadosDoPerfume & { genero: Genero };
  if (!gravado) return api.criarPerfume({ codigo, ...textos });
  return api.editarPerfume(gravado.codigo, { ...editavel(gravado), ...textos, oculto });
}

/** Vai depois dos dados. Qualquer falha aqui é do campo da foto. */
export async function gravarFoto(perfume: PerfumePainel, foto: Foto): Promise<PerfumePainel> {
  if (!foto) return perfume;
  const envio =
    foto === "tirar" ? api.tirarFoto(perfume.codigo) : api.trocarFoto(perfume.codigo, foto);
  return envio.catch((falha: unknown) => {
    if (!(falha instanceof ErroDaApi)) throw falha;
    throw new ErroDaApi(falha.status, `${falha.mensagem} O resto já foi salvo.`, "arquivo");
  });
}

const porCodigo = (a: Perfume, b: Perfume) =>
  a.codigo.localeCompare(b.codigo, "pt-BR", { numeric: true });

export function usePerfumes() {
  const { dados, alterar, ...lista } = useCarregamento("perfumes", api.perfumes);
  const mudarPerfumes = (mudar: (perfumes: PerfumePainel[]) => PerfumePainel[]) =>
    alterar((atual: CatalogoDoPainel) => ({ ...atual, perfumes: mudar(atual.perfumes) }));
  const sem = (perfumes: PerfumePainel[], codigo: string) =>
    perfumes.filter((perfume) => perfume.codigo !== codigo);
  return {
    ...lista,
    perfumes: dados?.perfumes,
    colocar: (perfume: PerfumePainel) =>
      mudarPerfumes((atuais) => [...sem(atuais, perfume.codigo), perfume].sort(porCodigo)),
    tirar: (codigo: string) => mudarPerfumes((atuais) => sem(atuais, codigo)),
  };
}
