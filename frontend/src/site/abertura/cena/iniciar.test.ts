import { Texture, TextureLoader } from "three";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { iniciarCena, type Cena } from "./iniciar";

const gpu = vi.hoisted(() => ({
  render: vi.fn(),
  setPixelRatio: vi.fn(),
  setSize: vi.fn(),
  dispose: vi.fn(),
  forceContextLoss: vi.fn(),
  compileAsync: vi.fn(() => Promise.resolve()),
  debug: { onShaderError: undefined as undefined | ((...erro: unknown[]) => void) },
  info: { programs: [] as { getUniforms: () => void }[] },
}));

vi.mock("three", async (original) => ({
  ...(await original<typeof import("three")>()),
  WebGLRenderer: class {
    constructor() {
      Object.assign(this, gpu);
    }
  },
}));

const ALTURA = 800;
let quadros: Map<number, FrameRequestCallback>;
let relogio: number;
let cena: Cena;
const aoRolar = vi.fn();
const aoFalhar = vi.fn();
const rotulo = new Texture<HTMLImageElement>();
const canvas = document.createElement("canvas");
const contexto = { getProgramInfoLog: () => "", getShaderInfoLog: () => "" };
Object.defineProperties(canvas, {
  clientWidth: { value: 400 },
  clientHeight: { value: ALTURA },
});

function passarQuadro(ms = 16) {
  const [agendado] = quadros;
  if (!agendado) return;
  quadros.delete(agendado[0]);
  relogio += ms;
  agendado[1](relogio);
}

function rolarAte(telas: number) {
  vi.stubGlobal("scrollY", telas * ALTURA);
  window.dispatchEvent(new Event("scroll"));
}

