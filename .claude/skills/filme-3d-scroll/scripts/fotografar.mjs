// Fotografa uma pagina de filme 3D em pontos exatos do scroll (indice de cena p).
//
// Uso (a pagina precisa estar servida por http, ex.: python -m http.server 8090):
//   node fotografar.mjs <url> <largura> <altura> <lista_de_p> <pasta_saida> [espera_ms=2600] [reduce]
//   node fotografar.mjs http://localhost:8090/gelatos.html 1440 900 0,1.05,1.45,1.9 C:/tmp/fotos
//
// p e o indice continuo de cena: 1.45 = 45% do caminho dentro da secao 1.
// "reduce" emula prefers-reduced-motion: camera crava na cena, sem suavizacao
// (bom para comparar enquadramentos). Sem ele, aumente a espera: no SwiftShader
// a suavizacao converge devagar (use 5000-7000 ms para o ultimo plano).
// O Playwright vem do trf-site/node_modules (resolvido a partir da raiz do repo).
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import path from 'path';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const require = createRequire(path.join(raiz, 'trf-site', 'package.json'));
const { chromium } = require('playwright');

const [, , url, w, h, lista, saida, espera = '2600', modo] = process.argv;
if (!saida) {
  console.error('uso: node fotografar.mjs <url> <largura> <altura> <p1,p2,...> <pasta> [espera_ms] [reduce]');
  process.exit(1);
}
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: +w, height: +h }, reducedMotion: modo === 'reduce' ? 'reduce' : 'no-preference' });
const avisos = [];
page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) avisos.push(m.type() + ' ' + m.text().slice(0, 300)); });
page.on('pageerror', (e) => avisos.push('PAGEERROR ' + e.message));
await page.goto(url, { waitUntil: 'load' });
try {
  await page.waitForSelector('.live', { timeout: 90000 });
} catch {
  avisos.push('a pagina nunca ficou .live: ' + (await page.$eval('.film', (e) => e.className).catch(() => '?')));
}
for (const p of lista.split(',').map(Number)) {
  await page.evaluate((p) => {
    const s = document.querySelectorAll('[data-shot]');
    const i = Math.min(s.length - 1, Math.floor(p));
    scrollTo(0, s[i].getBoundingClientRect().top + scrollY + (p - i) * s[i].offsetHeight);
  }, p);
  await page.waitForTimeout(+espera);
  await page.screenshot({ timeout: 180000, path: `${saida}/p${w}-${p.toFixed(2)}.png` });
}
console.log(avisos.slice(0, 12).join('\n') || 'sem erros no console');
await browser.close();
