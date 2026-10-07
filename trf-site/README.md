# TRF site — reconstrução em React + Vite

Réplica do `trfautomation.com` em React 19 + Vite 8 + TypeScript, pré-renderizada
como HTML estático. **84 páginas, 896 blocos.**

O levantamento que serviu de base está em [`../levantamento-trf/`](../levantamento-trf/)
e o plano em [`../PLANO-RECONSTRUCAO.md`](../PLANO-RECONSTRUCAO.md).

---

## Rodar

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # dist/ com 84 HTMLs + sitemap + robots
npm run preview      # serve o dist
```

Para comparar com o original lado a lado:

```
..\levantamento-trf\servir-espelho.cmd    →  http://localhost:8080
npm run dev                               →  http://localhost:5173
```

---

## Fidelidade

Medida contra o espelho do site original, comparando o `<main>` pixel a pixel
em 5 larguras (1920 / 1440 / 1024 / 768 / 390):

| | |
|---|---|
| **Diferença média de pixels** | **0,04 % – 0,3 %** |
| **Altura de cada página** | idêntica em todas as rotas e larguras |
| **Texto** | **0 linhas divergentes** em 84 páginas (~30 mil linhas) |
| **Acessibilidade** | 0 problemas nas 84 páginas (alt, h1 único, landmarks, hierarquia) |
| **Console** | 0 erros, 0 requisições 4xx |

Reproduza com `npm run diff` (precisa dos dois servidores no ar).

---

## Arquitetura

**As 83 páginas internas são a mesma página.** Agrupando as rotas por assinatura
de seções, a diferença entre elas é só quantos blocos `sec` têm e em que ordem.
Então o site é um renderizador de blocos:

```
src/content/pages/*.ts   →  Page { blocks: Block[] }
         ↓
   BlockRenderer          →  mapeia type → componente
         ↓
   25 componentes de bloco
```

Só a home tem layout próprio (`content/pages/home.ts`, escrito à mão). As outras
83 são **geradas** do HTML espelhado:

```bash
node scripts/extract-content.mjs            # regenera os 83 arquivos
node scripts/extract-content.mjs --verify   # só confere, não escreve
```

### Pastas

```
src/
├─ content/        dados: types, nav, site, roi-data, pages/ (84 arquivos)
├─ components/
│  ├─ chrome/      header, mega menu, footer, breadcrumbs
│  ├─ blocks/      os 25 blocos + inner.tsx (miolos reutilizáveis)
│  ├─ primitives/  Button, PN, Eyebrow, Arrow, GoLink, Picture, Ornaments
│  └─ icons/       icons.tsx (gerado) — 47 ícones do original
├─ lib/            BlockRenderer, Rich, Seo, hooks
├─ pages/          StandardPage, NotFound, KitchenSink
├─ styles/         6 camadas + components/ (8 arquivos)
└─ routes.tsx      as 84 rotas, montadas a partir dos dados
```

### CSS

Port direto do `site.css` original (75 KB), reorganizado em camadas e com os
`!important` eliminados. **A ordem dos imports em `styles/index.css` é a cascata**
— está documentada lá e mudá-la quebra overrides em silêncio.

O original cresceu por emendas no fim do arquivo que sobrescrevem o topo. O que
está aqui são os **valores resolvidos**; onde a cascata exigiu um seletor
qualificado no lugar de um `!important`, há um comentário dizendo por quê.

---

## Scripts

| | |
|---|---|
| `npm run dev` | servidor de desenvolvimento |
| `npm run build` | SSG: 84 HTMLs + sitemap.xml + robots.txt |
| `npm run verify` | confere assets referenciados e re-extrai o conteúdo |
| `npm run diff` | diff visual contra o espelho do original |
| `npm run lint` | oxlint |

Em `scripts/`, para investigar divergências:

| | |
|---|---|
| `visual-diff.mjs` | diff de pixels, gera `out/diff/relatorio.html` |
| `sections.mjs` | compara a altura de cada `<section>` — acha *onde* diverge |
| `measure.mjs` | compara propriedades computadas de seletores |
| `verify-text.mjs` | compara o texto renderizado linha a linha (`--all`) |
| `audit.mjs` | acessibilidade, erros de console, 404 |
| `check-assets.mjs` | toda imagem referenciada existe em `public/`? |
| `extract-icons.mjs` | regenera `components/icons/icons.tsx` |
| `shot.mjs` | screenshot avulso + fontes carregadas + erros |

No Git Bash, prefixe com `MSYS_NO_PATHCONV=1` — senão o shell converte a rota
`/` em caminho Windows e o Playwright recebe uma URL inválida.

---

## Configuração

`.env` (ver `.env.example`):

| | |
|---|---|
| `VITE_SITE_ORIGIN` | origem pública; entra no canonical, no Open Graph e no sitemap |
| `VITE_LEADS_API` | **vazio = modo mock** (payload no console, nada sai da máquina) |

Os formulários — contato, catálogo, ROI, privacidade e ombudsman — validam de
verdade (inclusive recusando e-mail pessoal onde o original recusa) e mostram os
estados de erro e sucesso. Só a entrega é plugável.

> O endpoint do site original (`trfpanel.trfautomation.com/api/leads`) está
> registrado comentado no `.env.example`. Apontar para lá grava leads **reais**
> no CRM da Torfresma.

---

## Peso

Primeira carga, gzipped, sem imagens:

| | |
|---|---|
| HTML (média) | 11 KB |
| CSS | 13 KB |
| JS app + chunk da página | 28 KB |
| JS vendor (React + Router) | 93 KB |
| **total** | **145 KB** |

Cada página carrega só o seu chunk de conteúdo (3–29 KB), não os 84.

O conteúdo todo vem no HTML: a página renderiza sem JS. Os 93 KB de vendor são
o custo do React — o original faz o mesmo com 2,5 KB de JS inline. Se esse peso
incomodar, o caminho é desligar a hidratação nas rotas sem interação e mantê-la
só onde há mega menu, contadores e formulários.

---

## Conteúdo de terceiros

Textos, fotos, logo TRF e os 14 logos de parceiros (ABB, FANUC, KUKA, Rockwell,
Siemens, Interroll, Intralox, UL, PMMI, EcoVadis) são da Torfresma e dos
respectivos donos. O design e a arquitetura são a parte reaproveitável; texto,
imagens e marca precisam ser substituídos, a menos que você tenha direito sobre
eles. O crédito da agência no rodapé está vazio (`SITE.developedBy`).

Ver também [`NOTAS-TECNICAS.md`](NOTAS-TECNICAS.md) para decisões e pendências.
