import { Mesh, PlaneGeometry, ShaderMaterial } from "three";

/** A névoa que fecha a tela inteira e depois se abre sobre a página. */
export function criarCortina(tempo: { value: number }) {
  const uniforms = {
    tempo,
    proporcao: { value: 1 },
    cobertura: { value: 0 },
    clareira: { value: 0 },
  };
  const cortina = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms,
      vertexShader: /* glsl */ `
        varying vec2 lugar;
        void main() { lugar = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
      fragmentShader: /* glsl */ `
        varying vec2 lugar;
        uniform float tempo, proporcao, cobertura, clareira;
        float acaso(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }
        float ruido(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3. - 2. * f);
          return mix(mix(acaso(i), acaso(i + vec2(1., 0.)), f.x),
            mix(acaso(i + vec2(0., 1.)), acaso(i + 1.), f.x), f.y);
        }
        float nuvem(vec2 p) {
          float soma = 0., peso = .5;
          for (int i = 0; i < 5; i++) {
            soma += peso * ruido(p);
            p = p * 2.03 + vec2(7.1, 3.7);
            peso *= .5;
          }
          return soma;
        }
        void main() {
          vec2 p = (lugar - .5) * vec2(proporcao, 1.) * 2.2;
          float q = nuvem(p + vec2(tempo * .05, -tempo * .03));
          float f = nuvem(p * 1.3 + q * 1.7 + vec2(-tempo * .06, tempo * .04));
          float fecha = smoothstep(f - .28, f + .28, cobertura * 1.7 - .35);
          float abre = 1. - smoothstep(f - .24, f + .24, clareira * 1.65 - .32);
          vec3 cor = mix(vec3(.30, .33, .355), vec3(.66, .69, .71),
            smoothstep(.22, .78, f * .6 + q * .4 + lugar.y * .12));
          gl_FragColor = vec4(cor, fecha * abre);
        }`,
    }),
  );
  cortina.frustumCulled = false;
  cortina.renderOrder = 99;
  return { cortina, uniforms };
}
