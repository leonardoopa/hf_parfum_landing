import { acrescentar, buscar, type Colecao, type Paginas } from "../modelo/lista";
import { useCarregamento } from "./carregamento";

/** Lista do servidor, em páginas. Mudar o filtro recomeça da primeira. */
export function useLista<T extends { id: number }, Filtro extends object>(
  colecao: Colecao<T, Filtro>,
  filtro: Filtro,
) {
  const { dados, alterar, ...lista } = useCarregamento(
    JSON.stringify(filtro),
    (naTela?: Paginas<T, Filtro>) => buscar(colecao, filtro, naTela),
  );

  const buscarMais = async () => {
    const seguinte = await colecao.pagina(filtro, dados?.proximo);
    alterar((atual) => acrescentar(atual, { ...seguinte, filtro }, colecao.compara));
  };

  const temMais = !lista.trocando && Boolean(dados?.proximo);
  return { ...lista, itens: dados?.itens, temMais, buscarMais, alterar };
}
