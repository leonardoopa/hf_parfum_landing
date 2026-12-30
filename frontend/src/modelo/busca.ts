import type { Genero, Perfume } from "./tipos";

const DESTAQUES = "HF05,HF21,HF01,HF20,HF13,HF45,HF44,HF25,HF12,HF33,HF48,HF31".split(",");

export function normalizar(texto: string): string {
  return texto
    .normalize("NFKD")
    .replace(/[\u0300-\u036f'’‘´`]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const numeroDe = (codigo: string) => Number(codigo.slice(2));

export function emDestaque(perfumes: Perfume[]): Perfume[] {
  const posicao = ({ codigo }: Perfume) => {
    const indice = DESTAQUES.indexOf(codigo);
    return indice < 0 ? DESTAQUES.length : indice;
  };
  return [...perfumes].sort(
    (a, b) => posicao(a) - posicao(b) || numeroDe(a.codigo) - numeroDe(b.codigo),
  );
}

/** Separa letra de número, para "n5" e "212vip" valerem como duas palavras. */
function palavras(texto: string): string {
  return normalizar(texto).replace(/([a-z])(?=\d)|(\d)(?=[a-z])/g, "$1$2 ");
}

function palavrasDe({ ref, notas, codigo }: Perfume): string[] {
  const texto = palavras(`${ref} ${notas}`).split(" ");
  return [...texto, codigo.toLowerCase(), codigo.slice(2), String(numeroDe(codigo))];
}

// Termo curto só vale como começo, para "5" não achar qualquer número que tenha 5.
function contem(palavra: string, termo: string): boolean {
  return termo.length < 3 ? palavra.startsWith(termo) : palavra.includes(termo);
}

function tolerancia(termo: string): number {
  if (/\d/.test(termo) || termo.length < 4) return 0;
  return termo.length < 7 ? 1 : 2;
}

/** Distâncias de edição, com troca de vizinhas, entre o termo e cada começo da palavra. */
function distancias(termo: string, palavra: string): number[] {
  let antes: number[] = [];
  let linha = Array.from({ length: palavra.length + 1 }, (_, j) => j);
  for (let i = 1; i <= termo.length; i++) {
    const nova = [i];
    for (let j = 1; j <= palavra.length; j++) {
      const troca = termo[i - 1] === palavra[j - 1] ? 0 : 1;
      let custo = Math.min(linha[j]! + 1, nova[j - 1]! + 1, linha[j - 1]! + troca);
      if (termo[i - 1] === palavra[j - 2] && termo[i - 2] === palavra[j - 1]) {
        custo = Math.min(custo, antes[j - 2]! + 1);
      }
      nova.push(custo);
    }
    [antes, linha] = [linha, nova];
  }
  return linha;
}

const parecida = (palavra: string, termo: string) =>
  contem(palavra, termo) || Math.min(...distancias(termo, palavra)) <= tolerancia(termo);

// "sovage" é "sauvage": em seis letras, dois erros só valem contra a palavra inteira e entre as
// mesmas pontas. Sem isso, "canela" acha "chanel" e "vanila" acha "valaya".
const parecidaDeLonge = (palavra: string, termo: string) =>
  parecida(palavra, termo) ||
  (termo.length === 6 &&
    termo[0] === palavra[0] &&
    termo.at(-1) === palavra.at(-1) &&
    distancias(termo, palavra).at(-1)! <= 2);

// Um algarismo no meio de outras palavras é do nome: "1 million" não é começo do código 19.
function comTodos<P extends Perfume>(
  perfumes: P[],
  termos: string[],
  bate: typeof contem,
  alvosDe = palavrasDe,
): P[] {
  const algarismoNoNome = (termo: string) => termos.length > 1 && /^\d$/.test(termo);
  return perfumes.filter((perfume) => {
    const alvos = alvosDe(perfume);
    return termos.every((termo) =>
      alvos.some((alvo) => (algarismoNoNome(termo) ? alvo === termo : bate(alvo, termo))),
    );
  });
}

/** "goodgirl" e "onemillion": o nome digitado sem espaço, com a mesma tolerância a erro. */
function digitadosJuntos<P extends Perfume>(perfumes: P[], consulta: string): P[] {
  const junto = consulta.replaceAll(" ", "");
  if (junto.length < 6) return [];
  const nome = ({ ref }: Perfume) => [palavras(ref).replaceAll(" ", "")];
  const exatos = comTodos(perfumes, [junto], contem, nome);
  return exatos.length ? exatos : comTodos(perfumes, [junto], parecida, nome);
}

function porTexto<P extends Perfume>(perfumes: P[], texto: string): P[] {
  // "hf 5" é um código, não duas palavras
  const consulta = palavras(texto).replace(/\bhf (?=\d)/g, "hf");
  if (!consulta) return perfumes;
  const termos = consulta.split(" ");
  const numero = /^(?:hf)?(\d{1,4})$/.exec(consulta)?.[1];
  const doCodigo = perfumes.filter((p) => numeroDe(p.codigo) === Number(numero));
  const exatos = comTodos(perfumes, termos, contem);
  if (doCodigo.length || exatos.length) return [...new Set([...doCodigo, ...exatos])];
  const parecidos = comTodos(perfumes, termos, parecida);
  if (parecidos.length) return parecidos;
  const juntos = digitadosJuntos(perfumes, consulta);
  if (juntos.length) return juntos;
  // só no nome: nas características, "natura" acharia "noturno"
  return comTodos(perfumes, termos, parecidaDeLonge, ({ ref }) => palavras(ref).split(" "));
}

export type Filtro = { texto: string; genero: Genero | null };

export const SEM_FILTRO: Filtro = { texto: "", genero: null };

export function filtrar<P extends Perfume>(perfumes: P[], { texto, genero }: Filtro): P[] {
  const doGenero = genero ? perfumes.filter((p) => p.genero === genero) : perfumes;
  return porTexto(doGenero, texto);
}
