import { PerspectiveCamera, Vector3 } from "three";

const CAMPO = 28;
// Do pé ao topo do botão, com a folga da perspectiva.
const ALTURA_DO_FRASCO = 3.72;
const MEIO_DO_FRASCO = 0.35;

export type Tela = {
  largura: number;
  altura: number;
  /** Altura sem contar a barra do navegador, que some ao rolar. */
  visivel: number;
};

/** Põe o frasco inteiro no espaço livre: à direita do texto ou acima dele. */
export function enquadrar({ largura, altura, visivel }: Tela) {
  const emPe = largura < altura;
  const topo = emPe ? 64 + visivel * 0.05 : 112;
  const frasco = emPe ? Math.max(260, visivel - topo - 290) : visivel - topo - 48;
  const pixelsPorUnidade = frasco / ALTURA_DO_FRASCO;
  return {
    distancia: altura / pixelsPorUnidade / (2 * Math.tan((CAMPO * Math.PI) / 360)),
    x: (emPe ? visivel * 0.037 : largura * 0.235) / pixelsPorUnidade,
    y: (altura / 2 - topo - frasco / 2) / pixelsPorUnidade - MEIO_DO_FRASCO,
  };
}

/** Câmera que sai da frente do frasco e entra no jato. */
export function criarCamera() {
  const camera = new PerspectiveCamera(CAMPO, 1, 0.1, 60);
  const alvo = new Vector3();
  const destino = new Vector3();
  return {
    camera,
    ajustar({ largura, altura }: Tela) {
      camera.aspect = largura / altura;
      camera.updateProjectionMatrix();
    },
    mergulhar(distancia: number, bico: Vector3, quanto: number) {
      destino.set(bico.x - 0.9, bico.y + 0.1, 3.1);
      camera.position.set(0, 0, distancia).lerp(destino, quanto);
      destino.set(bico.x - 0.15, bico.y - 0.05, 0);
      camera.lookAt(alvo.set(0, 0, 0).lerp(destino, quanto));
    },
  };
}
