import { ShaderMaterial, type Matrix3 } from "three";
import { LUZES } from "./estudio";

/** Medidas da foto, em pixels, trazidas para a escala da cena. */
export const px = (medida: number) => medida / 144;

export const CORPO = { largura: px(283), altura: px(426), fundura: px(118), canto: px(20) };
const LIQUIDO = {
  topo: CORPO.altura / 2 - px(27),
  base: -CORPO.altura / 2 + px(26),
  meiaLargura: CORPO.largura / 2 - px(16),
  meiaFundura: CORPO.fundura / 2 - px(15),
};

const n = (valor: number) => valor.toFixed(4);
const vetor = (x: number, y: number, z: number) => `vec3(${n(x)}, ${n(y)}, ${n(z)})`;

const FORMAS = /* glsl */ `
  const vec3 CORPO = ${vetor(CORPO.largura / 2, CORPO.altura / 2, CORPO.fundura / 2)};
  const float CANTO = ${n(CORPO.canto)};
  const float MEIO = ${n((LIQUIDO.topo + LIQUIDO.base) / 2)};
  const vec3 LIQUIDO = ${vetor(LIQUIDO.meiaLargura, (LIQUIDO.topo - LIQUIDO.base) / 2, LIQUIDO.meiaFundura)};
  const float VIDRO = 1.5;

  float caixa(vec3 p, vec3 meia, float canto) {
    vec3 q = abs(p) - meia + canto;
    return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - canto;
  }
  // As paredes de dentro engrossam no meio, e o fundo sobe em arco.
  vec3 moldar(vec3 p) {
    p.y -= MEIO;
    float v = p.y / LIQUIDO.y, h = p.x / LIQUIDO.x;
    p.x += sign(p.x) * (.046 * (1. - v * v) + .005 * sin(p.y * 6. + p.z * 5.));
    p.y -= .115 * (1. - h * h) * smoothstep(.55, 1., -v);
    return p;
  }
  float cavidade(vec3 p) { return caixa(moldar(p), LIQUIDO, .11); }
  vec3 paredeDeDentro(vec3 p) {
    vec2 e = vec2(1., -1.) * .003;
    return normalize(e.xyy * cavidade(p + e.xyy) + e.yyx * cavidade(p + e.yyx)
      + e.yxy * cavidade(p + e.yxy) + e.xxx * cavidade(p + e.xxx));
  }
  float ateOLiquido(vec3 o, vec3 d, out float perto) {
    float t = 0.;
    perto = 1.;
    for (int i = 0; i < 16; i++) {
      float s = cavidade(o + d * t);
      if (s < .0012) return t;
      perto = min(perto, s);
      t += s * .94;
      if (t > 3.2) break;
    }
    return -1.;
  }
  float dentroDoLiquido(vec3 o, vec3 d) {
    float t = .012;
    for (int i = 0; i < 14; i++) {
      float s = -cavidade(o + d * t);
      if (s < -.001) break;
      t += max(s * .94, .006);
    }
    return t;
  }
  vec3 saida(vec3 o, vec3 d, out vec3 normal) {
    d += step(abs(d), vec3(1e-5)) * 1e-5;
    vec3 t = (sign(d) * CORPO - o) / d;
    vec3 q = o + d * min(t.x, min(t.y, t.z));
    // A face de saída pesa mais: na quina exata, o reflexo total viraria um risco serrilhado.
    vec3 perto = max(abs(q) - CORPO + CANTO, 1e-4);
    float maior = max(perto.x, max(perto.y, perto.z));
    normal = sign(q) * normalize(perto * mix(vec3(.5), vec3(1.), step(maior, perto)));
    return q;
  }
`;

