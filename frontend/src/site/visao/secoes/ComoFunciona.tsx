import { useMemo, useRef } from "react";
import { reais } from "../../../modelo/dinheiro";
import type { Catalogo } from "../../../modelo/tipos";
import { useCatalogo } from "../../controle/contexto";
import { Celular } from "./Celular";
import { exemploDePedido, type Exemplo } from "../../modelo/exemploDePedido";
import { TelaBusca, TelaConversa, TelaSacola } from "./TelasDoCelular";
import { useSecaoPresa } from "../../controle/usarSecaoPresa";
import "./secao.css";
import "./ComoFunciona.css";
import "./SecaoPresa.css";

const carregarCena = () => import("./cenaDoCelular").then(({ montarCena }) => montarCena);

function passosDe(catalogo: Catalogo, exemplo: Exemplo) {
  const { perfumes, precos } = catalogo;
  return [
    {
      nome: "Procurar",
      titulo: "Procure pelo nome que você conhece.",
      texto: `São ${perfumes.length} perfumes, masculinos e femininos. Não precisa decorar código.`,
      tela: <TelaBusca key="busca" exemplo={exemplo} precos={precos} />,
    },
    {
      nome: "Escolher",
      titulo: "Escolha o tamanho e a quantidade.",
      texto: `100 mL por ${reais(precos[100])} e 30 mL por ${reais(precos[30])}. O preço é o mesmo para todos os perfumes.`,
      tela: <TelaSacola key="sacola" exemplo={exemplo} catalogo={catalogo} />,
    },
    {
      nome: "Enviar",
      titulo: "Envie o pedido pronto.",
      texto:
        "A sacola abre o WhatsApp com tudo escrito. Pagamento e entrega você combina com a loja.",
      tela: <TelaConversa key="conversa" exemplo={exemplo} />,
    },
  ];
}

type Passo = ReturnType<typeof passosDe>[number];

function CelularPreso({ passos }: { passos: Passo[] }) {
  return (
    <>
      <div className="como-andamento" aria-hidden="true">
        <i />
        {passos.map(({ nome }) => (
          <span key={nome}>{nome}</span>
        ))}
      </div>
      <div className="como-celular">
        <div className="como-luz" />
        <Celular>{passos.map(({ tela }) => tela)}</Celular>
      </div>
    </>
  );
}

export function ComoFunciona() {
  const catalogo = useCatalogo();
  const secao = useRef<HTMLElement>(null);
  const presa = useSecaoPresa(secao, carregarCena);
  const exemplo = useMemo(() => exemploDePedido(catalogo), [catalogo]);
  if (!exemplo) return null;

  const passos = passosDe(catalogo, exemplo);
  return (
    <section
      id="como-funciona"
      className="como"
      ref={secao}
      data-presa={presa || undefined}
      aria-labelledby="como-titulo"
    >
      <div className="largura">
        <h2 id="como-titulo" className="secao-filete">
          Como funciona
        </h2>
      </div>
      <div className="como-trilho">
        <div className="como-palco">
          <div className="como-cena largura">
            <ol className="como-passos">
              {passos.map(({ nome, titulo, texto, tela }) => (
                <li key={nome} className="como-passo">
                  <h3>{titulo}</h3>
                  <p>{texto}</p>
                  {!presa && <Celular>{tela}</Celular>}
                </li>
              ))}
            </ol>
            {presa && <CelularPreso passos={passos} />}
          </div>
        </div>
      </div>
    </section>
  );
}
