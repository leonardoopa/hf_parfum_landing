import { Botao } from "../../../visao/Botao";
import { abrirNovaVenda } from "../../controle/vendas";
import { NOVA_VENDA } from "../../modelo/telas";

export function NovaVenda() {
  return (
    <Botao href={NOVA_VENDA} onClick={abrirNovaVenda}>
      Nova venda
    </Botao>
  );
}
