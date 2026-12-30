import { Logo } from "../../visao/Logo";
import { Contatos } from "./Contatos";
import { Ligacao } from "./Ligacao";
import { useRota } from "../controle/rota";
import "./Rodape.css";

function SecoesDoSite() {
  // as seções só existem na página de Cliente
  const base = useRota() === "cliente" ? "" : "/";
  return (
    <nav className="rodape-secoes" aria-label="Seções do site">
      <a href={`${base}#perfumes`}>Perfumes</a>
      <a href={`${base}#como-funciona`}>Como funciona</a>
      <Ligacao para="/atacado">Atacado</Ligacao>
      <a href={`${base}#a-loja`}>A loja</a>
      <a href={`${base}#duvidas`}>Dúvidas</a>
    </nav>
  );
}

export function Rodape() {
  return (
    <footer className="rodape">
      <div className="largura">
        <div className="rodape-conteudo">
          <Logo variante="completa" />
          <Contatos />
          <SecoesDoSite />
          <div className="rodape-avisos">
            <p>Envio para todo o Brasil.</p>
            <p>
              Perfumes inspirados. A HF Parfum não tem vínculo com as marcas citadas: nomes e fotos
              delas servem só como referência de cheiro.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
