import { Botao } from "./Botao";
import { IconeFechar } from "./Icones";

type Props = { aoFechar: () => void; className?: string };

export function BotaoFechar({ aoFechar, className = "" }: Props) {
  return (
    <Botao variante="contorno" className={`botao-icone ${className}`.trim()} onClick={aoFechar}>
      <IconeFechar />
      <span className="vh">Fechar</span>
    </Botao>
  );
}
