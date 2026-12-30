import { Botao } from "../../ui/Botao";
import { navegar, NOVA_VENDA } from "../rotas";
import { abandonarVendas } from "../vendas";

/** Abre o formulário sempre vazio: só recarregar a página traz o rascunho de volta. */
export function NovaVenda() {
  return (
    <Botao
      href={NOVA_VENDA}
      onClick={(evento) => {
        abandonarVendas();
        navegar(evento);
      }}
    >
      Nova venda
    </Botao>
  );
}
