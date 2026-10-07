/**
 * Auditoria de acessibilidade e performance nas paginas servidas.
 *
 *   node scripts/audit.mjs [base]        # default http://localhost:5173
 *
 * Nao substitui o Lighthouse; cobre o que da para checar de forma
 * deterministica e em todas as 84 rotas de uma vez.
 */
import { chromium } from 'playwright';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.argv[2] ?? 'http://localhost:5173';

const routes = [
  ...new Set(
    readdirSync(join(root, 'src/content/pages'))
      .filter((f) => f.endsWith('.ts') && f !== 'index.ts')
      .map((f) => readFileSync(join(root, 'src/content/pages', f), 'utf8').match(/route:\s*['"]([^'"]+)/)?.[1])
      .filter(Boolean),
  ),
].sort();

const browser = await chromium.launch();
const issues = [];
const add = (route, kind, detail) => issues.push({ route, kind, detail });

let totalBytes = 0;
let pagesChecked = 0;

for (const route of routes) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  let bytes = 0;
  const errors = [];
  const bad = [];
  page.on('response', (r) => {
    const len = Number(r.headers()['content-length'] ?? 0);
    bytes += len;
    if (r.status() >= 400) bad.push(`${r.status()} ${r.url().replace(BASE, '')}`);
  });
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 120));
  });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message.slice(0, 120)));

  await page.goto(BASE + route, { waitUntil: 'networkidle', timeout: 90000 }).catch(() => {});
  await page.waitForTimeout(250);

  const a11y = await page.evaluate(() => {
    const out = { noAlt: 0, emptyLinks: 0, h1: 0, order: [], lang: document.documentElement.lang, landmarks: {} };
    document.querySelectorAll('img').forEach((i) => {
      if (!i.hasAttribute('alt')) out.noAlt++;
    });
    document.querySelectorAll('a').forEach((a) => {
      // textContent, nao innerText: innerText e vazio para o que esta oculto
      // (os links do mega menu dentro de um <details> fechado)
      const t = (a.textContent || '').trim();
      if (!t && !a.getAttribute('aria-label') && !a.querySelector('img,svg')) out.emptyLinks++;
    });
    out.h1 = document.querySelectorAll('h1').length;
    out.order = Array.from(document.querySelectorAll('h1,h2,h3,h4')).map((h) => Number(h.tagName[1]));
    out.landmarks = {
      header: document.querySelectorAll('header').length,
      nav: document.querySelectorAll('nav').length,
      main: document.querySelectorAll('main').length,
      footer: document.querySelectorAll('footer').length,
    };
    return out;
  });

  if (bad.length) add(route, 'http', bad.slice(0, 3).join(', '));
  if (errors.length) add(route, 'console', errors.slice(0, 2).join(' | '));
  if (a11y.noAlt) add(route, 'a11y', `${a11y.noAlt} img sem alt`);
  if (a11y.emptyLinks) add(route, 'a11y', `${a11y.emptyLinks} link sem texto acessivel`);
  if (a11y.h1 !== 1) add(route, 'a11y', `${a11y.h1} <h1> (esperado 1)`);
  if (a11y.landmarks.main !== 1) add(route, 'a11y', `${a11y.landmarks.main} <main>`);
  if (!a11y.lang) add(route, 'a11y', 'sem lang no <html>');

  // salto de nivel de titulo (ex.: h2 -> h4)
  for (let i = 1; i < a11y.order.length; i++) {
    if (a11y.order[i] - a11y.order[i - 1] > 1) {
      add(route, 'a11y', `salto de titulo h${a11y.order[i - 1]} -> h${a11y.order[i]}`);
      break;
    }
  }

  totalBytes += bytes;
  pagesChecked++;
  await page.close();
}

await browser.close();

console.log(`${pagesChecked} paginas auditadas em ${BASE}`);
console.log(`peso medio por pagina: ${(totalBytes / pagesChecked / 1024).toFixed(0)} KB\n`);

if (!issues.length) {
  console.log('nenhum problema encontrado');
} else {
  const byKind = {};
  for (const i of issues) (byKind[i.kind] ??= []).push(i);
  for (const [kind, list] of Object.entries(byKind)) {
    console.log(`## ${kind} (${list.length})`);
    const seen = new Map();
    for (const i of list) {
      const k = i.detail;
      if (!seen.has(k)) seen.set(k, []);
      seen.get(k).push(i.route);
    }
    for (const [detail, rs] of [...seen].sort((a, b) => b[1].length - a[1].length).slice(0, 12)) {
      console.log(`  ${String(rs.length).padStart(3)}x  ${detail}`);
      console.log(`        ex: ${rs.slice(0, 2).join(', ')}`);
    }
    console.log();
  }
  process.exitCode = 1;
}