beforeEach(async () => {
  vi.clearAllMocks();
  quadros = new Map();
  relogio = 1000;
  let ultimo = 0;
  vi.stubGlobal("requestAnimationFrame", (passar: FrameRequestCallback) => {
    quadros.set(++ultimo, passar);
    return ultimo;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => quadros.delete(id));
  vi.stubGlobal("scrollY", 0);
  vi.spyOn(TextureLoader.prototype, "loadAsync").mockResolvedValue(rotulo);
  cena = iniciarCena(canvas, { aoRolar, aoFalhar });
  await vi.waitFor(() => expect(quadros.size).toBe(1));
});

afterEach(() => {
  cena.encerrar();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test("desenha sem parar e avisa a rolagem a partir do primeiro quadro", () => {
  expect(aoRolar).not.toHaveBeenCalled();
  passarQuadro();
  passarQuadro();
  expect(gpu.render).toHaveBeenCalledTimes(2);
  expect(aoRolar).toHaveBeenCalledWith(0);
  expect(quadros.size).toBe(1);
});

test("pausada, só desenha quando a página rola", () => {
  passarQuadro();
  cena.pausar();
  passarQuadro();
  expect(quadros.size).toBe(0);

  rolarAte(0.5);
  passarQuadro();
  expect(aoRolar).toHaveBeenLastCalledWith(0.5);
  expect(quadros.size).toBe(0);

  cena.continuar();
  passarQuadro();
  expect(quadros.size).toBe(1);
});

test("dorme fora da tela e acorda na volta", () => {
  passarQuadro();
  rolarAte(2);
  passarQuadro();
  expect(quadros.size).toBe(0);
  expect(canvas.style.visibility).toBe("hidden");
  expect(gpu.render).toHaveBeenCalledOnce();

  rolarAte(1);
  passarQuadro();
  expect(canvas.style.visibility).toBe("visible");
  expect(gpu.render).toHaveBeenCalledTimes(2);
  expect(quadros.size).toBe(1);
});

test("dorme com a aba escondida", () => {
  passarQuadro();
  const escondida = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  document.dispatchEvent(new Event("visibilitychange"));
  expect(quadros.size).toBe(0);

  escondida.mockReturnValue(false);
  document.dispatchEvent(new Event("visibilitychange"));
  expect(quadros.size).toBe(1);
});

test.each([
  ["lento", 400, 40],
  ["lentíssimo", 60, 300],
])("aparelho %s perde resolução, no máximo duas vezes", (_, quantos, ms) => {
  gpu.setPixelRatio.mockClear();
  for (let i = 0; i < quantos; i++) passarQuadro(ms);
  expect(gpu.setPixelRatio).toHaveBeenCalledTimes(2);
});

test("os trancos do primeiro segundo não contam", () => {
  gpu.setPixelRatio.mockClear();
  for (let i = 0; i < 10; i++) passarQuadro(110);
  for (let i = 0; i < 200; i++) passarQuadro(16);
  expect(gpu.setPixelRatio).not.toHaveBeenCalled();
});

test("encerrar deixa zero quadros agendados e libera a placa de vídeo", async () => {
  const soltarRotulo = vi.spyOn(rotulo, "dispose");
  passarQuadro();
  cena.encerrar();
  await vi.waitFor(() => expect(gpu.forceContextLoss).toHaveBeenCalledOnce());

  expect(gpu.dispose).toHaveBeenCalledOnce();
  expect(soltarRotulo).toHaveBeenCalledOnce();
  rolarAte(0.2);
  cena.continuar();
  document.dispatchEvent(new Event("visibilitychange"));
  expect(quadros.size).toBe(0);
});

async function reiniciar() {
  cena.encerrar();
  await vi.waitFor(() => expect(gpu.forceContextLoss).toHaveBeenCalled());
  vi.clearAllMocks();
  quadros.clear();
  cena = iniciarCena(canvas, { aoRolar, aoFalhar });
}

test("sair enquanto o rótulo carrega não cria a cena e solta o rótulo", async () => {
  let entregar = () => {};
  vi.spyOn(TextureLoader.prototype, "loadAsync").mockReturnValue(
    new Promise((pronto) => (entregar = () => pronto(rotulo))),
  );
  const soltarRotulo = vi.spyOn(rotulo, "dispose");
  await reiniciar();
  soltarRotulo.mockClear();

  cena.encerrar();
  entregar();
  await vi.waitFor(() => expect(soltarRotulo).toHaveBeenCalledOnce());
  expect(gpu.setSize).not.toHaveBeenCalled();
  expect(quadros.size).toBe(0);
  expect(aoFalhar).not.toHaveBeenCalled();
});

test("sair enquanto os shaders compilam só solta a placa depois de compilar", async () => {
  let compilar = () => {};
  gpu.compileAsync.mockReturnValueOnce(new Promise((pronto) => (compilar = pronto)));
  await reiniciar();
  await vi.waitFor(() => expect(gpu.compileAsync).toHaveBeenCalledOnce());

  cena.encerrar();
  await Promise.resolve();
  expect(gpu.dispose).not.toHaveBeenCalled();

  compilar();
  await vi.waitFor(() => expect(gpu.forceContextLoss).toHaveBeenCalledOnce());
  expect(gpu.dispose).toHaveBeenCalledOnce();
  expect(quadros.size).toBe(0);
  expect(aoFalhar).not.toHaveBeenCalled();
});

test("shader recusado pelo aparelho avisa antes do primeiro quadro", async () => {
  const recusar = () => gpu.debug.onShaderError?.(contexto, {}, {}, {});
  gpu.info.programs = [{ getUniforms: recusar }];
  vi.spyOn(console, "error").mockImplementation(() => {});
  await reiniciar();
  await vi.waitFor(() => expect(aoFalhar).toHaveBeenCalledOnce());
  gpu.info.programs = [];

  expect(quadros.size).toBe(0);
  expect(aoRolar).not.toHaveBeenCalled();
  cena.continuar();
  rolarAte(0.2);
  expect(quadros.size).toBe(0);
});

test("contexto perdido para o ciclo e avisa; depois de encerrar, não", () => {
  canvas.dispatchEvent(new Event("webglcontextlost"));
  expect(aoFalhar).toHaveBeenCalledOnce();
  expect(quadros.size).toBe(0);

  cena.encerrar();
  canvas.dispatchEvent(new Event("webglcontextlost"));
  expect(aoFalhar).toHaveBeenCalledOnce();
});
