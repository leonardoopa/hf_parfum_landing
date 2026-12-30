import {
  CylinderGeometry,
  Group,
  LatheGeometry,
  Matrix3,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  ShaderMaterial,
  Vector2,
  type Texture,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { LUZES } from "./estudio";
import { CORPO, criarVidro, px } from "./vidro";

const TOPO = CORPO.altura / 2;
const ROTULO = { largura: px(194), altura: px(277), abaixoDoTopo: px(73) };
const CURSO_DA_VALVULA = 0.085;

const NO_MUNDO = /* glsl */ `
  varying vec3 normalNoMundo;
  varying vec3 vista;
  varying vec2 uvs;
  void main() {
    vec4 p = modelMatrix * vec4(position, 1.);
    normalNoMundo = mat3(modelMatrix) * normal;
    vista = p.xyz - cameraPosition;
    uvs = uv;
    gl_Position = projectionMatrix * viewMatrix * p;
  }
`;

function criarOuro() {
  return new ShaderMaterial({
    vertexShader: NO_MUNDO,
    fragmentShader: /* glsl */ `
      varying vec3 normalNoMundo;
      varying vec3 vista;
      ${LUZES}
      const vec3 OURO = vec3(.90, .675, .425);
      void main() {
        vec3 d = reflect(normalize(vista), normalize(normalNoMundo));
        vec3 luz = estudio(d, .15) + .45 * detras(d) + vec3(.045, .034, .022);
        vec3 cor = luz * OURO * mix(OURO, vec3(1.), clamp(luz, 0., 1.));
        gl_FragColor = vec4(revelar(cor), 1.);
        #include <colorspace_fragment>
      }`,
  });
}

function criarRotulo(textura: Texture) {
  const papel = new ShaderMaterial({
    transparent: true,
    uniforms: { textura: { value: textura } },
    vertexShader: NO_MUNDO,
    fragmentShader: /* glsl */ `
      varying vec3 normalNoMundo;
      varying vec3 vista;
      varying vec2 uvs;
      uniform sampler2D textura;
      ${LUZES}
      void main() {
        vec4 tinta = texture2D(textura, uvs);
        vec3 brilho = estudio(reflect(normalize(vista), normalize(normalNoMundo)), .45);
        float ouro = smoothstep(.02, .30, tinta.r);
        vec3 cor = tinta.rgb * 1.12 + brilho * mix(vec3(.004), tinta.rgb * .30, ouro);
        gl_FragColor = vec4(revelar(cor), tinta.a);
        #include <colorspace_fragment>
      }`,
  });
  const rotulo = new Mesh(new PlaneGeometry(ROTULO.largura, ROTULO.altura), papel);
  rotulo.position.set(0, TOPO - ROTULO.abaixoDoTopo - ROTULO.altura / 2, CORPO.fundura / 2 + 0.004);
  return rotulo;
}

/** Perfil de uma peça torneada, com quinas arredondadas e laterais retas. */
function peca(raio: number, base: number, topo: number, canto: number) {
  const pontos = [new Vector2(raio, base), new Vector2(raio, base + 0.004)];
  pontos.push(new Vector2(raio, topo - canto - 0.004));
  for (let passo = 0; passo <= 6; passo++) {
    const giro = (passo / 6) * (Math.PI / 2);
    const x = raio - canto + Math.cos(giro) * canto;
    pontos.push(new Vector2(x, topo - canto + Math.sin(giro) * canto));
  }
  pontos.push(new Vector2(raio - canto - 0.004, topo), new Vector2(0, topo));
  return new LatheGeometry(pontos, 72);
}

function criarValvula(ouro: ShaderMaterial) {
  const valvula = new Group();
  const haste = new Mesh(new CylinderGeometry(0.075, 0.075, 0.24, 32), ouro);
  haste.position.y = 0.32;
  const botao = new Mesh(peca(0.205, 0.345, 0.7, 0.035), ouro);
  const bico = new Mesh(peca(0.058, 0, 0.03, 0.012), ouro);
  const furo = new Mesh(
    new CylinderGeometry(0.02, 0.02, 0.004, 24),
    new MeshBasicMaterial({ color: "#050505" }),
  );
  bico.rotation.x = furo.rotation.x = Math.PI / 2;
  bico.position.set(0, 0.57, 0.196);
  furo.position.set(0, 0.57, 0.227);
  valvula.add(haste, botao, bico, furo);
  return { valvula, furo };
}

/** O frasco de rótulo preto da foto, sem a tampa. O centro do corpo é a origem. */
export function criarFrasco(texturaDoRotulo: Texture) {
  const giro = { value: new Matrix3() };
  const corpo = new Mesh(
    new RoundedBoxGeometry(CORPO.largura, CORPO.altura, CORPO.fundura, 6, CORPO.canto),
    criarVidro(giro),
  );
  const ouro = criarOuro();
  const colarinho = new Group();
  colarinho.add(
    new Mesh(peca(0.285, 0, 0.13, 0.02), ouro),
    new Mesh(peca(0.225, 0.12, 0.225, 0.02), ouro),
  );
  const { valvula, furo } = criarValvula(ouro);
  colarinho.position.y = valvula.position.y = TOPO;
  valvula.rotation.y = -0.25;

  const grupo = new Group();
  grupo.add(corpo, criarRotulo(texturaDoRotulo), colarinho, valvula);
  return {
    grupo,
    furo,
    apertar(quanto: number) {
      valvula.position.y = TOPO - CURSO_DA_VALVULA * quanto;
    },
    atualizar() {
      grupo.updateMatrixWorld(true);
      giro.value.setFromMatrix4(grupo.matrixWorld);
    },
  };
}
