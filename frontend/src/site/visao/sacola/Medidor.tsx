import "./Medidor.css";

/** Quanto do mínimo do atacado já foi escolhido. O número está sempre escrito ao lado. */
export function Medidor({ soma, minimo }: { soma: number; minimo: number }) {
  return <progress className="medidor" aria-hidden="true" value={soma} max={minimo} />;
}
