/**
 * Gera uma versao Markdown de cada pagina e o /llms.txt, como o original.
 *
 *   node scripts/gen-markdown.mjs      (roda depois do build)
 *
 * O site original publica `<link rel="alternate" type="text/markdown">` em toda
 * pagina e um llms.txt na raiz. Como aqui o conteudo ja e dado estruturado,
 * serializar para Markdown e so percorrer os blocos.
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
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

/* Os arquivos de conteudo sao TS; em vez de compilar, extraimos o literal.
   Funciona porque o gerador escreve sempre no mesmo formato. */
function loadPage(file) {
  const src = readFileSync(join(PAGES, file), 'utf8');
  const start = src.indexOf('= {');
  if (start < 0) return null;
  const body = src.slice(start + 2, src.lastIndexOf('};') + 1);
  try {
    return new Function(`"use strict"; return (${body});`)();
  } catch {
    return null;
  }
}

/* ---- serializacao ------------------------------------------------------- */

const spans = (arr) => {
  if (typeof arr === 'string') return arr;
  if (!Array.isArray(arr)) return '';
  return arr
    .map((s) => {
      if (typeof s === 'string') return s;
      switch (s.k) {
        case 'pn':
          return 'TRF' + (s.platform ?? '');
        case 'b':
          return `**${s.spans ? spans(s.spans) : s.t}**`;
        case 'a': {
          const href = s.to ? ORIGIN + s.to : s.href;
          return `[${s.spans ? spans(s.spans) : s.t}](${href})`;
        }
        default:
          return s.t ?? '';
      }
    })
    .join('');
};

function rich(body, out) {
  for (const b of body ?? []) {
    switch (b.k) {
      case 'p':
        out.push(spans(b.spans), '');
        break;
      case 'h3':
        out.push(`### ${spans(b.spans)}`, '');
        break;
      case 'ul':
      case 'checks':
        out.push(...b.items.map((i) => `- ${spans(i)}`), '');
        break;
      case 'ol':
        out.push(...b.items.map((i, n) => `${n + 1}. ${spans(i)}`), '');
        break;
      case 'table':
        out.push(
          `| ${b.head.map((h) => spans(h)).join(' | ')} |`,
          `|${b.head.map(() => '---').join('|')}|`,
          ...b.rows.map(
            (r) => `| ${r.map((c) => spans(c.spans) + (c.list ? ' ' + c.list.map(spans).join('; ') : '')).join(' | ')} |`,
          ),
          '',
        );
        break;
      case 'cards':
        for (const c of b.cards) {
          out.push(c.to ? `### [${spans(c.title)}](${ORIGIN}${c.to})` : `### ${spans(c.title)}`, '');
          if (c.text) out.push(spans(c.text), '');
          if (c.extra) rich(c.extra, out);
        }
        break;
      case 'icards':
        for (const c of b.cards) out.push(`### ${spans(c.title)}`, '', spans(c.text), '');
        break;
      case 'tiles':
        out.push(...b.links.map((l) => `- [${l.label}](${l.to ? ORIGIN + l.to : l.href})`), '');
        break;
      case 'inds':
        out.push(...b.items.map((i) => `- [${i.title}](${ORIGIN}${i.to}): ${i.text}`), '');
        break;
      case 'journey':
        for (const p of b.phases) {
          out.push(`${p.n}. **${spans(p.title)}**`);
          out.push(...p.items.map((i) => `    - ${spans(i)}`));
        }
        out.push('');
        break;
      case 'process':
        out.push(...b.steps.map((s) => `${s.n}. **${spans(s.title)}**${s.text ? ' — ' + spans(s.text) : ''}`), '');
        break;
      case 'specTiles':
        out.push(...b.items.map((i) => `- **${i.value}** — ${i.label}`), '');
        break;
      case 'go':
        out.push(`[${b.label}](${b.to ? ORIGIN + b.to : b.href})`, '');
        break;
      case 'ctas':
        out.push(...b.ctas.map((c) => `[${spans(c.label)}](${c.to ? ORIGIN + c.to : c.href})`), '');
        break;
      default:
        break;
    }
  }
}

