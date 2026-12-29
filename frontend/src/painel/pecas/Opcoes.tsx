import "./Opcoes.css";

type Props<T extends string> = {
  rotulo: string;
  opcoes: readonly (readonly [valor: T, nome: string])[];
  valor: T;
  aoMudar: (valor: T) => void;
};

/** Uma escolha entre poucas, todas à vista. */
export function Opcoes<T extends string>({ rotulo, opcoes, valor, aoMudar }: Props<T>) {
  return (
    <div className="opcoes" role="group" aria-label={rotulo}>
      {opcoes.map(([opcao, nome]) => (
        <button
          key={opcao}
          type="button"
          aria-pressed={opcao === valor}
          onClick={() => aoMudar(opcao)}
        >
          {nome}
        </button>
      ))}
    </div>
  );
}
