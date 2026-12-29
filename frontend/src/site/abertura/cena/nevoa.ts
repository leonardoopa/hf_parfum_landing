import {
  AdditiveBlending,
  DataTexture,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  Mesh,
  NormalBlending,
  PlaneGeometry,
  RGBAFormat,
  ShaderMaterial,
  Vector3,
} from "three";
import { PERIODO } from "./tempo";

const LADO_DO_TUFO = 128;

/** Uma nuvenzinha de contorno irregular, desenhada com ruído. */
function criarTufo() {
  const grade = Float32Array.from({ length: 1024 }, () => Math.random());
  const valor = (i: number, j: number) => grade[((j & 31) << 5) | (i & 31)] ?? 0;
  const curva = (t: number) => t * t * (3 - 2 * t);
  const ruido = (x: number, y: number) => {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const [u, v] = [curva(x - i), curva(y - j)];
    const cima = valor(i, j) * (1 - u) + valor(i + 1, j) * u;
    const baixo = valor(i, j + 1) * (1 - u) + valor(i + 1, j + 1) * u;
    return cima * (1 - v) + baixo * v;
  };
  const pontos = new Uint8Array(LADO_DO_TUFO * LADO_DO_TUFO * 4).fill(255);
  for (let j = 0; j < LADO_DO_TUFO; j++) {
    for (let i = 0; i < LADO_DO_TUFO; i++) {
      const [x, y] = [i / LADO_DO_TUFO, j / LADO_DO_TUFO];
      const nuvem =
        ruido(x * 5, y * 5) * 0.5 + ruido(x * 11, y * 11) * 0.3 + ruido(x * 23, y * 23) * 0.2;
      const cheio = 1 - Math.hypot(x - 0.5, y - 0.5) * 2 - (nuvem - 0.5) * 0.9;
      pontos[(j * LADO_DO_TUFO + i) * 4 + 3] = 255 * curva(Math.min(1, Math.max(0, cheio)));
    }
  }
  const textura = new DataTexture(pontos, LADO_DO_TUFO, LADO_DO_TUFO, RGBAFormat);
  textura.minFilter = textura.magFilter = LinearFilter;
  textura.needsUpdate = true;
  return textura;
}

type Aspecto = {
  quantidade: number;
  gota: boolean;
  vida: string;
  alcance: string;
  abertura: number;
  turbulencia: number;
  queda: number;
  tamanho: string;
  /** Distâncias da câmera entre as quais a partícula some, para não tapar a tela inteira. */
  rente: string;
  nascimento: number;
  sumico: number;
  cor: string;
};

const TUFOS: Omit<Aspecto, "quantidade"> = {
  gota: false,
  vida: "1.7, 3.4",
  alcance: "3.2, 6.4",
  abertura: 0.24,
  turbulencia: 0.26,
  queda: 0.035,
  tamanho: ".08 + idade * mix(.375, .675, sorte) + perto * .25",
  rente: "1.2, 2.6",
  nascimento: 0.1,
  sumico: 1.5,
  cor: `vec4(mix(vec3(.42, .46, .49), vec3(.86, .89, .91), luz), texture2D(tufo, canto + .5).a * opaco * mix(.20, .34, perto))`,
};

const GOTAS: Omit<Aspecto, "quantidade"> = {
  gota: true,
  vida: ".7, 2.1",
  alcance: "4.6, 9.",
  abertura: 0.3,
  turbulencia: 0.1,
  queda: -0.1,
  tamanho: "mix(.003, .0095, sorte * sorte)",
  rente: ".2, .6",
  nascimento: 0.02,
  sumico: 1.2,
  cor: `vec4(.86, .9, .93, opaco * (1. - smoothstep(.05, .5, length(canto))) * (.22 + .5 * luz))`,
};

const n = (valor: number) => valor.toFixed(3);

