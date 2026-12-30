import { useState } from "react";
import { filtrar } from "../../../modelo/busca";
import { Botao } from "../../../visao/Botao";
import type { PerfumePainel } from "../../modelo/tipos";
import { Aviso } from "../pecas/Aviso";
import { Falha } from "../pecas/Falha";
import { LinhaDePerfume } from "../pecas/LinhaDePerfume";
import { Topo } from "../pecas/Topo";
import { usePerfumes } from "../../modelo/perfumes";
import { useRascunho } from "../../modelo/rascunho";
import { useAoVoltar } from "../../controle/requisicoes";
import { contar } from "../../modelo/texto";
import { FormularioDePerfume } from "./FormularioDePerfume";
import "./Perfumes.css";

const NOVO = "novo";

export function Perfumes() {
  const { perfumes, erro, carregando, recarregar, colocar, tirar } = usePerfumes();
  const [texto, setTexto] = useState("");
  const [aviso, setAviso] = useState<string | null>(null);
  /** O código do perfume no formulário, ou "novo". */
  const [aberto, setAberto] = useRascunho<string | null>("perfume-aberto", () => null);
  useAoVoltar(recarregar);

  const editado = perfumes?.find(({ codigo }) => codigo === aberto) ?? null;
  const achados = perfumes && filtrar(perfumes, { texto, genero: null });

  const abrir = (qual: string) => {
    setAviso(null);
    setAberto(qual);
  };
  const terminar = (perfume: PerfumePainel) => {
    colocar(perfume);
    if (aberto === NOVO) {
      setTexto("");
      setAviso(`Perfume ${perfume.codigo} incluído.`);
    }
    setAberto(null);
  };
  const apagar = (codigo: string) => {
    setAberto(null);
    tirar(codigo);
    setAviso(`Perfume ${codigo} apagado.`);
  };

  return (
    <div className="perfumes">
      <Topo titulo="Perfumes">
        <Botao onClick={() => abrir(NOVO)}>Novo perfume</Botao>
      </Topo>
      <label className="campo">
        Procurar perfume
        <input
          type="search"
          autoComplete="off"
          spellCheck={false}
          value={texto}
          onChange={(evento) => setTexto(evento.target.value)}
        />
      </label>
      {aviso && <Aviso key={aviso} frase={aviso} />}
      {erro && <Falha texto={erro.mensagem} aoTentar={recarregar} />}
      {!perfumes && carregando && <p className="carregando">Carregando…</p>}
      {achados && (
        <p className="perfumes-conta" role="status">
          {achados.length
            ? contar(achados.length, "perfume")
            : "Nenhum perfume com esse nome ou código."}
        </p>
      )}
      <ul aria-label="Perfumes">
        {achados?.map((perfume) => (
          <LinhaDePerfume
            key={perfume.codigo}
            perfume={perfume}
            aoMudar={colocar}
            aoEditar={abrir}
          />
        ))}
      </ul>
      {(aberto === NOVO || editado) && (
        <FormularioDePerfume
          key={aberto}
          perfume={editado}
          aoFechar={() => setAberto(null)}
          aoGravar={colocar}
          aoTerminar={terminar}
          aoApagar={apagar}
        />
      )}
    </div>
  );
}
