// Carrega a página pública em 4G simulado, com a CPU 4 vezes mais lenta, e imprime o maior
// conteúdo, os saltos de layout e o JavaScript comprimido fora da cena 3D.
// Uso: node medir-pagina.mjs <endereço CDP do navegador> <endereço da página>
import { gzipSync } from "node:zlib";

const [endereco, pagina] = process.argv.slice(2);
const CARGAS = 3;
const METAS = { lcp: 2500, cls: 0.1, js: 200 * 1024 };
const CENA_3D = /\/assets\/iniciar-[\w-]+\.js$/;
const REDE_4G = {
  offline: false,
  latency: 150,
  downloadThroughput: (1.6e6 / 8) | 0,
  uploadThroughput: (750e3 / 8) | 0,
};
const TELA = { width: 390, height: 844, deviceScaleFactor: 3, mobile: true };
const OBSERVAR = `
  window.medidas = { lcp: 0, cls: 0 };
  new PerformanceObserver((lista) => {
    for (const { startTime } of lista.getEntries()) window.medidas.lcp = startTime;
  }).observe({ type: "largest-contentful-paint", buffered: true });
  let janela = { soma: 0, inicio: 0, fim: 0 };
  new PerformanceObserver((lista) => {
    for (const { startTime, value, hadRecentInput } of lista.getEntries()) {
      if (hadRecentInput) continue;
      const nova = startTime - janela.fim > 1000 || startTime - janela.inicio > 5000;
      janela = nova ? { soma: 0, inicio: startTime } : janela;
      janela.soma += value;
      janela.fim = startTime;
      window.medidas.cls = Math.max(window.medidas.cls, janela.soma);
    }
  }).observe({ type: "layout-shift", buffered: true });`;
const ROLAR = `(async () => {
  for (let y = 0; y < document.body.scrollHeight; y += 400) {
    window.scrollTo(0, y);
    await new Promise((pronto) => setTimeout(pronto, 150));
  }
})()`;

const pausa = (ms) => new Promise((pronto) => setTimeout(pronto, ms));

async function conectar(url) {
  const soquete = new WebSocket(url);
  await new Promise((pronto, erro) => {
    soquete.onopen = pronto;
    soquete.onerror = () => erro(new Error("sem conexão com o navegador"));
  });
  const pendentes = new Map();
  const ouvintes = [];
  let ultimo = 0;
  soquete.onmessage = ({ data }) => {
    const mensagem = JSON.parse(data);
    if (!mensagem.id) return ouvintes.forEach((ouvir) => ouvir(mensagem));
    const { pronto, erro } = pendentes.get(mensagem.id);
    pendentes.delete(mensagem.id);
    if (mensagem.error) erro(new Error(mensagem.error.message));
    else pronto(mensagem.result);
  };
  const pedir = (method, params = {}, sessionId) =>
    new Promise((pronto, erro) => {
      pendentes.set(++ultimo, { pronto, erro });
      soquete.send(JSON.stringify({ id: ultimo, method, params, sessionId }));
    });
  return { pedir, ouvintes, fechar: () => soquete.close() };
}

async function abrirAba(navegador) {
  const { targetId } = await navegador.pedir("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await navegador.pedir("Target.attachToTarget", { targetId, flatten: true });
  const pedir = (metodo, parametros) => navegador.pedir(metodo, parametros, sessionId);
  await pedir("Page.enable");
  await pedir("Network.enable");
  await pedir("Network.setCacheDisabled", { cacheDisabled: true });
  await pedir("Emulation.setDeviceMetricsOverride", TELA);
  await pedir("Emulation.setTouchEmulationEnabled", { enabled: true });
  await pedir("Network.emulateNetworkConditions", REDE_4G);
  await pedir("Emulation.setCPUThrottlingRate", { rate: 4 });
  await pedir("Page.addScriptToEvaluateOnNewDocument", { source: OBSERVAR });
  const fechar = () => navegador.pedir("Target.closeTarget", { targetId });
  return { sessionId, pedir, fechar };
}

async function avaliar(aba, expression) {
  const { result, exceptionDetails } = await aba.pedir("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (exceptionDetails) throw new Error(exceptionDetails.text);
  return result.value;
}

async function carregar(navegador) {
  const aba = await abrirAba(navegador);
  const scripts = new Map();
  let carregada = false;
  navegador.ouvintes.length = 0;
  navegador.ouvintes.push(({ method, params, sessionId }) => {
    if (sessionId !== aba.sessionId) return;
    if (method === "Page.loadEventFired") carregada = true;
    if (method === "Network.responseReceived" && params.type === "Script") {
      scripts.set(params.requestId, params.response.url);
    }
  });
  await aba.pedir("Page.navigate", { url: pagina });
  for (let espera = 0; !carregada && espera < 60_000; espera += 100) await pausa(100);
  if (!carregada) throw new Error(`${pagina} não terminou de carregar em 60 s`);
  await pausa(4000);
  const { lcp } = await avaliar(aba, "window.medidas");
  // rolar até o fim baixa o que só vem depois, e conta os saltos do caminho
  await avaliar(aba, ROLAR);
  await pausa(3000);
  const { cls } = await avaliar(aba, "window.medidas");
  const arquivos = [];
  for (const [requestId, url] of scripts) {
    const { body, base64Encoded } = await aba.pedir("Network.getResponseBody", { requestId });
    const bytes = Buffer.from(body, base64Encoded ? "base64" : "utf8");
    arquivos.push({ url, peso: gzipSync(bytes).length });
  }
  await aba.fechar();
  return { lcp, cls, arquivos };
}

const mediana = (numeros) => [...numeros].sort((a, b) => a - b)[Math.floor(numeros.length / 2)];
const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

const navegador = await conectar(endereco);
const cargas = [];
for (let vez = 0; vez < CARGAS; vez++) cargas.push(await carregar(navegador));
navegador.fechar();

const lcp = mediana(cargas.map((carga) => carga.lcp));
const cls = Math.max(...cargas.map((carga) => carga.cls));
const arquivos = cargas[0].arquivos;
const publicos = arquivos.filter(({ url }) => !CENA_3D.test(url));
const js = publicos.reduce((soma, { peso }) => soma + peso, 0);
for (const { url, peso } of arquivos) {
  const nota = CENA_3D.test(url) ? "  (cena 3D, fora da conta)" : "";
  console.log(`  ${kb(peso).padStart(9)}  ${new URL(url).pathname}${nota}`);
}
const linhas = [
  ["maior conteúdo (LCP), mediana", lcp > 0 && lcp <= METAS.lcp, `${Math.round(lcp)} ms`,
    `${METAS.lcp} ms`, cargas.map((carga) => Math.round(carga.lcp)).join(", ")],
  ["saltos de layout (CLS), pior", cls <= METAS.cls, cls.toFixed(3), METAS.cls],
  ["JavaScript público em gzip", js > 0 && js <= METAS.js, kb(js), kb(METAS.js)],
];
for (const [nome, passou, valor, meta, detalhe] of linhas) {
  const cargasDe = detalhe ? `, cargas: ${detalhe}` : "";
  console.log(`${passou ? "passou" : "FALHOU"}  ${nome}: ${valor} (meta ${meta}${cargasDe})`);
}
process.exit(linhas.every(([, passou]) => passou) ? 0 : 1);
