import type { CSSProperties } from "react";
import { reais } from "../../../modelo/dinheiro";
import { navegar } from "../../controle/rotas";
import { useTelaDeResumo } from "../../controle/telas/resumo";
import { PEDIDOS_AGUARDANDO } from "../../modelo/telas";
import { contar, contarUnidades, NOME_DO_CANAL, NOME_DO_TIPO } from "../../modelo/texto";
import type { Resumo as Numeros } from "../../modelo/tipos";
import { Barras } from "../pecas/Barras";
import { Espera } from "../pecas/Espera";
import { NovaVenda } from "../pecas/NovaVenda";
import { Periodo } from "../pecas/Periodo";
import "./Resumo.css";

const doMaior = <T extends { total: number }>(lista: T[]) =>
  [...lista].sort((a, b) => b.total - a.total);

function Total({ numeros, periodo }: { numeros: Numeros; periodo: string }) {
  const valor = reais(numeros.total);
  return (
    <section className="total">
      <h2>Total vendido</h2>
      <p className="total-valor" style={{ "--letras": valor.length } as CSSProperties}>
        {valor}
      </p>
      <p>{`${contar(numeros.vendas, "venda")}, ${contarUnidades(numeros.unidades)}`}</p>
      <p className="total-periodo">{periodo}</p>
    </section>
  );
}

function SemVenda({ periodo }: { periodo: string }) {
  return (
    <section className="sem-venda">
      <h2>Nenhuma venda neste período.</h2>
      <p className="total-periodo">{periodo}</p>
      <p>Vendeu fora do site? Lance a venda para ela entrar no total.</p>
      <NovaVenda />
    </section>
  );
}

function Aguardando({ quantos }: { quantos: number }) {
  return (
    <a className="aguardando" href={PEDIDOS_AGUARDANDO} onClick={navegar}>
      <strong>
        {quantos
          ? contar(quantos, "pedido aguardando", "pedidos aguardando")
          : "Nenhum pedido aguardando"}
      </strong>
      <span>Ver</span>
    </a>
  );
}

function Divisoes({ numeros }: { numeros: Numeros }) {
  const { total, por_canal, por_tipo, mais_vendidos } = numeros;
  const maior = mais_vendidos[0]?.unidades ?? 1;
  return (
    <div className="divisoes">
      <Barras
        titulo="Mais vendidos"
        linhas={mais_vendidos.map(({ codigo, ref, unidades }) => ({
          chave: codigo,
          nome: (
            <>
              <b>{codigo}</b> {ref}
            </>
          ),
          valor: contarUnidades(unidades),
          parte: unidades / maior,
        }))}
      />
      <Barras
        titulo="Por canal"
        linhas={doMaior(por_canal).map((canal) => ({
          chave: canal.canal,
          nome: NOME_DO_CANAL[canal.canal],
          valor: reais(canal.total),
          detalhe: contar(canal.vendas, "venda"),
          parte: canal.total / total,
        }))}
      />
      <Barras
        titulo="Varejo e atacado"
        linhas={doMaior(por_tipo).map((tipo) => ({
          chave: tipo.tipo,
          nome: NOME_DO_TIPO[tipo.tipo],
          valor: reais(tipo.total),
          detalhe: `${contar(tipo.vendas, "venda")}, ${contarUnidades(tipo.unidades)}`,
          parte: tipo.total / total,
        }))}
      />
    </div>
  );
}

type PropsDoConteudo = { numeros: Numeros; extenso: string; apagado: boolean };

function Conteudo({ numeros, extenso, apagado }: PropsDoConteudo) {
  return (
    <div className="resumo-numeros" aria-busy={apagado}>
      {numeros.vendas ? (
        <Total numeros={numeros} periodo={extenso} />
      ) : (
        <SemVenda periodo={extenso} />
      )}
      <Aguardando quantos={numeros.aguardando} />
      {numeros.vendas > 0 && <Divisoes numeros={numeros} />}
    </div>
  );
}

export function Resumo() {
  const { periodo, mudarPeriodo, busca } = useTelaDeResumo();
  return (
    <div className="resumo">
      <h1>Resumo</h1>
      <Periodo valor={periodo} aoMudar={mudarPeriodo} />
      <Espera busca={busca} />
      {busca.dados && <Conteudo {...busca.dados} apagado={busca.trocando} />}
    </div>
  );
}
