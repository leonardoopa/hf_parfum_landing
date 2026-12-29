import { Logo } from "../ui/Logo";
import "./Rodape.css";

export function Rodape() {
  return (
    <footer className="rodape">
      <div className="largura">
        <div className="rodape-conteudo">
          <Logo variante="completa" />
          <p>
            HF Parfum não tem vínculo com as marcas citadas. Nomes e fotos dos originais servem
            apenas como referência olfativa.
          </p>
        </div>
      </div>
    </footer>
  );
}
