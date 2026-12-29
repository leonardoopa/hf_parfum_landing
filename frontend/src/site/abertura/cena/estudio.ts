import { Mesh, PlaneGeometry, ShaderMaterial, Vector2 } from "three";

/**
 * Luzes do estúdio, calculadas no próprio material. Os ângulos vêm das faixas
 * claras e escuras da tampa na foto: uma luz alta de cada lado, frente escura.
 */
export const LUZES = /* glsl */ `
  float faixa(float x, float centro, float meia, float borda) {
    float d = abs(x - centro);
    return 1. - smoothstep(meia - borda, meia + borda, d);
  }
  vec3 estudio(vec3 d, float borda) {
    float lado = atan(d.x, d.z);
    float parede = 1. - smoothstep(.70, .97, abs(d.y));
    float esquerda = faixa(lado, -1.08, .52, borda);
    float direita = faixa(lado, .92, .40, borda);
    vec3 luz = vec3(.010, .012, .014);
    luz += vec3(1., .985, .96) * (1.35 * esquerda + 1.05 * direita) * parede;
    luz += vec3(.72, .76, .80) * smoothstep(.55, .92, d.y);
    return luz + vec3(.30, .31, .31) * smoothstep(.45, .85, -d.y);
  }
  float detras(vec3 d) {
    return smoothstep(2.2, 2.5, abs(atan(d.x, d.z))) * (1. - smoothstep(.70, .97, abs(d.y)));
  }
  vec3 revelar(vec3 c) {
    vec3 alto = 1. - .35 * exp(-(c - .65) / .35);
    return mix(c, alto, step(.65, c));
  }
`;

/** Parede grafite atrás do frasco, com um clarão frio atrás dele. */
export function criarFundo() {
  const centro = { value: new Vector2() };
  const parede = new Mesh(
    new PlaneGeometry(60, 40),
    new ShaderMaterial({
      depthWrite: false,
      uniforms: { centro },
      vertexShader: /* glsl */ `
        varying vec2 lugar;
        void main() {
          vec4 p = modelMatrix * vec4(position, 1.);
          lugar = p.xy;
          gl_Position = projectionMatrix * viewMatrix * p;
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 lugar;
        uniform vec2 centro;
        void main() {
          vec2 d = lugar - centro;
          float clarao = exp(-dot(d, d) / 22.);
          float grao = fract(sin(dot(gl_FragCoord.xy, vec2(12.9, 78.2))) * 43758.5) * .0014;
          vec3 cor = mix(vec3(.0070, .0080, .0091), vec3(.062, .071, .080), clarao) + grao;
          gl_FragColor = vec4(cor, 1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  parede.position.z = -7;
  return { parede, centro };
}