const OPTICA = /* glsl */ `
  uniform mat3 giro;
  float ponto; // tamanho de um pixel da tela sobre o vidro
  const vec3 ABSORVE = vec3(.12, .10, .55);
  const vec3 GRAFITE = vec3(.050, .058, .066);

  vec3 contraluz(vec3 q) {
    vec2 d = (q.xy - vec2(-.3, 0.)) * vec2(.80, .50);
    return vec3(1., .985, .93) * (.60 + .28 * exp(-dot(d, d) * 1.3));
  }
  vec3 atrasDoFrasco(vec3 q, vec3 d) {
    float painel = smoothstep(1.35, 2.3, abs(atan(d.x, d.z))) * (1. - smoothstep(.75, .98, abs(d.y)));
    return (GRAFITE + .88 * contraluz(q) * vec3(.94, .98, 1.05)) * mix(.4, 1., painel);
  }
  // Luzes estreitas, que só aparecem como fios nas quinas arredondadas.
  vec3 fios(vec3 d) {
    float lado = atan(d.x, d.z);
    float fio = faixa(lado, -1.95, .16, .05) + faixa(lado, .62, .09, .04)
      + faixa(lado, 1.62, .14, .05);
    float luz = 4.5 * fio * (1. - smoothstep(.55, .85, abs(d.y)));
    return vec3(luz + 2. * smoothstep(.62, .9, d.y));
  }
  // A luva da válvula, vista por dentro do ombro.
  vec3 gargalo(vec3 o, vec3 d, vec3 cor) {
    float a = dot(d.xz, d.xz), b = dot(o.xz, d.xz), c = dot(o.xz, o.xz) - .036;
    float h = b * b - a * c;
    if (h < 0.) return cor;
    vec3 p = o + d * (-b - sqrt(h)) / a;
    float altura = smoothstep(MEIO + LIQUIDO.y + .045, MEIO + LIQUIDO.y + .055, p.y);
    vec3 luz = estudio(giro * reflect(d, normalize(vec3(p.x, 0., p.z))), .2) + .05;
    return mix(cor, luz * vec3(.52, .37, .20), altura * smoothstep(0., .004, h));
  }
  // Na quina de trás a luz vira um risco de um pixel, que pisca: some ali.
  float longeDaQuina(vec3 q) {
    vec3 f = CORPO - abs(q);
    float segunda = max(min(f.x, f.y), min(max(f.x, f.y), f.z));
    return smoothstep(1., 9., segunda / ponto);
  }
  // O que se vê através da parede: a luz que entra pelo outro lado do vidro.
  vec3 atraves(vec3 o, vec3 d) {
    vec3 normal;
    vec3 q = saida(o, d, normal);
    vec3 fora = refract(d, -normal, VIDRO);
    float nitido = longeDaQuina(q);
    vec3 fio = .75 * contraluz(q);
    if (dot(fora, fora) > .5) {
      float passa = .45 + .55 * smoothstep(0., .45, dot(fora, normal));
      fora = giro * fora;
      vec3 luz = estudio(fora, .16) + .35 * fios(fora) + atrasDoFrasco(q, fora);
      return mix(fio, passa * luz * vec3(.93, .97, .95), nitido);
    }
    vec3 volta = reflect(d, normal);
    vec3 r = saida(q - normal * .002, volta, normal);
    vec3 meio = mix(q, r, .5);
    float molhado = 1. - smoothstep(-.05, .05, cavidade(meio));
    fora = refract(volta, -normal, VIDRO);
    fora = giro * (dot(fora, fora) > .5 ? fora : volta);
    vec3 limpo = .6 * estudio(fora, .16) + .25 * fios(fora) + atrasDoFrasco(r, fora);
    vec3 cor = mix(limpo, contraluz(meio) * exp(-ABSORVE * 1.4), molhado);
    return mix(fio, cor * vec3(.88, .94, .90), nitido);
  }
  float tubo(vec3 o, vec3 d) {
    vec3 p = o - d * (o.z / d.z);
    float eixo = -.64 * pow(clamp((1. - p.y) / 2.2, 0., 1.), 2.6);
    float raio = mix(.034, .052, smoothstep(.97, .99, p.y));
    float x = abs(p.x - eixo);
    float dentro = 1. - smoothstep(raio, raio + .008, x);
    return dentro * (.06 + .30 * smoothstep(raio * .45, raio, x));
  }
  vec3 perfume(vec3 o, vec3 d) {
    vec3 parede = paredeDeDentro(o);
    float caminho = dentroDoLiquido(o, d);
    vec3 q = o + d * caminho;
    float rente = max(1. - abs(dot(d, parede)), 0.);
    vec3 m = moldar(o);
    float borda = -caixa(vec3(m.xy, 0.), vec3(LIQUIDO.xy, 9.), .11);
    float noTopo = smoothstep(LIQUIDO.y - .12, LIQUIDO.y - .05, m.y);
    float menisco = (1. - smoothstep(.030, .050, borda)) * noTopo;
    vec3 cor = contraluz(q) * exp(-ABSORVE * (caminho * 1.2 + menisco * 2.6));
    cor *= mix(vec3(1.), vec3(.40, .35, .14), menisco);
    cor *= 1. - vec3(.04, .04, .12) * (1. - abs(paredeDeDentro(q).z));
    float contorno = (1. - smoothstep(.012, .030, borda)) * smoothstep(.3, .9, abs(parede.z));
    cor *= 1. - .38 * contorno * (1. - menisco);
    cor *= 1. - tubo(o, d);
    cor += .2 * pow(rente, 4.) * estudio(giro * reflect(d, parede), .2);
    float fundura = -cavidade(o + d * caminho * .5);
    return mix(atraves(q, d), cor, smoothstep(0., 1.5 * ponto, fundura));
  }
  // Fora do perfume, a parede grossa dobra a luz em faixas claras e fios escuros.
  vec3 parede(vec3 o, vec3 d, float perto) {
    float risco = faixa(perto, .018, .006, .006) + .5 * faixa(perto, .060, .005, .006);
    float claro = faixa(perto, .038, .008, .008);
    float base = o.y + CORPO.y, h = abs(o.x) / CORPO.x;
    float quina = smoothstep(.72, .95, h);
    float degrau = faixa(base, .150 + .016 * (1. - h * h), .003 + .020 * quina, .012);
    claro += 1.6 * faixa(base, .092, .026, .016);
    risco += .5 * faixa(base, .052, .002, .006) * (1. - smoothstep(.2, .5, h));
    vec3 cor = atraves(o, d) * (1. - .5 * risco) + .16 * claro * contraluz(o);
    return cor * mix(vec3(1.), mix(vec3(.58, .58, .44), vec3(.36, .37, .14), quina), degrau);
  }
  // Nas quinas de baixo e nos ombros o vidro quebra a luz em pontos claros e escuros.
  vec3 quebrar(vec3 cor, vec3 o, vec3 d) {
    vec2 r = vec2(CORPO.x - abs(o.x) - .17, CORPO.y - abs(o.y) - .17) / vec2(.15, .11);
    float peso = exp(-1.1 * dot(r, r)) * (o.y < 0. ? 1. : .55);
    float onda = sin(r.x * 5.5 + 2.4 * sin(r.y * 4.3 + d.x * 5.) + sign(o.x) * 1.3)
      * sin(r.y * 6.5 + 2.1 * sin(r.x * 3.1 - d.y * 6.) + r.x * 2.5);
    cor *= 1. - .55 * peso * smoothstep(.45, .9, -onda);
    return cor + vec3(.95, .95, .90) * peso * smoothstep(.62, .95, onda);
  }
`;

