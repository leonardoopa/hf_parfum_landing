import { Mesh, Quaternion, Scene, ShaderMaterial, Texture, WebGLRenderer } from "three";
import { criarCamera, enquadrar, type Tela } from "./camera";
import { criarCortina } from "./cortina";
import { criarFundo } from "./estudio";
import { criarFrasco } from "./frasco";
import { criarNevoa } from "./nevoa";
import { clareira, cobertura, estado, mergulho } from "./tempo";

const TELA_PEQUENA = 760;
const GIRO_DO_FRASCO = -0.4;
/** Cobertura a partir da qual a cortina já não deixa ver o que está atrás. */
const CORTINA_OPACA = 0.88;
/** Fração da resolução cheia em cada degrau de alívio. */
const DEGRAUS = [1, 0.7, 0.5];
/** Abaixo disso o rótulo deixa de ser legível. */
const RESOLUCAO_MINIMA = 0.75;

function medir(canvas: HTMLCanvasElement): Tela {
  return {
    largura: canvas.clientWidth,
    altura: canvas.clientHeight,
    visivel: Math.min(canvas.clientHeight, document.documentElement.clientHeight),
  };
}

function soltarObjetos(cena: Scene) {
  cena.traverse((objeto) => {
    if (!(objeto instanceof Mesh)) return;
    objeto.geometry.dispose();
    const material: unknown = objeto.material;
    if (material instanceof ShaderMaterial) {
      for (const { value } of Object.values(material.uniforms)) {
        if (value instanceof Texture) value.dispose();
      }
    }
    objeto.material.dispose();
  });
}

/** Junta frasco, névoa, cortina e câmera, e desenha um instante qualquer deles. */
export function montarPalco(canvas: HTMLCanvasElement, rotulo: Texture, aoFalhar: () => void) {
  const renderizador = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderizador.debug.onShaderError = (gl, programa, _, fragmento) => {
    console.error(gl.getProgramInfoLog(programa), gl.getShaderInfoLog(fragmento));
    aoFalhar();
  };
  const cena = new Scene();
  const frasco = criarFrasco(rotulo);
  const nevoa = criarNevoa(canvas.clientWidth < TELA_PEQUENA);
  const { cortina, uniforms: veu } = criarCortina(nevoa.uniforms.tempo);
  const { parede, centro } = criarFundo();
  const { camera, ajustar, mergulhar } = criarCamera();
  cena.add(parede, frasco.grupo, nevoa.grupo, cortina);

  const giro = new Quaternion();
  let tela: Tela = { largura: 0, altura: 0, visivel: 0 };
  let enquadramento = { distancia: 1, x: 0, y: 0 };
  let degrau = 0;

  function dimensionar() {
    const cheia = Math.min(devicePixelRatio, tela.largura < tela.altura ? 1.75 : 1.5);
    renderizador.setPixelRatio(Math.max(RESOLUCAO_MINIMA, cheia * (DEGRAUS[degrau] ?? 1)));
    renderizador.setSize(tela.largura, tela.altura, false);
  }

  function posarFrasco(tempo: number, dentro: number) {
    const { aperto } = estado(tempo);
    const balanco = Math.sin(tempo * 0.35) * 0.05;
    frasco.apertar(aperto);
    frasco.grupo.position.set(enquadramento.x, enquadramento.y, 0);
    const desvio = Math.atan2(enquadramento.x, enquadramento.distancia);
    const giroLateral = GIRO_DO_FRASCO - desvio + balanco + dentro * 0.16;
    frasco.grupo.rotation.set(0.05 + aperto * 0.006, giroLateral, 0);
    frasco.atualizar();
  }

  function posarNevoa(tempo: number, dentro: number) {
    const { origem, rumo, tempo: relogio } = nevoa.uniforms;
    relogio.value = tempo;
    nevoa.aproximar(dentro);
    frasco.furo.getWorldPosition(origem.value);
    frasco.furo.parent?.getWorldQuaternion(giro);
    rumo.value.set(0, -0.03, 1).applyQuaternion(giro).normalize();
  }

  return {
    /** Lê o tamanho do canvas. Devolve se mudou. */
    remedir(): boolean {
      const nova = medir(canvas);
      if (nova.largura === tela.largura && nova.altura === tela.altura) return false;
      tela = nova;
      enquadramento = enquadrar(tela);
      const recuo = (enquadramento.distancia - parede.position.z) / enquadramento.distancia;
      centro.value.set(enquadramento.x, enquadramento.y).multiplyScalar(recuo);
      veu.proporcao.value = tela.largura / tela.altura;
      ajustar(tela);
      dimensionar();
      return true;
    },
    async compilar() {
      await renderizador.compileAsync(cena, camera);
      // o three só confere um shader no primeiro uso, e o da cortina seria no meio da rolagem
      renderizador.info.programs?.forEach((programa) => programa.getUniforms());
    },
    desenhar(tempo: number, p: number) {
      const dentro = mergulho(p);
      const fechada = cobertura(p);
      posarFrasco(tempo, dentro);
      posarNevoa(tempo, dentro);
      mergulhar(enquadramento.distancia, nevoa.uniforms.origem.value, dentro);
      veu.cobertura.value = fechada;
      veu.clareira.value = clareira(p);
      cortina.visible = fechada > 0;
      parede.visible = frasco.grupo.visible = nevoa.grupo.visible = fechada < CORTINA_OPACA;
      renderizador.render(cena, camera);
    },
    /** Desce um degrau de resolução e de partículas, até o último. */
    aliviar() {
      if (degrau === DEGRAUS.length - 1) return;
      degrau += 1;
      nevoa.rarear();
      dimensionar();
    },
    soltar() {
      soltarObjetos(cena);
      renderizador.dispose();
      renderizador.forceContextLoss();
    },
  };
}
