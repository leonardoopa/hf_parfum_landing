import { useEffect, useRef, useState, type RefObject } from "react";
import { reais } from "../../../modelo/dinheiro";
import { LIMITE_POR_ITEM, quantidade } from "../../../modelo/sacola";
import type { Ml, Perfume } from "../../../modelo/tipos";
import { Botao } from "../../../visao/Botao";
import { BotaoFechar } from "../../../visao/BotaoFechar";
import { Quantidade } from "../../../visao/Quantidade";
import { useCatalogo } from "../../controle/contexto";
import { Frasco } from "../Frasco";
import { useSacola } from "../../modelo/loja";
import "./EscolhaDeTamanho.css";

const TAMANHOS: Ml[] = [100, 30];

type Props = { perfume: Perfume | null; aoFechar: () => void };

/** Folha no celular, caixa no computador: o tamanho e a quantidade antes de ir para a sacola. */
export function EscolhaDeTamanho({ perfume, aoFechar }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  // o conteúdo fica enquanto a folha desce, e cada abertura começa do zero
  const [aberta, setAberta] = useState({ pedido: perfume, exibido: perfume, vez: 0 });
  if (perfume !== aberta.pedido) {
    setAberta({
      pedido: perfume,
      exibido: perfume ?? aberta.exibido,
      vez: perfume ? aberta.vez + 1 : aberta.vez,
    });
  }

  useEffect(() => {
    if (perfume && !dialogo.current?.open) dialogo.current?.showModal();
  }, [perfume]);

  return (
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- no teclado, Esc já fecha
    <dialog
      ref={dialogo}
      className="escolha"
      aria-labelledby="escolha-titulo"
      closedby="any"
      onClose={aoFechar}
      // o Safari ainda não tem `closedby`: tocar no fundo chega como toque no próprio diálogo
      onClick={(evento) => evento.target === dialogo.current && dialogo.current.close()}
    >
      {aberta.exibido && <Escolha key={aberta.vez} perfume={aberta.exibido} dialogo={dialogo} />}
    </dialog>
  );
}

type DaEscolha = { perfume: Perfume; dialogo: RefObject<HTMLDialogElement | null> };

function Escolha({ perfume, dialogo }: DaEscolha) {
  const { codigo, ref, notas, esgotado } = perfume;
  const { precos } = useCatalogo();
  const { itens, por } = useSacola();
  const [ml, setMl] = useState<Ml>(() => TAMANHOS.find((t) => !esgotado.includes(t)) ?? 100);
  const [pedida, setPedida] = useState(1);
  // a folha ainda recebe toques enquanto desce
  const feito = useRef(false);

  const semEstoque = esgotado.includes(ml);
  const sobra = LIMITE_POR_ITEM - quantidade(itens, codigo, ml);
  const qtd = Math.max(1, Math.min(pedida, sobra));
  const fechar = () => dialogo.current?.close();
  const porNaSacola = () => {
    if (feito.current) return;
    feito.current = true;
    por(codigo, ml, qtd);
    fechar();
  };

  return (
    <>
      <BotaoFechar className="escolha-fechar" aoFechar={fechar} />
      <Frascos perfume={perfume} />
      <div className="escolha-info">
        <h2 id="escolha-titulo">
          <span className="escolha-codigo">{codigo}</span> <span>Inspirado em {ref}</span>
        </h2>
        <p className="escolha-notas">{notas}</p>
        <fieldset className="escolha-tamanhos">
          <legend>Tamanho</legend>
          {TAMANHOS.map((opcao) => (
            <label key={opcao}>
              <input
                type="radio"
                name="tamanho"
                checked={ml === opcao && !esgotado.includes(opcao)}
                disabled={esgotado.includes(opcao)}
                onChange={() => setMl(opcao)}
              />
              <span>{opcao} mL</span>{" "}
              <b>{esgotado.includes(opcao) ? "Esgotado" : reais(precos[opcao])}</b>
            </label>
          ))}
        </fieldset>
      </div>
      <div className="escolha-rodape">
        <Aviso sobra={semEstoque ? LIMITE_POR_ITEM : sobra} pedida={pedida} />
        {!semEstoque && (
          <Quantidade
            valor={qtd}
            minimo={1}
            rotulo={`${codigo} de ${ml} mL`}
            desabilitado={sobra === 0}
            aoMudar={(nova) => setPedida(Math.min(nova, sobra))}
          />
        )}
        <Botao className="escolha-por" disabled={semEstoque || sobra === 0} onClick={porNaSacola}>
          {semEstoque
            ? "Esgotado"
            : `Pôr na sacola${sobra > 0 ? `, ${reais(qtd * precos[ml])}` : ""}`}
        </Botao>
      </div>
    </>
  );
}

/** Diz quando o limite por item aperta. */
function Aviso({ sobra, pedida }: { sobra: number; pedida: number }) {
  let texto = "";
  if (sobra === 0) {
    texto = `A sacola já tem ${LIMITE_POR_ITEM} unidades deste tamanho, o limite.`;
  } else if (sobra < LIMITE_POR_ITEM && pedida >= sobra) {
    const cabem = sobra === 1 ? "Cabe só mais 1" : `Cabem só mais ${sobra}`;
    texto = `${cabem}: o limite é ${LIMITE_POR_ITEM}.`;
  }
  return (
    <p className="escolha-limite" role="status">
      {texto}
    </p>
  );
}

/** O frasco HF em tamanho grande e, ao lado, o perfume em que ele foi inspirado. */
function Frascos({ perfume: { ref, genero, foto } }: { perfume: Perfume }) {
  const [falhou, setFalhou] = useState(false);
  return (
    <div className="escolha-frascos">
      <Frasco genero={genero} largura="(max-width: 760px) 180px, 300px" className="escolha-hf" />
      {foto && !falhou && (
        <figure className="escolha-inspiracao">
          <img src={foto} alt="" onError={() => setFalhou(true)} />
          <figcaption>{ref}</figcaption>
        </figure>
      )}
    </div>
  );
}
