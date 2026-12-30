// Soma o JavaScript comprimido que o site público pode baixar, fora da cena 3D.
// Lê o manifesto do Vite: rodar depois de `npm run build -- --manifest`, em frontend/.
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const LIMITE = 200 * 1024;
const ENTRADA = "index.html";
const CENA_3D = "src/site/visao/abertura/cena/iniciar.ts";

const manifesto = JSON.parse(readFileSync("dist/.vite/manifest.json", "utf8"));
for (const chave of [ENTRADA, CENA_3D]) {
  if (!manifesto[chave]) throw new Error(`${chave} não está no manifesto do Vite.`);
}

const vistos = new Set([CENA_3D]);
const arquivos = new Set();

function visitar(chave) {
  if (vistos.has(chave)) return;
  vistos.add(chave);
  const { file, imports = [], dynamicImports = [] } = manifesto[chave];
  if (file.endsWith(".js")) arquivos.add(file);
  [...imports, ...dynamicImports].forEach(visitar);
}

visitar(ENTRADA);

let total = 0;
for (const arquivo of arquivos) {
  const peso = gzipSync(readFileSync(`dist/${arquivo}`)).length;
  total += peso;
  console.log(`${(peso / 1024).toFixed(1).padStart(7)} KB  ${arquivo}`);
}
console.log(`${(total / 1024).toFixed(1).padStart(7)} KB  total, limite ${LIMITE / 1024} KB`);
if (total > LIMITE) process.exit(1);
