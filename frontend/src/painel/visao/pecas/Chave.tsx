import "./Chave.css";

type Props = {
  rotulo: string;
  /** O nome para quem usa leitor de tela, quando o rótulo só faz sentido na linha. */
  nome?: string;
  ligada: boolean;
  aoMudar: (ligada: boolean) => void;
  /** Gravando: continua com o foco, mas não aceita outra mudança. */
  ocupada?: boolean;
  id?: string;
};

/** Liga e desliga. */
export function Chave({ rotulo, nome, ligada, aoMudar, ocupada, id }: Props) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      className="chave"
      aria-checked={ligada}
      aria-label={nome}
      aria-disabled={ocupada}
      onClick={() => ocupada || aoMudar(!ligada)}
    >
      <span className="chave-trilho" aria-hidden="true" />
      {rotulo}
    </button>
  );
}
