import { Botao } from "../../../visao/Botao";
import { navegar } from "../../controle/rotas";
import { NOVA_VENDA } from "../../modelo/telas";
import { abandonarVendas } from "../../controle/vendas";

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
