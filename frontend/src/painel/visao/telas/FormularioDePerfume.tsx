import type { Genero } from "../../../modelo/tipos";
import {
  useFormularioDePerfume,
  type DoFormularioDePerfume,
} from "../../controle/telas/formularioDePerfume";
import { MAIOR_REF, MAIORES_NOTAS } from "../../modelo/perfumes";
import { ApagarPerfume } from "../pecas/ApagarPerfume";
import { Campo } from "../pecas/Campo";
import { CampoFoto } from "../pecas/CampoFoto";
import { Chave } from "../pecas/Chave";
import { Folha } from "../pecas/Folha";
import { Gravar } from "../pecas/Gravar";
import { Opcoes } from "../pecas/Opcoes";

const GENEROS: [Genero, string][] = [
  ["m", "Masculino"],
  ["f", "Feminino"],
];

export function FormularioDePerfume(props: DoFormularioDePerfume) {
  const formulario = useFormularioDePerfume(props);
  const { gravado, dados, foto, erros, mudar, gravacao, idDaChave } = formulario;
  const { recusarFoto, salvar, ocultar, fechar, apagado } = formulario;
  return (
    <Folha
      titulo={props.perfume ? "Editar perfume" : "Novo perfume"}
      subtitulo={gravado?.codigo}
      aoFechar={fechar}
      ocupada={gravacao.gravando}
      rodape={
        <Gravar gravacao={gravacao} aoGravar={salvar}>
          Salvar perfume
        </Gravar>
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
        aoRecusar={recusarFoto}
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
            aoApagar={apagado}
            aoOcultar={dados.oculto ? undefined : ocultar}
          />
        </>
      )}
    </Folha>
  );
}