const FRAGMENTO = /* glsl */ `
  varying vec3 lugar;
  varying vec3 normalDoVidro;
  varying vec3 olho;
  ${LUZES}
  ${FORMAS}
  ${OPTICA}
  void main() {
    ponto = length(fwidth(lugar));
    vec3 normal = normalize(normalDoVidro);
    vec3 vista = normalize(lugar - olho);
    vec3 dentro = refract(vista, normal, 1. / VIDRO);
    float perto;
    float t = ateOLiquido(lugar, dentro, perto);
    vec3 cor = t < 0. ? parede(lugar, dentro, perto) : perfume(lugar + dentro * t, dentro);
    cor = gargalo(lugar, dentro, quebrar(cor, lugar, dentro));
    float raso = clamp(1. - dot(-vista, normal), 0., 1.);
    float brilho = .04 + .96 * pow(raso, 5.);
    vec3 volta = giro * reflect(vista, normal);
    cor = cor * (1. - brilho) + (estudio(volta, .09) + fios(volta)) * brilho;
    gl_FragColor = vec4(revelar(cor), 1.);
    #include <colorspace_fragment>
  }
`;

/**
 * Vidro com o perfume dentro, sem a transmissão do three: cada ponto da casca
 * segue o raio pela parede grossa e pelo líquido. É opaco e custa uma passada.
 */
export function criarVidro(giro: { value: Matrix3 }) {
  return new ShaderMaterial({
    uniforms: { giro },
    vertexShader: /* glsl */ `
      varying vec3 lugar;
      varying vec3 normalDoVidro;
      varying vec3 olho;
      void main() {
        lugar = position;
        normalDoVidro = normal;
        olho = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: FRAGMENTO,
  });
}
