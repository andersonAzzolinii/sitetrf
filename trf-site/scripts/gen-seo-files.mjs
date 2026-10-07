/**
 * Gera sitemap.xml e robots.txt em dist/, depois do build.
 *
 *   node scripts/gen-seo-files.mjs
 *
 * A origem vem de VITE_SITE_ORIGIN (a mesma usada pelo <Seo>).
 */
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(root, 'dist');
const PAGES = join(root, 'src/content/pages');

if (!existsSync(DIST)) {
  console.error('dist/ nao existe — rode o build antes');
  process.exit(1);
}

const ORIGIN = (process.env.VITE_SITE_ORIGIN ?? 'https://example.com').replace(/\/$/, '');
const today = new Date().toISOString().slice(0, 10);

/* as rotas saem dos arquivos de conteudo, nao do dist: assim o sitemap nao
   inclui paginas internas como /_kitchen-sink */
const routes = [
  ...new Set(
    readdirSync(PAGES)
      .filter((f) => f.endsWith('.ts') && f !== 'index.ts' && f !== 'types.ts')
      .map((f) => readFileSync(join(PAGES, f), 'utf8').match(/route:\s*['"]([^'"]+)/)?.[1])
      .filter(Boolean),
  ),
].sort();

const sitemap =
  `<?xml version="1.0" encoding="UTF-8"?>\n` +
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  routes.map((r) => `<url><loc>${ORIGIN}${r}</loc><lastmod>${today}</lastmod></url>`).join('\n') +
  `\n</urlset>\n`;

writeFileSync(join(DIST, 'sitemap.xml'), sitemap);

/* O robots.txt do site ORIGINAL e `Disallow: /` porque ele esta em
   pre-lancamento. Aqui vai o oposto: liberado, com o sitemap declarado. */
writeFileSync(
  join(DIST, 'robots.txt'),
  `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`,
);

console.log(`sitemap.xml com ${routes.length} rotas`);
console.log(`robots.txt (Allow: /) — origem: ${ORIGIN}`);
if (ORIGIN.includes('example.com'))
  console.log('\nAVISO: VITE_SITE_ORIGIN nao definido; os links saem com example.com');
