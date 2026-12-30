import { useState } from "react";
import type { Ml } from "../../../modelo/tipos";
import type { PerfumePainel } from "../../modelo/tipos";
import { mudarEsgotado } from "../../modelo/perfumes";
import { useAcao } from "../../controle/requisicoes";
import { Chave } from "./Chave";
import { Falha } from "./Falha";
import "./LinhaDePerfume.css";

const TAMANHOS: Ml[] = [100, 30];

type Props = {
  perfume: PerfumePainel;
  aoMudar: (perfume: PerfumePainel) => void;
  aoEditar: (codigo: string) => void;
};

export function LinhaDePerfume({ perfume, aoMudar, aoEditar }: Props) {
  const { codigo, ref, notas, oculto } = perfume;
  const [escolhido, setEscolhido] = useState<Ml[]>([]);
  const { rodando, erro, rodar } = useAcao(async (esgotado: Ml[]) =>
    aoMudar(await mudarEsgotado(perfume, esgotado)),
  );
  // a chave muda no toque; se a gravação falhar, volta
  const esgotado = rodando ? escolhido : perfume.esgotado;

  const marcar = (ml: Ml, sim: boolean) => {
    const novo = sim ? [...esgotado, ml] : esgotado.filter((tamanho) => tamanho !== ml);
    setEscolhido(novo);
    void rodar(novo);
  };

  return (
    <li className="perfume">
      <h2>
        <b>{codigo}</b> {ref}
      </h2>
      <p className="perfume-notas">
        {oculto && <span className="perfume-oculto">Oculto</span>}
        {notas}
      </p>
      <div className="perfume-esgotado" role="group" aria-label={`${codigo} esgotado`}>
        <span aria-hidden="true">Esgotado</span>
        {TAMANHOS.map((ml) => (
          <Chave
            key={ml}
            rotulo={`${ml} mL`}
            nome={`${codigo} ${ml} mL esgotado`}
            ligada={esgotado.includes(ml)}
            ocupada={rodando}
            aoMudar={(sim) => marcar(ml, sim)}
          />
        ))}
      </div>
      <button
        type="button"
        className="em-texto"
        aria-label={`Editar ${codigo}`}
        onClick={() => aoEditar(codigo)}
      >
        Editar
      </button>
      {erro && <Falha texto={erro.mensagem} />}
    </li>
  );
}
