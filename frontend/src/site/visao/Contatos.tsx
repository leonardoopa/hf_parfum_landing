import { INSTAGRAM, telefone } from "../../modelo/contato";
import { IconeInstagram, IconeWhatsapp } from "../../visao/Icones";
import { useCatalogo } from "../controle/contexto";
import { EM_OUTRA_ABA, useLinkDoWhatsapp } from "../controle/usarContato";
import "./Contatos.css";

export function Contatos() {
  const { whatsapp } = useCatalogo();
  const conversa = useLinkDoWhatsapp();
  return (
    <ul className="contatos">
      <li>
        <a href={conversa} {...EM_OUTRA_ABA}>
          <IconeWhatsapp />
          <span className="vh">WhatsApp</span> {telefone(whatsapp)}{" "}
          <span className="vh">(abre em outra aba)</span>
        </a>
      </li>
      <li>
        <a href={INSTAGRAM.link} {...EM_OUTRA_ABA}>
          <IconeInstagram />
          <span className="vh">Instagram</span> {INSTAGRAM.usuario}{" "}
          <span className="vh">(abre em outra aba)</span>
        </a>
      </li>
    </ul>
  );
}
