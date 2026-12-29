import { useState, type CSSProperties } from "react";
import { reais } from "../../dominio/dinheiro";
import { Botao } from "../../ui/Botao";
import { api, type Resumo as Numeros } from "../api";
import { Barras } from "../pecas/Barras";
import { Falha } from "../pecas/Falha";
import { Periodo } from "../pecas/Periodo";
import { periodoDe, porExtenso } from "../periodo";
import { useCarregamento } from "../requisicoes";
import { navegar, NOVA_VENDA, PEDIDOS_AGUARDANDO } from "../rotas";
import { contar, contarUnidades, NOME_DO_CANAL, NOME_DO_TIPO } from "../texto";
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
      <Botao href={NOVA_VENDA} onClick={navegar}>
        Nova venda
      </Botao>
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
      <span>Ver pedidos</span>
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

export function Resumo() {
  const [periodo, setPeriodo] = useState(() => periodoDe("mes", new Date()));
  const chave = `${periodo.de}/${periodo.ate}`;
  const { dados, erro, carregando, recarregar } = useCarregamento(chave, () => api.resumo(periodo));
  const extenso = porExtenso(periodo);
  return (
    <div className="resumo">
      <h1>Resumo</h1>
      <Periodo valor={periodo} aoMudar={setPeriodo} />
      {erro && <Falha texto={erro.mensagem} aoTentar={recarregar} />}
      {!dados && carregando && <p className="carregando">Carregando…</p>}
      {dados && (
        <div className="resumo-numeros" aria-busy={carregando}>
          {dados.vendas ? (
            <Total numeros={dados} periodo={extenso} />
          ) : (
            <SemVenda periodo={extenso} />
          )}
          <Aguardando quantos={dados.aguardando} />
          {dados.vendas > 0 && <Divisoes numeros={dados} />}
        </div>
      )}
    </div>
  );
}
