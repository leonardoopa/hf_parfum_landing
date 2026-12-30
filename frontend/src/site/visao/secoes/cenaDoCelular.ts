import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { Cena } from "../../controle/usarSecaoPresa";

gsap.registerPlugin(ScrollTrigger);

type Linha = gsap.core.Timeline;
type Buscar = gsap.utils.SelectorFunc;

const PARTES = 10.5;
const LADO_ESQUERDO = { rotationX: 9, rotationY: -28, rotationZ: 3 };
const LADO_DIREITO = { rotationX: 5, rotationY: 27, rotationZ: -2 };
// passa pelo verso, a 180 graus, e termina quase de frente
const DE_FRENTE = { rotationX: 3, rotationY: 351, rotationZ: 0 };

// troca de uma vez, mas com duração: tween de duração zero pode ser pulado num salto da rolagem
const SECA = { duration: 0.02, ease: "steps(1)" };

/** autoAlpha, e não visibility: na volta, o GSAP gravaria o valor herdado de uma tela escondida. */
function trocar(linha: Linha, sai: Element, entra: Element, quando: number) {
  linha.to(sai, { autoAlpha: 0, ...SECA }, quando).to(entra, { autoAlpha: 1, ...SECA }, quando);
}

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
  trocar(linha, telas[de]!, telas[de + 1]!, quando);
}

function avancarSequencias(linha: Linha, alvos: Element[], para: number, quando: number) {
  for (const alvo of alvos) {
    const [sai, entra] = [alvo.children[para - 1], alvo.children[para]];
    if (sai && entra) trocar(linha, sai, entra, quando);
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
  letras.forEach((letra, i) => linha.to(letra, { display: "block", ...SECA }, 0.7 + i * ritmo));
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
function montarLinha($: Buscar): Linha {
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
  return linha
    .fromTo($(".como-andamento i"), { scaleX: 0 }, { scaleX: 1, duration: 9 }, 1)
    .set({}, {}, PARTES);
}

/** O ScrollTrigger mede a página uma vez; o catálogo acima muda de altura depois disso. */
function medirQuandoAPaginaMudar(medir: () => void): () => void {
  if (!window.ResizeObserver) return () => {};
  let quadro = 0;
  // só depois de um quadro inteiro parado: altura animada muda a cada quadro
  const esperar = () => {
    cancelAnimationFrame(quadro);
    quadro = requestAnimationFrame(() => (quadro = requestAnimationFrame(medir)));
  };
  const observador = new ResizeObserver(esperar);
  observador.observe(document.body);
  return () => {
    observador.disconnect();
    cancelAnimationFrame(quadro);
  };
}

export const montarCena: Cena = (secao) => {
  let pararDeMedir = () => {};
  let quebra: unknown;
  // o erro não pode sair do contexto: o GSAP o deixaria aberto para as próximas animações
  const contexto = gsap.context(() => {
    try {
      const linha = montarLinha(gsap.utils.selector(secao));
      pararDeMedir = medirQuandoAPaginaMudar(() => linha.scrollTrigger?.refresh());
    } catch (erro) {
      quebra = erro;
    }
  }, secao);
  const desfazer = () => {
    pararDeMedir();
    contexto.revert();
  };
  if (quebra) {
    desfazer();
    throw quebra;
  }
  return desfazer;
};
