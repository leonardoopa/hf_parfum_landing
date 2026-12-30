import { reais } from "../../../modelo/dinheiro";
import { TAMANHOS } from "../../../modelo/sacola";
import type { Precos } from "../../../modelo/tipos";
import { usePrecosPadrao } from "../../controle/telas/precosPadrao";
import { Aviso } from "../pecas/Aviso";
import { CampoValor } from "../pecas/CampoValor";
import { Falha } from "../pecas/Falha";
import { BotaoDeGravar } from "../pecas/Gravar";

const LIMITES = "De R$ 1 a R$ 100.000.";

type Props = { precos: Precos; aoSalvar: (precos: Precos) => void };

export function PrecosPadrao({ precos, aoSalvar }: Props) {
  const formulario = usePrecosPadrao(precos, aoSalvar);
  const { escritos, erros, pronto, gravacao, mudou, digitar, voltar, salvar } = formulario;
  return (
    <form aria-labelledby="titulo-precos" onSubmit={salvar} noValidate>
      <h2 id="titulo-precos">Preços</h2>
      <p>
        O mesmo preço para todos os perfumes. Vale só para pedidos novos: os pedidos e as vendas que
        já existem guardam o preço da época.
      </p>
      <div className="ajustes-precos" inert={gravacao.gravando}>
        {TAMANHOS.map((ml) => (
          <CampoValor
            key={ml}
            rotulo={`Preço de ${ml} mL`}
            texto={escritos[ml]}
            aoMudar={(texto) => digitar(ml, texto)}
            erro={erros[ml]}
          >
            {!erros[ml] && <p>{LIMITES}</p>}
            {mudou(ml) && <p>Preço atual: {reais(precos[ml])}.</p>}
          </CampoValor>
        ))}
      </div>
      {gravacao.falha && <Falha texto={gravacao.falha} />}
      {pronto && <Aviso frase="Preços salvos. Valem para os pedidos novos." />}
      <div className="ajustes-acoes">
        <BotaoDeGravar gravacao={gravacao}>Salvar preços</BotaoDeGravar>
        {TAMANHOS.some(mudou) && (
          <button type="button" className="em-texto" disabled={gravacao.gravando} onClick={voltar}>
            Voltar aos preços atuais
          </button>
        )}
      </div>
    </form>
  );
}
