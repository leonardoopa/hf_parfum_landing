import { Botao } from "../../../visao/Botao";
import { useTelaDePerfumes } from "../../controle/telas/perfumes";
import { contar } from "../../modelo/texto";
import { Aviso } from "../pecas/Aviso";
import { Espera } from "../pecas/Espera";
import { LinhaDePerfume } from "../pecas/LinhaDePerfume";
import { Topo } from "../pecas/Topo";
import { FormularioDePerfume } from "./FormularioDePerfume";
import "./Perfumes.css";

export function Perfumes() {
  const { busca, achados, texto, digitar, aviso, colocar, ...formulario } = useTelaDePerfumes();
  const { aberto, editado, incluir, editar, fechar, terminar, apagar } = formulario;
  return (
    <div className="perfumes">
      <Topo titulo="Perfumes">
        <Botao onClick={incluir}>Novo perfume</Botao>
      </Topo>
      <label className="campo">
        Procurar perfume
        <input
          type="search"
          autoComplete="off"
          spellCheck={false}
          value={texto}
          onChange={(evento) => digitar(evento.target.value)}
        />
      </label>
      {aviso && <Aviso key={aviso} frase={aviso} />}
      <Espera busca={busca} />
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
            aoEditar={editar}
          />
        ))}
      </ul>
      {aberto && (
        <FormularioDePerfume
          key={aberto}
          perfume={editado}
          aoFechar={fechar}
          aoGravar={colocar}
          aoTerminar={terminar}
          aoApagar={apagar}
        />
      )}
    </div>
  );
}
