import type { ReactNode } from "react";
import frascoBranco from "../../../assets/frasco-branco-p.webp";
import frascoPreto from "../../../assets/frasco-preto-p.webp";
import { reais } from "../../../modelo/dinheiro";
import { faltam, total, unidades } from "../../../modelo/sacola";
import type { Catalogo, Item, Perfume, Precos } from "../../../modelo/tipos";
import { Logo } from "../../../visao/Logo";
import type { Exemplo } from "../../modelo/exemploDePedido";
import "./TelasDoCelular.css";

function Tela(props: { nome: string; descricao: string; children: ReactNode }) {
  return (
    <div className={`tela tela-${props.nome}`} role="img" aria-label={props.descricao}>
      <div className="tela-conteudo" aria-hidden="true">
        {props.children}
      </div>
    </div>
  );
}

function Frasco({ genero }: { genero: Perfume["genero"] | undefined }) {
  const imagem = genero === "f" ? frascoBranco : frascoPreto;
  return <img src={imagem} alt="" width="384" height="640" loading="lazy" />;
}

/** Valores que se sucedem no mesmo lugar. Fora da cena, só o último aparece. */
function Sequencia({ valores }: { valores: string[] }) {
  return (
    <span className="tela-sequencia">
      {valores.map((valor, i) => (
        <span key={i}>{valor}</span>
      ))}
    </span>
  );
}

export function TelaBusca({ exemplo, precos }: { exemplo: Exemplo; precos: Precos }) {
  const { busca, achado, outros } = exemplo;
  return (
    <Tela
      nome="busca"
      descricao={`Exemplo de busca: ${busca} encontra o ${achado.codigo}, ${achado.ref}.`}
    >
      <div className="tela-topo">
        <Logo variante="cabecalho" />
      </div>
      <div className="tela-campo">
        {[...busca].map((letra, i) => (
          <span key={i} className="tela-letra">
            {letra}
          </span>
        ))}
        <i />
      </div>
      <div className="tela-cartao tela-solta">
        <div className="tela-placa">
          <Frasco genero={achado.genero} />
        </div>
        <div className="tela-perfume">
          <b className="tela-codigo">{achado.codigo}</b>
          <span>{achado.ref}</span>
          <small>{achado.notas}</small>
        </div>
        <div className="tela-precos">
          <span>
            100 mL <b>{reais(precos[100])}</b>
          </span>
          <span>
            30 mL <b>{reais(precos[30])}</b>
          </span>
        </div>
      </div>
      {outros.slice(0, 1).map(({ codigo, ref }) => (
        <div key={codigo} className="tela-outro">
          <b className="tela-codigo">{codigo}</b> {ref}
        </div>
      ))}
    </Tela>
  );
}

function Linha(props: { item: Item; catalogo: Catalogo; quantidades: number[] }) {
  const { codigo, ml } = props.item;
  const perfume = props.catalogo.perfumes.find((p) => p.codigo === codigo);
  const preco = (qtd: number) => reais(qtd * props.catalogo.precos[ml]);
  return (
    <div className="tela-item">
      <div className="tela-placa">
        <Frasco genero={perfume?.genero} />
      </div>
      <div>
        <b className="tela-codigo">{codigo}</b>
        <small>{perfume?.ref}</small>
        <small>
          {ml} mL, <Sequencia valores={props.quantidades.map((qtd) => `${qtd} un.`)} />
        </small>
      </div>
      <Sequencia valores={props.quantidades.map(preco)} />
    </div>
  );
}

const contar = (n: number) => `${n} ${n === 1 ? "perfume" : "perfumes"}`;

function falta(itens: Item[], minimo: number): string {
  const n = faltam(itens, minimo);
  return n === 0 ? "Atacado" : `${n === 1 ? "Falta" : "Faltam"} ${n} para o preço de atacado`;
}

export function TelaSacola({ exemplo, catalogo }: { exemplo: Exemplo; catalogo: Catalogo }) {
  const [primeiro, segundo] = exemplo.itens;
  const etapas: Item[][] = [[{ ...primeiro, qtd: 1 }], [primeiro], [primeiro, segundo]];
  const valor = reais(total(exemplo.itens, catalogo.precos));
  return (
    <Tela
      nome="sacola"
      descricao={`Exemplo de sacola: ${contar(unidades(exemplo.itens))}, total de ${valor}.`}
    >
      <div className="tela-topo tela-titulo">Sacola</div>
      <Linha item={primeiro} catalogo={catalogo} quantidades={[1, primeiro.qtd]} />
      <Linha item={segundo} catalogo={catalogo} quantidades={[segundo.qtd]} />
      <div className="tela-total tela-solta">
        <small>
          <Sequencia valores={etapas.map((itens) => falta(itens, catalogo.minimo_atacado))} />
        </small>
        <div>
          <Sequencia valores={etapas.map((itens) => contar(unidades(itens)))} />
          <b>
            <Sequencia valores={etapas.map((itens) => reais(total(itens, catalogo.precos)))} />
          </b>
        </div>
        <span className="tela-botao">Enviar pelo WhatsApp</span>
      </div>
    </Tela>
  );
}

/** Como o WhatsApp mostra o texto: em negrito o que está entre asteriscos. */
function comNegrito(texto: string): ReactNode[] {
  return texto.split("*").map((parte, i) => (i % 2 ? <b key={i}>{parte}</b> : parte));
}

export function TelaConversa({ exemplo }: { exemplo: Exemplo }) {
  return (
    <Tela nome="conversa" descricao={`Exemplo de mensagem enviada: ${exemplo.mensagem}`}>
      <div className="tela-topo">
        <Logo variante="cabecalho" />
      </div>
      <p className="tela-mensagem tela-solta">{comNegrito(exemplo.mensagem)}</p>
      <div className="tela-escrever">Mensagem</div>
    </Tela>
  );
}
