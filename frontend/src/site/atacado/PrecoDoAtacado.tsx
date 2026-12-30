import { reais } from "../../dominio/dinheiro";
import { TAMANHOS } from "../../dominio/sacola";
import { useCatalogo } from "../contexto";
import "./PrecoDoAtacado.css";

/** Só os tamanhos com preço fechado. O valor dos outros é combinado no WhatsApp. */
export function PrecoDoAtacado() {
  const { precos_atacado: tabela } = useCatalogo();
  return TAMANHOS.map((ml) => {
    const preco = tabela[ml];
    if (preco === undefined) return null;
    return (
      <p key={ml} className="preco-atacado">
        <b>{reais(preco)}</b> <span>cada perfume de {ml} mL</span>
      </p>
    );
  });
}
