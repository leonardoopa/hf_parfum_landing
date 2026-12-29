import { useState, type FormEvent } from "react";
import { reais } from "../../dominio/dinheiro";
import type { Ml, Precos } from "../../dominio/tipos";
import { Botao } from "../../ui/Botao";
import { api } from "../api";
import { useFormulario, type ErrosDe } from "../formulario";
import { Aviso } from "../pecas/Aviso";
import { CampoValor } from "../pecas/CampoValor";
import { Falha } from "../pecas/Falha";
import { useRascunho } from "../rascunho";
import { escreverValor, lerValor } from "../valor";

const TAMANHOS: Ml[] = [100, 30];
const MENOR_PRECO = 100;
const MAIOR_PRECO = 10_000_000;
const LIMITES = "De R$ 1 a R$ 100.000.";
const FORA_DOS_LIMITES = "Digite um preço de R$ 1 a R$ 100.000.";

type Textos = Record<Ml, string>;

const escrever = (precos: Precos): Textos => ({
  100: escreverValor(precos[100]),
  30: escreverValor(precos[30]),
});

function lerPreco(texto: string): number | null {
  const centavos = lerValor(texto);
  return centavos !== null && centavos >= MENOR_PRECO && centavos <= MAIOR_PRECO ? centavos : null;
}

type Props = { precos: Precos; aoSalvar: (precos: Precos) => void };

export function PrecosPadrao({ precos, aoSalvar }: Props) {
  const [digitados, guardar] = useRascunho<Textos | null>("precos", () => null);
  const [pronto, setPronto] = useState(false);
  const textos = digitados ?? escrever(precos);
  const mudou = (ml: Ml) => lerValor(textos[ml]) !== precos[ml];

  const { idDoBotao, gravando, erros, falha, mudar, recusar, enviar } = useFormulario(
    textos,
    guardar,
    async (novos: Precos) => {
      aoSalvar(await api.mudarPrecos(novos));
      guardar(null);
      setPronto(true);
    },
  );

  const digitar = (ml: Ml, texto: string) => {
    setPronto(false);
    mudar({ [ml]: texto } as Partial<Textos>);
  };
  const voltar = () => {
    mudar(escrever(precos));
    guardar(null);
    // este botão some, e levaria o foco junto
    document.getElementById(idDoBotao)?.focus();
  };
  const salvar = (evento: FormEvent) => {
    evento.preventDefault();
    setPronto(false);
    const [grande, pequeno] = [lerPreco(textos[100]), lerPreco(textos[30])];
    if (grande !== null && pequeno !== null) return enviar({ 100: grande, 30: pequeno });
    const novos: ErrosDe<Textos> = {
      ...(grande === null && { 100: FORA_DOS_LIMITES }),
      ...(pequeno === null && { 30: FORA_DOS_LIMITES }),
    };
    recusar(novos);
  };

  return (
    <form aria-labelledby="titulo-precos" onSubmit={salvar} noValidate>
      <h2 id="titulo-precos">Preços</h2>
      <p>
        O mesmo preço para todos os perfumes. Vale só para pedidos novos: os pedidos e as vendas que
        já existem guardam o preço da época.
      </p>
      <div className="ajustes-precos" inert={gravando}>
        {TAMANHOS.map((ml) => (
          <CampoValor
            key={ml}
            rotulo={`Preço de ${ml} mL`}
            texto={textos[ml]}
            aoMudar={(texto) => digitar(ml, texto)}
            erro={erros[ml]}
          >
            {!erros[ml] && <p>{LIMITES}</p>}
            {mudou(ml) && <p>Preço atual: {reais(precos[ml])}.</p>}
          </CampoValor>
        ))}
      </div>
      {falha && <Falha texto={falha} />}
      {pronto && <Aviso frase="Preços salvos. Valem para os pedidos novos." />}
      <div className="ajustes-acoes">
        <Botao id={idDoBotao} type="submit" disabled={gravando}>
          {falha ? "Tentar de novo" : "Salvar preços"}
        </Botao>
        {TAMANHOS.some(mudou) && (
          <button type="button" className="em-texto" disabled={gravando} onClick={voltar}>
            Voltar aos preços atuais
          </button>
        )}
      </div>
    </form>
  );
}
