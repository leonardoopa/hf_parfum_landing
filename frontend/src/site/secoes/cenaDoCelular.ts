import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { Cena } from "./usarSecaoPresa";

gsap.registerPlugin(ScrollTrigger);

type Linha = gsap.core.Timeline;
type Buscar = gsap.utils.SelectorFunc;

const LADO_ESQUERDO = { rotationX: 9, rotationY: -28, rotationZ: 3 };
const LADO_DIREITO = { rotationX: 5, rotationY: 27, rotationZ: -2 };
// passa pelo verso, a 180 graus, e termina quase de frente
const DE_FRENTE = { rotationX: 3, rotationY: 351, rotationZ: 0 };

// troca seca, mas com duração: tween de duração zero pode ser pulado num salto da rolagem
const virar = (linha: Linha, alvo: Element, vars: gsap.TweenVars, quando: number) =>
  linha.to(alvo, { ...vars, duration: 0.02 }, quando);

function trocarTexto(linha: Linha, $: Buscar, de: number, quando: number) {
  const passos = $(".como-passo");
  const nomes = $(".como-andamento span");
  linha
    .to(passos[de]!, { opacity: 0, y: -18, duration: 0.3 }, quando)
    .fromTo(
      passos[de + 1]!,
      { opacity: 0, y: 22 },
      { opacity: 1, y: 0, duration: 0.4 },
      quando + 0.25,
    )
    .to(nomes[de]!, { color: "#a9aeb3", duration: 0.2 }, quando + 0.2)
    .to(nomes[de + 1]!, { color: "#eceded", duration: 0.2 }, quando + 0.2);
}

function trocarTela(linha: Linha, $: Buscar, de: number, quando: number) {
  const telas = $(".tela");
  virar(linha, telas[de]!, { visibility: "hidden" }, quando);
  virar(linha, telas[de + 1]!, { visibility: "visible" }, quando);
}

function avancarSequencias(linha: Linha, alvos: Element[], para: number, quando: number) {
  for (const alvo of alvos) {
    const [sai, entra] = [alvo.children[para - 1], alvo.children[para]];
    if (!sai || !entra) continue;
    virar(linha, sai, { visibility: "hidden" }, quando);
    virar(linha, entra, { visibility: "inherit" }, quando);
  }
}

const soltar = (linha: Linha, alvo: Element[], de: number, ate: number) =>
  linha
    .to(alvo, { "--solta": 1, duration: 0.9, ease: "power2.out" }, de)
    .to(alvo, { "--solta": 0, duration: 0.5, ease: "power2.in" }, ate);

function procurar(linha: Linha, $: Buscar) {
  const cartao = $(".tela-busca .tela-solta");
  const letras = $(".tela-letra");
  const ritmo = 1.1 / letras.length;
  letras.forEach((letra, i) => virar(linha, letra, { display: "block" }, 0.7 + i * ritmo));
  linha
    .fromTo(
      $(".celular"),
      { rotationX: 34, rotationY: -40, rotationZ: 8, yPercent: 10 },
      { ...LADO_ESQUERDO, yPercent: 0, duration: 1.7, ease: "power2.out" },
      0,
    )
    .to($(".tela-outro"), { opacity: 1, duration: 0.3 }, 1.9)
    .to(cartao, { opacity: 1, duration: 0.3 }, 1.9);
  soltar(linha, cartao, 2.2, 3.7);
}

function escolher(linha: Linha, $: Buscar) {
  const sequencias = $(".tela-sacola .tela-sequencia");
  linha.to($(".celular"), { ...LADO_DIREITO, duration: 1.4, ease: "power2.inOut" }, 4);
  trocarTela(linha, $, 0, 4.68);
  trocarTexto(linha, $, 0, 4.4);
  avancarSequencias(linha, sequencias, 1, 5.3);
  avancarSequencias(linha, sequencias, 2, 5.8);
  linha.to($(".tela-item + .tela-item"), { opacity: 1, duration: 0.2 }, 5.7);
  soltar(linha, $(".tela-total"), 5.6, 7);
}

function enviar(linha: Linha, $: Buscar) {
  const mensagem = $(".tela-mensagem");
  linha.to($(".celular"), { ...DE_FRENTE, duration: 1.7, ease: "power1.inOut" }, 7.2);
  trocarTela(linha, $, 1, 8.02);
  trocarTexto(linha, $, 1, 7.8);
  linha
    .fromTo(mensagem, { opacity: 0 }, { opacity: 1, duration: 0.3 }, 8.7)
    .to(mensagem, { "--solta": 1, duration: 0.9, ease: "power2.out" }, 9);
}

function iluminar(linha: Linha, $: Buscar) {
  linha
    .fromTo($(".celular-brilho i"), { xPercent: -70 }, { xPercent: 10, duration: 3.7 }, 0)
    .to($(".celular-brilho i"), { xPercent: 90, duration: 1.4 }, 4)
    .fromTo($(".celular-brilho i"), { xPercent: -80 }, { xPercent: 0, duration: 1.4 }, 8.1)
    .fromTo($(".como-luz"), { xPercent: -14 }, { xPercent: 14, duration: 1.4 }, 4)
    .to($(".como-luz"), { xPercent: 0, scale: 1.15, duration: 1.7 }, 7.2);
}

/** Uma linha do tempo de 10,5 partes, levada pela rolagem enquanto o palco está preso. */
export const montarCena: Cena = (secao) => {
  const contexto = gsap.context(() => {
    const $ = gsap.utils.selector(secao);
    const [palco] = $(".como-palco") as HTMLElement[];
    const topo = () => parseFloat(getComputedStyle(palco!).top);
    const linha = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: $(".como-trilho")[0],
        start: "top 65%",
        end: () => `bottom ${topo() + palco!.offsetHeight}px`,
        scrub: 0.5,
      },
    });
    procurar(linha, $);
    escolher(linha, $);
    enviar(linha, $);
    iluminar(linha, $);
    linha
      .fromTo($(".como-andamento i"), { scaleX: 0 }, { scaleX: 1, duration: 9 }, 1)
      .set({}, {}, 10.5);
  }, secao);
  return () => contexto.revert();
};
