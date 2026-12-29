import { useEffect, useId, useState } from "react";
import { reais } from "../../dominio/dinheiro";
import type { Precos } from "../../dominio/tipos";
import { Botao } from "../../ui/Botao";
import { api, type Fechamento, type Pedido, type Venda } from "../api";
import {
  fechar,
  tipoAtual,
  valorEscrito,
  valorSugerido,
  type Conferencia as Dados,
  type Erros,
} from "../fechamento";
import { CampoValor } from "../pecas/CampoValor";
import { EditorDeItens } from "../pecas/EditorDeItens";
import { Falha } from "../pecas/Falha";
import { Folha } from "../pecas/Folha";
import { Opcoes } from "../pecas/Opcoes";
import { diaDe, PRIMEIRO_DIA, quando } from "../periodo";
import { seConflito, useAcao, useCarregamento } from "../requisicoes";
import { avisoDeTotal, NOME_DO_TIPO } from "../texto";
import { escreverValor, lerValor } from "../valor";
import "./Conferencia.css";

const TIPOS = [
  ["varejo", NOME_DO_TIPO.varejo],
  ["atacado", NOME_DO_TIPO.atacado],
] as const;

const SEM_PRECOS: Precos = { 100: 0, 30: 0 };

/** Vale o preço da época do pedido. O atual serve só para o tamanho que ele não tinha. */
function precosPara(pedido: Pedido, atuais: Precos = SEM_PRECOS): Precos {
  const daEpoca = Object.fromEntries(pedido.itens.map(({ ml, preco }) => [ml, preco]));
  return { ...atuais, ...daEpoca };
}

const inicial = (pedido: Pedido): Dados => ({
  itens: pedido.itens,
  tipo: null,
  valor: null,
  data: diaDe(new Date(pedido.criado_em)),
  observacao: "",
});

type Props = {
  pedido: Pedido;
  aoFechar: () => void;
  aoVender: (venda: Venda) => void;
  /** O pedido já estava vendido: em outra aba, por exemplo. */
  aoConflito: () => void;
};

export function Conferencia({ pedido, aoFechar, aoVender, aoConflito }: Props) {
  const idDoBotao = useId();
  const [dados, setDados] = useState(() => inicial(pedido));
  const [erros, setErros] = useState<Erros>({});
  const [recusas, setRecusas] = useState(0);
  const catalogo = useCarregamento("perfumes", api.perfumes);
  const { rodando, erro, rodar, esquecerErro } = useAcao((fechamento: Fechamento) =>
    api.marcarVendido(pedido.id, fechamento).then(aoVender).catch(seConflito(aoConflito)),
  );

  useEffect(() => {
    if (!recusas && !erro) return;
    const campo = document.querySelector<HTMLElement>('dialog [aria-invalid="true"]');
    (campo ?? document.getElementById(idDoBotao))?.focus();
  }, [recusas, erro, idDoBotao]);

  const precos = precosPara(pedido, catalogo.dados?.precos);
  const escrito = valorEscrito(dados, precos);
  const sugerido = valorSugerido(dados, precos);
  const hoje = diaDe(new Date());
  const aviso = avisoDeTotal(pedido);
  const noCampo = erro?.campo && erro.campo in dados ? { [erro.campo]: erro.mensagem } : {};
  const errosDosCampos: Erros = { ...noCampo, ...erros };
  const falhaGeral = erro && !Object.keys(noCampo).length ? erro.mensagem : null;

  const mudar = (mudanca: Partial<Dados>) => {
    setDados({ ...dados, ...mudanca });
    const restantes = Object.entries(erros).filter(([campo]) => !(campo in mudanca));
    setErros(Object.fromEntries(restantes));
    esquecerErro();
  };

  const confirmar = () => {
    const { fechamento, erros: novos } = fechar(dados, precos, hoje);
    setErros(novos);
    if (fechamento) void rodar(fechamento);
    else setRecusas(recusas + 1);
  };

  return (
    <Folha
      titulo="Conferir venda"
      subtitulo={`Pedido ${pedido.codigo}. ${quando(pedido.criado_em, new Date())}`}
      aoFechar={aoFechar}
      ocupada={rodando}
      rodape={
        <>
          {falhaGeral && <Falha texto={falhaGeral} />}
          <Botao id={idDoBotao} disabled={rodando} onClick={confirmar}>
            {falhaGeral ? "Tentar de novo" : "Confirmar venda"}
          </Botao>
        </>
      }
    >
      {aviso && <p className="conferencia-aviso">{aviso}</p>}
      <CampoValor
        rotulo="Valor da venda"
        texto={escrito}
        aoMudar={(valor) => mudar({ valor })}
        erro={errosDosCampos.valor}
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
        {tipoAtual(dados) === "atacado" && !errosDosCampos.valor && (
          <p>No atacado, digite o valor que vocês combinaram.</p>
        )}
      </CampoValor>
      <EditorDeItens
        itens={dados.itens}
        aoMudar={(itens) => mudar({ itens })}
        perfumes={catalogo.dados?.perfumes ?? []}
        erro={errosDosCampos.itens}
      />
      {catalogo.erro && <Falha texto={catalogo.erro.mensagem} aoTentar={catalogo.recarregar} />}
      <div className="conferencia-dupla">
        <div className="campo">
          Tipo
          <Opcoes
            rotulo="Tipo da venda"
            opcoes={TIPOS}
            valor={tipoAtual(dados)}
            aoMudar={(tipo) => mudar({ tipo })}
          />
        </div>
        <div className="campo">
          <label htmlFor={`${idDoBotao}-data`}>Data da venda</label>
          <input
            id={`${idDoBotao}-data`}
            type="date"
            min={PRIMEIRO_DIA}
            max={hoje}
            aria-invalid={Boolean(errosDosCampos.data)}
            aria-describedby={`${idDoBotao}-erro`}
            value={dados.data}
            onChange={(evento) => mudar({ data: evento.target.value })}
          />
          <p id={`${idDoBotao}-erro`} className="erro-do-campo">
            {errosDosCampos.data}
          </p>
        </div>
      </div>
      <label className="campo">
        Observação, se quiser
        <textarea
          rows={2}
          maxLength={500}
          value={dados.observacao}
          onChange={(evento) => mudar({ observacao: evento.target.value })}
        />
      </label>
    </Folha>
  );
}
