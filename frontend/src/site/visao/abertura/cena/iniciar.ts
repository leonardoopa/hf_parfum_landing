import { SRGBColorSpace, TextureLoader } from "three";
import rotuloPreto from "../../../../assets/rotulo-preto.webp";
import { montarPalco } from "./palco";
import { INSTANTE_PARADO, cenaNaTela, criarMedidor } from "./tempo";

export type Cena = {
  pausar(): void;
  continuar(): void;
  /** Para o ciclo e mostra o instante pedido, em segundos. */
  quadro(segundos: number): void;
  encerrar(): void;
};

export type OpcoesDaCena = {
  /** Rolagem em alturas de tela. A primeira chamada vem com o primeiro quadro pronto. */
  aoRolar(p: number): void;
  aoFalhar?(): void;
};

const PASSO_MAXIMO = 50;
/** Os trancos da abertura da página, em ms, não dizem nada sobre o aparelho. */
const AQUECIMENTO = 1000;

async function carregarRotulo() {
  const textura = await new TextureLoader().loadAsync(rotuloPreto);
  textura.colorSpace = SRGBColorSpace;
  textura.anisotropy = 8;
  return textura;
}

export function iniciarCena(canvas: HTMLCanvasElement, opcoes: OpcoesDaCena): Cena {
  const fim = new AbortController();
  const medirLentidao = criarMedidor();
  let palco: ReturnType<typeof montarPalco> | undefined;
  let tempo = INSTANTE_PARADO;
  let correndo = true;
  let agendado = 0;
  let anterior = 0;
  let desenhado = 0;

  const rolagem = () => window.scrollY / canvas.clientHeight;

  function agendar() {
    if (agendado || !palco || document.hidden || fim.signal.aborted) return;
    agendado = requestAnimationFrame(passar);
  }

  function parar() {
    cancelAnimationFrame(agendado);
    agendado = anterior = 0;
  }

  function mostrar() {
    const p = rolagem();
    const naTela = cenaNaTela(p);
    canvas.style.visibility = naTela ? "visible" : "hidden";
    if (naTela) palco?.desenhar(tempo, p);
    if (fim.signal.aborted) return false;
    opcoes.aoRolar(p);
    return naTela;
  }

  function passar(agora: number) {
    const ms = anterior ? agora - anterior : 0;
    agendado = 0;
    desenhado += ms;
    if (correndo) tempo += Math.min(ms, PASSO_MAXIMO) / 1000;
    if (correndo && desenhado > AQUECIMENTO && medirLentidao(ms)) palco?.aliviar();
    const continua = mostrar() && correndo;
    anterior = continua ? agora : 0;
    if (continua) agendar();
  }

  async function preparar() {
    const rotulo = await carregarRotulo();
    if (fim.signal.aborted) return rotulo.dispose();
    const novo = montarPalco(canvas, rotulo, falhar);
    palco = novo;
    novo.remedir();
    await novo.compilar();
    agendar();
  }

  function ouvir(alvo: EventTarget, evento: string, reagir: () => void) {
    alvo.addEventListener(evento, reagir, { signal: fim.signal, passive: true });
  }
  const falhar = () => {
    if (fim.signal.aborted) return;
    fim.abort();
    parar();
    opcoes.aoFalhar?.();
  };
  ouvir(window, "scroll", agendar);
  ouvir(window, "resize", () => {
    if (palco?.remedir()) agendar();
  });
  ouvir(document, "visibilitychange", () => (document.hidden ? parar() : agendar()));
  ouvir(canvas, "webglcontextlost", falhar);
  const preparada = preparar().catch(falhar);

  return {
    pausar() {
      correndo = false;
    },
    continuar() {
      correndo = true;
      agendar();
    },
    quadro(segundos) {
      correndo = false;
      parar();
      tempo = segundos;
      mostrar();
    },
    encerrar() {
      fim.abort();
      parar();
      // o three ainda consulta os programas enquanto compila
      void preparada.then(() => palco?.soltar());
    },
  };
}
