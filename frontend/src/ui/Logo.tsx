import completa from "../assets/logo.svg?raw";
import marca from "../assets/marca-p.svg?raw";
import palavra from "../assets/palavra.svg?raw";
import "./Logo.css";

const DESENHOS = { cabecalho: [marca, palavra], completa: [completa] };

export function Logo({ variante }: { variante: keyof typeof DESENHOS }) {
  return (
    <span className={`logo logo-${variante}`} role="img" aria-label="HF Parfum">
      {DESENHOS[variante].map((svg, i) => (
        // os arquivos são do próprio projeto e precisam ficar no HTML para herdar a cor
        <span key={i} dangerouslySetInnerHTML={{ __html: svg }} />
      ))}
    </span>
  );
}
