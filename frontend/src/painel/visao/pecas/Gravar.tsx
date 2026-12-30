import type { ReactNode } from "react";
import { Botao } from "../../../visao/Botao";
import { Falha } from "./Falha";

/** O que `useFormulario` diz sobre a gravação. */
type Gravacao = { idDoBotao: string; gravando: boolean; falha: string | null };

type Props = {
  gravacao: Gravacao;
  /** Ausente dentro de um `form`: quem grava é o envio dele. */
  aoGravar?: () => void;
  children: ReactNode;
};

export function BotaoDeGravar({ gravacao, aoGravar, children }: Props) {
  const { idDoBotao, gravando, falha } = gravacao;
  return (
    <Botao
      id={idDoBotao}
      type={aoGravar ? "button" : "submit"}
      disabled={gravando}
      onClick={aoGravar}
    >
      {falha ? "Tentar de novo" : children}
    </Botao>
  );
}

/** O rodapé das folhas: o que falhou e o botão. */
export function Gravar(props: Props) {
  const { falha } = props.gravacao;
  return (
    <>
      {falha && <Falha texto={falha} />}
      <BotaoDeGravar {...props} />
    </>
  );
}
