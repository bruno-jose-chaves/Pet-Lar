// Pet Lar · L-42: coloca a versão no endereço dos arquivos JS e CSS antes de publicar.
// Roda sozinho no deploy (wrangler.jsonc → build.command). Pode rodar de novo sem problema.
// Uso: node scripts/versionar.mjs [pasta]   (padrão: ./public)
// Como funciona: calcula uma "impressão digital" de todos os JS e CSS. Cada import ("./ui.js")
// vira "./ui.js?v=<impressão>", e o index.html aponta para "/js/app.js?v=<impressão>".
// Assim o navegador guarda esses arquivos por 1 ano e só baixa de novo quando algo muda.
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import { createHash } from "node:crypto";

const PUB = process.argv[2] || "public";
const tira = s => s.replace(/\?v=[0-9a-f]{10}/g, "");
const listar = d => readdirSync(d).flatMap(n => { const p = join(d, n); return statSync(p).isDirectory() ? listar(p) : [p]; });

const arquivos = [...listar(join(PUB, "js")), ...listar(join(PUB, "css"))].filter(p => [".js", ".css"].includes(extname(p))).sort();
const h = createHash("sha256");
for (const p of arquivos) { h.update(p); h.update(tira(readFileSync(p, "utf8"))); }
const V = h.digest("hex").slice(0, 10);

// imports relativos: from "./x.js", import("../x.js"), import(`./pages/${m}.js`), import "./x.js"
const IMP = /((?:\bfrom|\bimport)\s*\(?\s*)(["'`])(\.{1,2}\/[^"'`\n]+?\.js)(\?v=[0-9a-f]{10})?\2/g;
let nJs = 0;
for (const p of arquivos.filter(p => p.endsWith(".js"))) {
  const s = readFileSync(p, "utf8");
  const n = s.replace(IMP, (_, a, q, url) => `${a}${q}${url}?v=${V}${q}`);
  if (n !== s) { writeFileSync(p, n); nJs++; }
}
const HTML = /((?:src|href)=")(\/(?:js|css)\/[^"?]+\.(?:js|css))(\?v=[0-9a-f]{10})?"/g;
let nHtml = 0;
for (const p of listar(PUB).filter(p => p.endsWith(".html"))) {
  const s = readFileSync(p, "utf8");
  const n = s.replace(HTML, (_, a, url) => `${a}${url}?v=${V}"`);
  if (n !== s) { writeFileSync(p, n); nHtml++; }
}
// só agora (com os endereços versionados) os JS/CSS podem ficar guardados por 1 ano
const HD = join(PUB, "_headers");
const hd = readFileSync(HD, "utf8").replace(/^(\/(?:js|css)\/\*\n  Cache-Control: )no-cache$/gm, "$1public, max-age=31536000, immutable");
writeFileSync(HD, hd);
console.log(`versão ${V}: ${nJs} arquivos JS e ${nHtml} páginas atualizados`);
