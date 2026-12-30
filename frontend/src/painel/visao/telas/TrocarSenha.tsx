import { useTrocaDeSenha } from "../../controle/telas/trocarSenha";
import { Aviso } from "../pecas/Aviso";
import { Campo } from "../pecas/Campo";
import { Falha } from "../pecas/Falha";
import { BotaoDeGravar } from "../pecas/Gravar";

export function TrocarSenha() {
  const { senhas, erros, visiveis, pronto, gravacao, ...acoes } = useTrocaDeSenha();
  const { alternarVisao, digitar, salvar } = acoes;
  const comuns = {
    type: visiveis ? "text" : "password",
    autoCapitalize: "none",
    spellCheck: false,
  };

  return (
    <form aria-labelledby="titulo-senha" onSubmit={salvar} noValidate>
      <h2 id="titulo-senha">Trocar senha</h2>
      <input hidden readOnly name="usuario" autoComplete="username" value="HF Parfum" />
      <div className="ajustes-senhas" inert={gravacao.gravando}>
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
        <button type="button" className="em-texto" aria-pressed={visiveis} onClick={alternarVisao}>
          Mostrar senhas
        </button>
      </div>
      {gravacao.falha && <Falha texto={gravacao.falha} />}
      {pronto && <Aviso frase="Senha trocada. Nos outros aparelhos, entre de novo." />}
      <BotaoDeGravar gravacao={gravacao}>Trocar senha</BotaoDeGravar>
    </form>
  );
}
