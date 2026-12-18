# sitetrf — guia do repositório

Repositório de sites e estudos de apresentação do Anderson. Responda sempre em **português**.
O Anderson trabalha no **cmd.exe** (Windows): comandos para ele em cmd ou PowerShell, nunca
grep/awk/sed. A pasta fica dentro do OneDrive.

## Antes de qualquer trabalho visual, 3D ou de movimento

Use a skill **`filme-3d-scroll`** (`.claude/skills/filme-3d-scroll/`). Ela é a referência do
padrão de qualidade aprovado pelo Anderson: página de produto em three.js como um filme
conduzido pelo scroll (macro que recua → produto flutuando → chicote com desfoque e flash),
com ingredientes em paralaxe, fundo de estúdio por cor e tipografia serifada revelada pela
câmera. Implementação de referência: `dielo/gelatos.html` + `gelatos.js` + `gelatos.css`.

Lições que valem para o repositório inteiro:

- **A referência do cliente manda.** Havendo vídeo, render ou campanha, estude quadro a quadro
  (folha de contato com `scripts/folha_de_contato.py`) e reproduza a linguagem dele. Não entregue
  "interface de site" genérica: o Anderson reprova como "lixo sem habilidade em design motion".
- **Na dúvida sobre o assunto, pergunte uma vez.** "Sabores" eram os seis gelatos da Diêlo, não
  tipos de máquina da Torfresma; uma suposição errada custou uma página inteira.
- **Verifique com fotos em pontos exatos do scroll** (`scripts/fotografar.mjs`), em 1440×900 e
  390×844, inclusive no meio das transições, antes de dizer que está pronto.

## Mapa

| Pasta | O que é | Como rodar |
|---|---|---|
| `trf-site/` | Réplica do trfautomation.com (TRF/Torfresma) em React 19 + Vite 8 + TypeScript, pré-renderizada (vite-react-ssg). 84 rotas geradas de dados; home própria em `src/pages/Home.tsx` + `src/home/`; tour 3D da fechadora em `/machine-tour/`. Detalhes em `trf-site/README.md` e `trf-site/NOTAS-TECNICAS.md`. | `cd trf-site` → `npm run dev` (http://localhost:5173) · `npm run build` (tsc + SSG + SEO) · `npm run lint` (oxlint) |
| `levantamento-trf/` | Levantamento do site original: espelho offline, HTML, CSS, JS, assets, conteúdo, análise. Base do `PLANO-RECONSTRUCAO.md`. | `levantamento-trf\servir-espelho.cmd` (http://localhost:8080) |
| `estudos-trf/` | Estudos de movimento da Torfresma: vídeos, previews HTML, cena de encaixotamento, scripts de render. Ver `estudos-trf/README.md`. | Abrir os previews num navegador com WebGL |
| `dielo/` | Acervo da Diêlo (sorvetes): mapa do site, catálogo, lojas, blog, estudo de paralaxe, modelos Blender/GLB dos Gelatos 490 ml, vídeos de referência. Independente da Torfresma. | Acervo: abrir `dielo/index.html`. Lançamento 3D: `dielo\servir.cmd` → http://localhost:8090/gelatos.html |
| `.claude/skills/` | Skills do projeto (`filme-3d-scroll`). | — |

## Pilhas e dependências

- **trf-site:** Node 24, npm, React 19, react-router 6, three 0.160 (+ @types/three), Playwright
  (testes visuais e fotos), pixelmatch/pngjs (diff contra o original). three.js entra por
  `import()` dinâmico só no cliente — nunca no código que roda no build SSG.
- **dielo:** HTML/CSS/JS puros, sem build. three r160 copiado em `dielo/vendor/three/` e
  resolvido por importmap (o CSP libera o importmap por hash — recalcule se mudar o bloco).
  Fontes locais: Fredoka (marca) e Playfair Display (exibição), ambas OFL.
- **Python 3.12** com OpenCV (`cv2`) e Pillow: inspeção de vídeo, imagens e GLB.
  Rode scripts que leem arquivos baixados com `python -I`. Não há ffmpeg na máquina.

## Modelos 3D

- `trf-site/public/assets/media/`: `machine-10453224.glb` (fechadora, **mm**, quantizado,
  malhas `g{N}_{i}` por subconjunto do STEP), `irb4600.glb` (robô, metros, nós `Axis1..6`
  e `ToolMount`), `gripper-11002495.glb` (garra, `FixedJaw`/`SlidingJaw`).
- `estudos-trf/modelos/TRF-Encaixotamento-Materiais.glb`: encaixotadora com caixa, latas,
  `Carro linear` e `Cabecote com 6 ventosas`.
- `dielo/modelos/Dielo-Gelatos-3D.glb`: seis potes `Diêlo • <Sabor>` (metros), tampa
  `Tampa • <Sabor>`; os `.blend` por sabor estão ao lado (Blender 4.5).
- O GLTFLoader troca espaços por `_` nos nomes: procure por nome normalizado.
  Inspecione qualquer GLB com `.claude/skills/filme-3d-scroll/scripts/inspecionar_glb.py`.

## Git

- `main` local recebe os branches `feat/*` por merge. Trabalho novo vai em branch próprio
  (`feat/...`); commit e push só quando o Anderson pedir.
- O repositório carrega vídeos e modelos grandes: `git pull`/`fetch` dentro do OneDrive é lento.
  Antes de abrir outro fetch, veja se já há um git rodando; use `GIT_TERMINAL_PROMPT=0`.
- Há um stash `torfresma: home em filme 3D (cinema.ts/Film.tsx)` com uma home da Torfresma em
  filme 3D (rascunho anterior à skill, com IK do IRB 4600). Recupere com `git stash list` /
  `git stash apply` se for portar a técnica para o `trf-site`.

## Convenções

- Pare os servidores que você abrir (pelo PID ou pela porta) e apague scripts temporários.
- Arquivos temporários vão no scratchpad da sessão, não no repositório.
- Imagens, identidade e produtos da Diêlo e da TRF pertencem aos titulares: o material é de
  estudo interno; antes de publicar, confirmar o uso com o cliente.
