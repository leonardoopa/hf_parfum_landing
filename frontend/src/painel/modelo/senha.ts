import type { ErrosDe } from "./tipos";

export type Senhas = { atual: string; nova: string; repetida: string };

export const SENHAS_VAZIAS: Senhas = { atual: "", nova: "", repetida: "" };
const MENOR_SENHA = 10;
const MAIOR_SENHA = 200;

export function errosDasSenhas({ atual, nova, repetida }: Senhas): ErrosDe<Senhas> {
  // conta letras como o servidor: um símbolo composto vale um, e não dois
  const letras = [...nova].length;
  const foraDosLimites = letras < MENOR_SENHA || letras > MAIOR_SENHA;
  return {
    ...(!atual && { atual: "Digite a senha atual." }),
    ...(foraDosLimites && { nova: "Use de 10 a 200 caracteres." }),
    ...(repetida !== nova && { repetida: "As duas senhas novas não são iguais." }),
  };
}
