import { INSTAGRAM } from "../../modelo/contato";
import { IconeInstagram, IconeWhatsapp } from "../../visao/Icones";
import { EM_OUTRA_ABA, useLinkDoWhatsapp } from "../controle/usarContato";
import { useRecolhidos } from "../controle/usarRecolhidos";
import "./Baloes.css";

export function Baloes() {
  const whatsapp = useLinkDoWhatsapp();
  const { baloes, recolhidos } = useRecolhidos();
  return (
    <nav
      ref={baloes}
      className={recolhidos ? "baloes baloes-recolhidos" : "baloes"}
      aria-label="Falar com a loja"
    >
      <a className="balao balao-instagram" href={INSTAGRAM.link} {...EM_OUTRA_ABA}>
        <IconeInstagram />
        <span className="vh">Instagram da HF Parfum, {INSTAGRAM.usuario} (abre em outra aba)</span>
      </a>
      <a className="balao balao-whatsapp" href={whatsapp} {...EM_OUTRA_ABA}>
        <IconeWhatsapp />
        <span className="vh">Falar com a loja no WhatsApp (abre em outra aba)</span>
      </a>
    </nav>
  );
}
