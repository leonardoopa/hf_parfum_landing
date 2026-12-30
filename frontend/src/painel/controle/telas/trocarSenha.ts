import { useState, type FormEvent } from "react";
import { api } from "../../modelo/api";
import { errosDasSenhas, SENHAS_VAZIAS, type Senhas } from "../../modelo/senha";
import { useFormulario } from "../formulario";

/** As senhas ficam só na memória da tela, nunca no rascunho. */
export function useTrocaDeSenha() {
  const [senhas, setSenhas] = useState(SENHAS_VAZIAS);
  const [visiveis, setVisiveis] = useState(false);
  const [pronto, setPronto] = useState(false);

  const { mudar, erros, recusar, enviar, ...gravacao } = useFormulario(
    senhas,
    setSenhas,
    async ({ atual, nova }: Senhas) => {
      await api.trocarSenha(atual, nova);
      setSenhas(SENHAS_VAZIAS);
      setVisiveis(false);
      setPronto(true);
    },
  );

  return {
    senhas,
    erros,
    visiveis,
    pronto,
    gravacao,
    alternarVisao: () => setVisiveis(!visiveis),
    digitar: (mudanca: Partial<Senhas>) => {
      setPronto(false);
      mudar(mudanca);
    },
    salvar: (evento: FormEvent) => {
      evento.preventDefault();
      const novos = errosDasSenhas(senhas);
      if (Object.keys(novos).length) recusar(novos);
      else enviar(senhas);
    },
  };
}
