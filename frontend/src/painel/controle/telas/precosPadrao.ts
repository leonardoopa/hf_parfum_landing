import { useState, type FormEvent } from "react";
import type { Ml, Precos } from "../../../modelo/tipos";
import { api } from "../../modelo/api";
import { escreverPrecos, lerPrecos, soDigitados, type PrecosEscritos } from "../../modelo/precos";
import { lerValor } from "../../modelo/valor";
import { useFormulario } from "../formulario";
import { useRascunho } from "../rascunho";

export function usePrecosPadrao(precos: Precos, aoSalvar: (precos: Precos) => void) {
  const [digitados, setDigitados] = useRascunho<Partial<PrecosEscritos> | null>(
    "precos",
    () => null,
  );
  const [pronto, setPronto] = useState(false);
  const escritos = { ...escreverPrecos(precos), ...digitados };

  const { mudar, erros, recusar, enviar, ...gravacao } = useFormulario(
    escritos,
    (novos) => setDigitados(soDigitados(novos, precos)),
    async (novos: Precos) => {
      aoSalvar(await api.mudarPrecos(novos));
      setDigitados(null);
      setPronto(true);
    },
  );

  return {
    escritos,
    erros,
    pronto,
    gravacao,
    mudou: (ml: Ml) => lerValor(escritos[ml]) !== precos[ml],
    digitar: (ml: Ml, texto: string) => {
      setPronto(false);
      mudar({ [ml]: texto } as Partial<PrecosEscritos>);
    },
    voltar: () => {
      mudar(escreverPrecos(precos));
      // o botão de voltar some, e levaria o foco junto
      document.getElementById(gravacao.idDoBotao)?.focus();
    },
    salvar: (evento: FormEvent) => {
      evento.preventDefault();
      setPronto(false);
      const { precos: novos, erros: problemas } = lerPrecos(escritos);
      if (novos) enviar(novos);
      else recusar(problemas);
    },
  };
}