function toMarkdown(page) {
  const out = [];
  const h1 = page.blocks.find((b) => b.type === 'hero')?.h1;
  out.push(`# ${h1 ? spans(h1) : page.title}`, '');
  out.push(page.description, '', `Source: ${ORIGIN}${page.route}`, '');

  for (const b of page.blocks) {
    if (b.h2) out.push(`## ${spans(b.h2)}`, '');
    if (b.intro) out.push(spans(b.intro), '');

    switch (b.type) {
      case 'prose':
      case 'split':
        rich(b.body, out);
        if (b.tail) rich(b.tail, out);
        break;
      case 'cardGrid':
        rich([{ k: 'cards', cards: b.cards }], out);
        break;
      case 'iconCards':
        rich([{ k: 'icards', cards: b.cards }], out);
        break;
      case 'tiles':
        rich([{ k: 'tiles', links: b.links }], out);
        break;
      case 'industryGrid':
        rich([{ k: 'inds', items: b.items }], out);
        break;
      case 'journey':
        rich([{ k: 'journey', phases: b.phases }], out);
        break;
      case 'process':
        rich([{ k: 'process', steps: b.steps }], out);
        break;
      case 'specTiles':
        rich([{ k: 'specTiles', items: b.items }], out);
        break;
      case 'specTable':
        rich([{ k: 'table', head: b.head, rows: b.rows }], out);
        break;
      case 'benefits':
      case 'productPoints':
        out.push(...b.items.map((i) => `- **${spans(i.title)}** — ${spans(i.text)}`), '');
        break;
      case 'numberStrip':
        out.push(...b.items.map((n) => `- **${n.value}${n.suffix ?? ''}** ${spans(n.label)}`), '');
        break;
      case 'faq':
        for (const q of b.items) {
          out.push(`### ${spans(q.q)}`, '');
          rich(q.a, out);
        }
        break;
      case 'final':
        if (b.lead) out.push(spans(b.lead), '');
        out.push(...b.ctas.map((c) => `[${spans(c.label)}](${c.to ? ORIGIN + c.to : c.href})`), '');
        break;
      default:
        break;
    }
  }

  out.push('---', '');
  out.push('TRF Industrial Automation | 14840 W 107th St, Lenexa, KS 66215, United States | (913) 242-8019');

  return out.join('\n').replace(/\n{3,}/g, '\n\n');
}

/* ---- escrita ------------------------------------------------------------ */

const files = readdirSync(PAGES).filter((f) => f.endsWith('.ts') && f !== 'index.ts' && f !== 'types.ts');
const index = [];
let n = 0;

for (const f of files) {
  const page = loadPage(f);
  if (!page?.blocks) continue;

  const md = toMarkdown(page);
  const rel = page.route === '/' ? 'index.md' : page.route.replace(/^\/|\/$/g, '') + '.md';
  const out = join(DIST, rel);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, md);
  index.push({ route: page.route, title: page.title, description: page.description, rel });
  n++;
}

index.sort((a, b) => a.route.localeCompare(b.route));

const llms =
  `# TRF Industrial Automation\n\n` +
  `> TRF Industrial Automation designs, builds and installs robotic palletizing, case packing and ` +
  `conveyor systems for food, beverage, CPG and other production lines across the United States. ` +
  `Keep your production running.\n\n` +
  `Serving the United States from 14840 W 107th St, Lenexa, KS 66215, United States. Phone (913) 242-8019.\n\n` +
  `## Pages\n\n` +
  index.map((p) => `- [${p.title}](${ORIGIN}/${p.rel}): ${p.description}`).join('\n') +
  '\n';

writeFileSync(join(DIST, 'llms.txt'), llms);

console.log(`${n} arquivos .md + llms.txt`);
if (n < files.length) console.log(`AVISO: ${files.length - n} paginas nao puderam ser lidas`);
