import { useId, useState } from "react";
import type { Foto } from "../../modelo/foto";
import {
  dadosDoPerfume,
  errosDoPerfume,
  gravarFoto,
  gravarPerfume,
  type DadosDoPerfume,
} from "../../modelo/perfumes";
import type { PerfumePainel } from "../../modelo/tipos";
import { useFormulario } from "../formulario";
import { useRascunho } from "../rascunho";

export type DoFormularioDePerfume = {
  /** Nulo para incluir um perfume novo. */
  perfume: PerfumePainel | null;
  aoFechar: () => void;
  /** Os dados foram gravados. A foto ainda pode falhar, e o formulário continua aberto. */
  aoGravar: (perfume: PerfumePainel) => void;
  aoTerminar: (perfume: PerfumePainel) => void;
  aoApagar: (codigo: string) => void;
};

export function useFormularioDePerfume(props: DoFormularioDePerfume) {
  const { perfume, aoFechar, aoGravar, aoTerminar, aoApagar } = props;
  const idDaChave = useId();
  // depois de incluído, uma nova tentativa edita, em vez de incluir de novo
  const [gravado, setGravado] = useState(perfume);
  const [dados, guardar, descartar] = useRascunho<DadosDoPerfume>(
    `perfume-${perfume?.codigo ?? "novo"}`,
    () => dadosDoPerfume(perfume),
  );
  const [foto, setFoto] = useState<Foto>(null);

  const { mudar, erros, recusar, enviar, ...gravacao } = useFormulario(
    { ...dados, arquivo: foto },
    ({ arquivo, ...textos }) => {
      setFoto(arquivo);
      guardar(textos);
    },
    async () => {
      const salvo = await gravarPerfume(gravado, dados);
      setGravado(salvo);
      descartar();
      aoGravar(salvo);
      aoTerminar(await gravarFoto(salvo, foto));
    },
  );
  const largar = (seguir: () => void) => () => {
    descartar();
    seguir();
  };

  return {
    gravado,
    dados,
    foto,
    erros,
    mudar,
    gravacao,
    idDaChave,
    recusarFoto: (problema: string) => {
      setFoto(null);
      recusar({ ...erros, arquivo: problema });
    },
    salvar: () => {
      const novos = errosDoPerfume(dados);
      if (Object.keys(novos).length) recusar(novos);
      else enviar(undefined);
    },
    ocultar: () => {
      mudar({ oculto: true });
      document.getElementById(idDaChave)?.focus();
    },
    fechar: largar(aoFechar),
    apagado: largar(() => gravado && aoApagar(gravado.codigo)),
  };
}
