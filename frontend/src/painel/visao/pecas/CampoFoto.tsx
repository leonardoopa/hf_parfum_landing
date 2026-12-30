import { useEffect, useId, useRef, type ChangeEvent } from "react";
import { NAO_E_FOTO, problemaDaFoto, TIPOS_ACEITOS, type Foto } from "../../modelo/foto";
import "./CampoFoto.css";

function Previa({ arquivo, aoFalhar }: { arquivo: File; aoFalhar: () => void }) {
  const imagem = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const endereco = URL.createObjectURL(arquivo);
    imagem.current!.src = endereco;
    return () => URL.revokeObjectURL(endereco);
  }, [arquivo]);
  return <img ref={imagem} alt="Prévia da foto escolhida" onError={aoFalhar} />;
}

type PropsDoQuadro = { atual: string | null; foto: Foto; aoFalhar: () => void };

function Quadro({ atual, foto, aoFalhar }: PropsDoQuadro) {
  if (foto instanceof File) return <Previa arquivo={foto} aoFalhar={aoFalhar} />;
  if (atual && foto !== "tirar") return <img src={atual} alt="Foto atual" />;
  return <p>Sem foto</p>;
}

type Props = {
  atual: string | null;
  foto: Foto;
  aoEscolher: (foto: Foto) => void;
  /** O arquivo não serve: volta a valer a foto atual. */
  aoRecusar: (problema: string) => void;
  erro?: string;
};

export function CampoFoto({ atual, foto, aoEscolher, aoRecusar, erro }: Props) {
  const id = useId();
  const campo = useRef<HTMLInputElement>(null);
  const temFoto = foto ? foto !== "tirar" : Boolean(atual);

  const escolher = ({ target }: ChangeEvent<HTMLInputElement>) => {
    const arquivo = target.files?.[0];
    // vazio, o campo avisa de novo mesmo que o próximo arquivo seja o mesmo
    target.value = "";
    if (!arquivo) return;
    const problema = problemaDaFoto(arquivo);
    if (problema) aoRecusar(problema);
    else aoEscolher(arquivo);
  };

  const tirar = () => {
    aoEscolher("tirar");
    // este botão some, e levaria o foco junto
    campo.current?.focus();
  };

  return (
    <div className="campo campo-foto">
      <label htmlFor={id}>Foto do perfume original</label>
      <div className="foto-quadro">
        <Quadro atual={atual} foto={foto} aoFalhar={() => aoRecusar(NAO_E_FOTO)} />
      </div>
      <div className="foto-acoes">
        <input
          ref={campo}
          id={id}
          type="file"
          className="vh"
          accept={TIPOS_ACEITOS}
          aria-invalid={Boolean(erro)}
          aria-describedby={`${id}-ajuda`}
          onChange={escolher}
        />
        <label htmlFor={id} className="botao botao-contorno">
          {temFoto ? "Trocar foto" : "Escolher foto"}
        </label>
        {temFoto && (
          <button type="button" className="em-texto" onClick={tirar}>
            Tirar foto
          </button>
        )}
      </div>
      <p id={`${id}-ajuda`} className={erro ? "erro-do-campo" : "ajuda-do-campo"}>
        {erro ?? "JPEG, PNG ou WebP, até 8 MB."}
      </p>
    </div>
  );
}
