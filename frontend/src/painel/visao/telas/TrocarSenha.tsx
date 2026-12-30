import { useState, type FormEvent } from "react";
import { Botao } from "../../../visao/Botao";
import { api } from "../../modelo/api";
import { useFormulario } from "../../controle/formulario";
import type { ErrosDe } from "../../modelo/tipos";
import { Aviso } from "../pecas/Aviso";
import { Campo } from "../pecas/Campo";
import { Falha } from "../pecas/Falha";

type Senhas = { atual: string; nova: string; repetida: string };

const VAZIAS: Senhas = { atual: "", nova: "", repetida: "" };
const MENOR_SENHA = 10;
const MAIOR_SENHA = 200;

function errosDas({ atual, nova, repetida }: Senhas): ErrosDe<Senhas> {
  // conta letras como o servidor: um símbolo composto vale um, e não dois
  const letras = [...nova].length;
  const foraDosLimites = letras < MENOR_SENHA || letras > MAIOR_SENHA;
  return {
    ...(!atual && { atual: "Digite a senha atual." }),
    ...(foraDosLimites && { nova: "Use de 10 a 200 caracteres." }),
    ...(repetida !== nova && { repetida: "As duas senhas novas não são iguais." }),
  };
}

/** As senhas ficam só na memória da tela, nunca no rascunho. */
export function TrocarSenha() {
  const [senhas, setSenhas] = useState(VAZIAS);
  const [visiveis, setVisiveis] = useState(false);
  const [pronto, setPronto] = useState(false);

  const { idDoBotao, gravando, erros, falha, mudar, recusar, enviar } = useFormulario(
    senhas,
    setSenhas,
    async ({ atual, nova }: Senhas) => {
      await api.trocarSenha(atual, nova);
      setSenhas(VAZIAS);
      setVisiveis(false);
      setPronto(true);
    },
  );

  const digitar = (mudanca: Partial<Senhas>) => {
    setPronto(false);
    mudar(mudanca);
  };
  const salvar = (evento: FormEvent) => {
    evento.preventDefault();
    const novos = errosDas(senhas);
    if (Object.keys(novos).length) recusar(novos);
    else enviar(senhas);
  };
  const comuns = {
    type: visiveis ? "text" : "password",
    autoCapitalize: "none",
    spellCheck: false,
  };

  return (
    <form aria-labelledby="titulo-senha" onSubmit={salvar} noValidate>
      <h2 id="titulo-senha">Trocar senha</h2>
      <input hidden readOnly name="usuario" autoComplete="username" value="HF Parfum" />
      <div className="ajustes-senhas" inert={gravando}>
        <Campo
          {...comuns}
          rotulo="Senha atual"
          autoComplete="current-password"
          value={senhas.atual}
          aoMudar={(atual) => digitar({ atual })}
          erro={erros.atual}
        />
        <Campo
          {...comuns}
          rotulo="Senha nova"
          ajuda="De 10 a 200 caracteres."
          autoComplete="new-password"
          value={senhas.nova}
          aoMudar={(nova) => digitar({ nova })}
          erro={erros.nova}
        />
        <Campo
          {...comuns}
          rotulo="Repita a senha nova"
          autoComplete="new-password"
          value={senhas.repetida}
          aoMudar={(repetida) => digitar({ repetida })}
          erro={erros.repetida}
        />
        <button
          type="button"
          className="em-texto"
          aria-pressed={visiveis}
          onClick={() => setVisiveis(!visiveis)}
        >
          Mostrar senhas
        </button>
      </div>
      {falha && <Falha texto={falha} />}
      {pronto && <Aviso frase="Senha trocada. Nos outros aparelhos, entre de novo." />}
      <Botao id={idDoBotao} type="submit" disabled={gravando}>
        {falha ? "Tentar de novo" : "Trocar senha"}
      </Botao>
    </form>
  );
}
