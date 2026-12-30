import { useId } from "react";
import { reais } from "../../../modelo/dinheiro";
import type { useCatalogoDoPainel } from "../../controle/catalogo";
import {
  tipoAtual,
  valorEscrito,
  valorSugerido,
  type Conferencia,
  type Erros,
  type Tabelas,
} from "../../modelo/fechamento";
import { diaDe, PRIMEIRO_DIA } from "../../modelo/periodo";
import { NOME_DO_TIPO } from "../../modelo/texto";
import { escreverValor, lerValor } from "../../modelo/valor";
import { Campo } from "./Campo";
import { CampoValor } from "./CampoValor";
import "./CamposDaVenda.css";
import { EditorDeItens } from "./EditorDeItens";
import { Falha } from "./Falha";
import { Opcoes } from "./Opcoes";

const TIPOS = [
  ["varejo", NOME_DO_TIPO.varejo],
  ["atacado", NOME_DO_TIPO.atacado],
] as const;

type Props = {
  dados: Conferencia;
  erros: Erros;
  mudar: (mudanca: Partial<Conferencia>) => void;
};

type PropsDosItens = Props & { catalogo: ReturnType<typeof useCatalogoDoPainel> };

export function ItensDaVenda({ dados, erros, mudar, catalogo }: PropsDosItens) {
  return (
    <>
      <EditorDeItens
        itens={dados.itens}
        // o valor sugerido muda junto, e o erro dele deixa de valer
        aoMudar={(itens) => mudar({ itens, valor: dados.valor })}
        perfumes={catalogo.dados?.perfumes ?? []}
        erro={erros.itens}
      />
      {catalogo.erro && <Falha texto={catalogo.erro.mensagem} aoTentar={catalogo.recarregar} />}
    </>
  );
}

export function ValorDaVenda({ dados, erros, mudar, tabelas }: Props & { tabelas: Tabelas }) {
  const escrito = valorEscrito(dados, tabelas);
  const sugerido = valorSugerido(dados, tabelas);
  return (
    <CampoValor
      rotulo="Valor da venda"
      texto={escrito}
      aoMudar={(valor) => mudar({ valor })}
      erro={erros.valor}
    >
      {sugerido !== null && lerValor(escrito) !== sugerido && (
        <button
          type="button"
          className="em-texto"
          onClick={() => mudar({ valor: escreverValor(sugerido) })}
        >
          Usar {reais(sugerido)}
        </button>
      )}
      {tipoAtual(dados) === "atacado" && sugerido !== null && !erros.valor && (
        <p>É o preço do site. Se combinaram outro valor, mude aqui.</p>
      )}
    </CampoValor>
  );
}

export function TipoEData({ dados, erros, mudar }: Props) {
  return (
    <div className="tipo-e-data">
      <div className="campo">
        Tipo
        <Opcoes
          rotulo="Tipo da venda"
          opcoes={TIPOS}
          valor={tipoAtual(dados)}
          // o valor sugerido muda junto, e o erro dele deixa de valer
          aoMudar={(tipo) => mudar({ tipo, valor: dados.valor })}
          erro={erros.tipo}
        />
      </div>
      <Campo
        rotulo="Data da venda"
        type="date"
        min={PRIMEIRO_DIA}
        max={diaDe(new Date())}
        value={dados.data}
        aoMudar={(data) => mudar({ data })}
        erro={erros.data}
      />
    </div>
  );
}

export function Observacao({ dados, erros, mudar }: Props) {
  const id = useId();
  return (
    <div className="campo">
      <label htmlFor={id}>Observação, se quiser</label>
      <textarea
        id={id}
        rows={2}
        maxLength={500}
        aria-invalid={Boolean(erros.observacao)}
        aria-describedby={`${id}-erro`}
        value={dados.observacao}
        onChange={(evento) => mudar({ observacao: evento.target.value })}
      />
      <p id={`${id}-erro`} className="erro-do-campo">
        {erros.observacao}
      </p>
    </div>
  );
}
