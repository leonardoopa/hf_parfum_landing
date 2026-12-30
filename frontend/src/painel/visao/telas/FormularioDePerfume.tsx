import { useId, useState } from "react";
import type { Genero } from "../../../modelo/tipos";
import { Botao } from "../../../visao/Botao";
import type { PerfumePainel } from "../../modelo/tipos";
import { useFormulario } from "../../controle/formulario";
import type { Foto } from "../../modelo/foto";
import { ApagarPerfume } from "../pecas/ApagarPerfume";
import { Campo } from "../pecas/Campo";
import { CampoFoto } from "../pecas/CampoFoto";
import { Chave } from "../pecas/Chave";
import { Falha } from "../pecas/Falha";
import { Folha } from "../pecas/Folha";
import { Opcoes } from "../pecas/Opcoes";
import {
  dadosDoPerfume,
  errosDoPerfume,
  gravarFoto,
  gravarPerfume,
  MAIOR_REF,
  MAIORES_NOTAS,
  type DadosDoPerfume,
} from "../../modelo/perfumes";
import { useRascunho } from "../../controle/rascunho";

const GENEROS: [Genero, string][] = [
  ["m", "Masculino"],
  ["f", "Feminino"],
];

type Props = {
  /** Nulo para incluir um perfume novo. */
  perfume: PerfumePainel | null;
  aoFechar: () => void;
  /** Os dados foram gravados. A foto ainda pode falhar, e o formulário continua aberto. */
  aoGravar: (perfume: PerfumePainel) => void;
  aoTerminar: (perfume: PerfumePainel) => void;
  aoApagar: (codigo: string) => void;
};

export function FormularioDePerfume(props: Props) {
  const { perfume, aoFechar, aoGravar, aoTerminar, aoApagar } = props;
  const idDaChave = useId();
  // depois de incluído, uma nova tentativa edita, em vez de incluir de novo
  const [gravado, setGravado] = useState(perfume);
  const [dados, guardar, descartar] = useRascunho<DadosDoPerfume>(
    `perfume-${perfume?.codigo ?? "novo"}`,
    () => dadosDoPerfume(perfume),
  );
  const [foto, setFoto] = useState<Foto>(null);

  const formulario = useFormulario(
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
  const { idDoBotao, gravando, erros, falha, mudar, recusar, enviar } = formulario;

  const salvar = () => {
    const novos = errosDoPerfume(dados);
    if (Object.keys(novos).length) recusar(novos);
    else enviar(undefined);
  };
  const largar = (seguir: () => void) => () => {
    descartar();
    seguir();
  };
  const ocultar = () => {
    mudar({ oculto: true });
    document.getElementById(idDaChave)?.focus();
  };

  return (
    <Folha
      titulo={perfume ? "Editar perfume" : "Novo perfume"}
      subtitulo={gravado?.codigo}
      aoFechar={largar(aoFechar)}
      ocupada={gravando}
      rodape={
        <>
          {falha && <Falha texto={falha} />}
          <Botao id={idDoBotao} disabled={gravando} onClick={salvar}>
            {falha ? "Tentar de novo" : "Salvar perfume"}
          </Botao>
        </>
      }
    >
      {!gravado && (
        <Campo
          rotulo="Código"
          ajuda="HF e de 2 a 4 números, como HF54. Não muda depois."
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={6}
          value={dados.codigo}
          aoMudar={(codigo) => mudar({ codigo })}
          erro={erros.codigo}
        />
      )}
      <Campo
        rotulo="Perfume original"
        ajuda={`Até ${MAIOR_REF} caracteres.`}
        autoComplete="off"
        maxLength={MAIOR_REF}
        value={dados.ref}
        aoMudar={(ref) => mudar({ ref })}
        erro={erros.ref}
      />
      <Campo
        rotulo="Características"
        ajuda={`Até ${MAIORES_NOTAS} caracteres.`}
        autoComplete="off"
        maxLength={MAIORES_NOTAS}
        value={dados.notas}
        aoMudar={(notas) => mudar({ notas })}
        erro={erros.notas}
      />
      <div className="campo">
        Gênero
        <Opcoes<Genero>
          rotulo="Gênero"
          opcoes={GENEROS}
          valor={dados.genero}
          aoMudar={(genero) => mudar({ genero })}
          erro={erros.genero}
        />
      </div>
      <CampoFoto
        atual={gravado?.foto ?? null}
        foto={foto}
        aoEscolher={(arquivo) => mudar({ arquivo })}
        aoRecusar={(problema) => {
          setFoto(null);
          recusar({ ...erros, arquivo: problema });
        }}
        erro={erros.arquivo}
      />
      {gravado && (
        <>
          <Chave
            id={idDaChave}
            rotulo="Oculto no site"
            ligada={dados.oculto}
            aoMudar={(oculto) => mudar({ oculto })}
          />
          <ApagarPerfume
            perfume={gravado}
            aoApagar={largar(() => aoApagar(gravado.codigo))}
            aoOcultar={dados.oculto ? undefined : ocultar}
          />
        </>
      )}
    </Folha>
  );
}