const vertices = (a: Aspecto) => /* glsl */ `
  attribute vec4 semente;
  uniform float tempo, perto;
  uniform vec3 origem, rumo;
  varying float opaco, luz;
  varying vec2 canto;
  void main() {
    float sorte = fract(semente.x * 7.31 + semente.w * 3.17);
    float idade = mod(tempo - (.1 + semente.x * 1.1), ${n(PERIODO)});
    float vida = idade / mix(${a.vida}, semente.y);
    vec3 lado = normalize(cross(rumo, vec3(0., 1., 0.))), cima = cross(lado, rumo);
    float volta = semente.z * 6.2832, raio = sqrt(semente.w) * ${n(a.abertura)};
    vec3 direcao = normalize(rumo + (lado * cos(volta) + cima * sin(volta)) * raio);
    vec3 p = origem + direcao * mix(${a.alcance}, sorte) * (1. - exp(-1.35 * idade)) / 1.35;
    p += idade * ${n(a.turbulencia)} * vec3(
      sin(p.y * 1.6 + tempo * .45 + semente.x * 19.),
      cos(p.x * 1.4 + tempo * .38 + semente.y * 17.),
      sin(p.x * 1.2 + semente.z * 13.));
    p.y += idade * idade * ${n(a.queda)};
    float giro = volta + idade * .25, c = cos(giro), s = sin(giro);
    canto = position.xy;
    vec4 noOlho = viewMatrix * vec4(p, 1.);
    opaco = step(vida, 1.) * smoothstep(0., ${n(a.nascimento)}, vida) * pow(1. - min(vida, 1.), ${n(a.sumico)});
    opaco *= smoothstep(${a.rente}, -noOlho.z);
    // o que não se vê vira um ponto sem área: a placa não gasta nada com ele
    float tamanho = opaco < .015 ? 0. : 2. * (${a.tamanho});
    noOlho.xy += mat2(c, s, -s, c) * position.xy * tamanho;
    gl_Position = projectionMatrix * noOlho;
    luz = smoothstep(-3.5, 2.5, p.x + p.y * .4);
  }
`;

function criarParticulas(aspecto: Aspecto, uniforms: ShaderMaterial["uniforms"]) {
  const plano = new PlaneGeometry(1, 1);
  const forma = new InstancedBufferGeometry();
  forma.index = plano.index;
  forma.setAttribute("position", plano.getAttribute("position"));
  const sementes = Float32Array.from({ length: aspecto.quantidade * 4 }, () => Math.random());
  forma.setAttribute("semente", new InstancedBufferAttribute(sementes, 4));
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: aspecto.gota ? AdditiveBlending : NormalBlending,
    uniforms,
    vertexShader: vertices(aspecto),
    fragmentShader: /* glsl */ `
      uniform sampler2D tufo;
      uniform float perto;
      varying float opaco, luz;
      varying vec2 canto;
      void main() { gl_FragColor = ${aspecto.cor}; }`,
  });
  const particulas = new Mesh(forma, material);
  particulas.frustumCulled = false;
  particulas.renderOrder = aspecto.gota ? 6 : 5;
  return { particulas, geometry: forma, total: aspecto.quantidade };
}

/** O jato: tufos macios e gotas finas que saem do bico a cada aperto. */
export function criarNevoa(telaPequena: boolean) {
  const uniforms = {
    tempo: { value: 0 },
    perto: { value: 0 },
    origem: { value: new Vector3() },
    rumo: { value: new Vector3(0, 0, 1) },
    tufo: { value: criarTufo() },
  };
  const camadas = [
    criarParticulas({ ...TUFOS, quantidade: telaPequena ? 280 : 460 }, uniforms),
    criarParticulas({ ...GOTAS, quantidade: telaPequena ? 1300 : 3400 }, uniforms),
  ];
  let densidade = 1;
  const grupo = new Group();
  grupo.add(...camadas.map(({ particulas }) => particulas));
  return {
    grupo,
    uniforms,
    /** De perto cada tufo ocupa muito mais tela, então bastam menos. */
    aproximar(quanto: number) {
      uniforms.perto.value = quanto;
      for (const { geometry, total } of camadas) {
        geometry.instanceCount = Math.ceil(total * densidade * (1 - 0.7 * quanto));
      }
    },
    rarear() {
      densidade *= 0.6;
    },
  };
}
