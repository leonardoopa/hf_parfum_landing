import { linkWhatsapp, MENSAGEM_DE_DUVIDA, MENSAGEM_DE_REVENDA } from "../../modelo/mensagem";
import { useCatalogo } from "./contexto";
import { useRota } from "./rota";

export const EM_OUTRA_ABA = { target: "_blank", rel: "noopener noreferrer" };

/** A conversa já começa com o assunto da aba: dúvida no Cliente, revenda no Atacado. */
export function useLinkDoWhatsapp(): string {
  const { whatsapp } = useCatalogo();
  const atacado = useRota() === "atacado";
  return linkWhatsapp(whatsapp, atacado ? MENSAGEM_DE_REVENDA : MENSAGEM_DE_DUVIDA);
}
