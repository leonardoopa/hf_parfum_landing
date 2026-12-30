import type { ReactNode } from "react";
import { Botao } from "../../../visao/Botao";
import { IconeWhatsapp } from "../../../visao/Icones";
import { useEnvio } from "../../controle/envio";

type Props = {
  children: ReactNode;
  /** Abaixo desta quantidade de unidades, o botão fica desabilitado. */
  minimo?: number;
  /** `id` do texto que diz por que o botão ainda está desabilitado. */
  motivo?: string;
};

export function BotaoEnviar({ children, minimo = 1, motivo }: Props) {
  const envio = useEnvio(minimo);
  const conteudo = (
    <>
      <IconeWhatsapp />
      {children}
    </>
  );
  if (!envio) {
    return (
      <Botao href={undefined} aria-describedby={motivo}>
        {conteudo}
      </Botao>
    );
  }
  return (
    <Botao href={envio.link} target="_blank" rel="noopener" onClick={envio.enviar}>
      {conteudo}
    </Botao>
  );
}
