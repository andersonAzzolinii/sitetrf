# Referência completa — filme 3D conduzido pelo scroll

Complementa o [SKILL.md](SKILL.md). Aqui estão todos os números do lançamento dos Gelatos
Diêlo, a anatomia de cada arquivo, os erros cometidos (e como foram resolvidos) e o roteiro
para portar a técnica. Os números são os de `dielo/gelatos.js` e `dielo/gelatos.css` na
versão aprovada; se você mudar o código, atualize esta tabela.

---

## 1. Inventário de arquivos

| Arquivo | Papel |
|---|---|
| `dielo/gelatos.html` | Estrutura: cabeçalho, palco, barra, 8 seções (abertura, 6 sabores, encerramento), diálogo. Traz texto e foto de cada sabor (versão estática). CSP com hash do importmap. |
| `dielo/gelatos.css` | Fontes, cabeçalho, palco (sweep, canvas, leak, grain), seções-trilho, tipografia, revelação por variáveis, barra, diálogo, celular, movimento reduzido. |
| `dielo/gelatos.js` | Módulo: progresso do scroll, `ui(p)`, fichas, cena three.js, poses, câmera, ingredientes, fita de caramelo, ciclo de render. |
| `dielo/vendor/three/` | three r160 copiado de `trf-site/node_modules/three`: `three.module.min.js`, `jsm/loaders/GLTFLoader.js`, `jsm/utils/BufferGeometryUtils.js`, `jsm/environments/RoomEnvironment.js`, `LICENSE`. |
| `dielo/modelos/Dielo-Gelatos-3D.glb` | 2,3 MB, 6 potes, texturas embutidas, sem animação. |
| `dielo/PlayfairDisplay.woff2`, `PlayfairDisplay-Italic.woff2`, `OFL-Playfair.txt` | Serifa de exibição (Google Fonts, subconjunto latin, OFL). |
| `dielo/servir.cmd` | `python -m http.server 8090` + abre o navegador em `gelatos.html`. |
| `dielo/app.js`, `dielo/index.html` | Acervo: link "Lançamento Gelatos 3D" na barra e bloco "Ver o lançamento em 3D" na linha `potes-gelatos`. |
| `dielo/sobre.html`, `sobre.js`, `sobre.css` | Variante institucional (SKILL.md §8): placas fotográficas, contadores, mapa 3D dos pontos de venda. Reaproveita `gelatos.css` (palco, tipografia, barra). A rota `#/sobre` do acervo redireciona para cá. |
| `.claude/skills/filme-3d-scroll/scripts/` | `folha_de_contato.py`, `inspecionar_glb.py`, `fotografar.mjs`. |

---

## 2. Tabela de parâmetros

### 2.1 Tempo (janelas sobre o tempo local `lt` de cada seção)

| O quê | Janela / valor | Curva |
|---|---|---|
| Recuo do macro (`settle`) | `lt` 0 → 0,42 | `easeOut(seg())` — cúbica |
| Entrada do texto `--r` | 0,12 → 0,34 | `seg` (smoothstep) |
| Segunda linha `--r2` | `(r − 0,30) / 0,70` | linear sobre `r` |
| Rótulos `--r3` | `(r − 0,55) / 0,45` | linear sobre `r` |
| Saída do texto `--o` | 0,64 → 0,80 | `seg` |
| Chicote (pote sai) | 0,80 → 1,00 | `seg()²` |
| Troca de cor do fundo | 0,90 → 1,00 | `seg` |
| Desfoque de entrada (pós-corte) | `(1 − seg(lt, 0, 0,16))²` | quadrática |
| Desfoque / flash no corte | `whip × 18 px` / `whip × 0,95` | `whip` = máx(saída², entrada²) |
| Ingredientes visíveis | `seg(lt, −0,06, 0,22) × (1 − seg(lt, 0,80, 1,02))` | — |
| Fita de caramelo cresce | `seg(lt, 0, 0,42) × (1 − seg(lt, 0,80, 1))` | `setDrawRange` |
| Abertura: texto sai | `p` 0,30 → 0,55 | `seg` |
| Abertura: mergulho (`dive`) | `p` 0,55 → 1,00 | `seg()²` |
| Abertura: desfoque/flash | `p` 0,60 → 1,00 | `seg()²` |
| Encerramento: fila volta (`fin`) | `p` 6,80 → 7,00 | `seg` |
| Encerramento: texto entra | `p` 6,78 → 7,00 | `seg` |
| Suavização do scroll | `shown += (alvo − shown)(1 − e^(−6·dt))`, `dt ≤ 0,05` | exponencial |
| Salto longo | `|alvo − shown| > 1,4` → `shown = alvo ∓ 0,3` | corte |

### 2.2 Espaço (metros; o pote mede ~0,10 m)

| O quê | Valor |
|---|---|
| Câmera | `PerspectiveCamera(26°, near 0,005, far 10)` |
| Distância macro → herói | 0,17 → 0,60 |
| Direção macro (antes de normalizar) | `(lado·0,55, 0,62, 1)` — de cima e do lado do pote |
| Direção herói | `(−lado·0,10, 0,15, 1)` |
| Alvo da câmera | `y = 0,004 + 0,02·(1 − settle)` |
| Rotação do pote | x `0,14 − 0,06·settle`; y `−lado·0,4 + (lt − 0,45)·0,8 − lado·2,2·chicote`; z `lado·(0,24·(1−settle) − 0,10·settle)` |
| Chicote: deslocamento | x `−lado·0,34·chicote` |
| Flutuação | `sin(t·0,9 + k)·0,006` (herói), `sin(t·1,1 + n·0,9)·0,004` (fila) |
| Deslocamento do quadro (`setViewOffset`) | desktop: `−lado·settle·0,20·largura` em x; < 760 px: `|lado·settle|·0,17·altura` em y |
| Câmera da fila (abertura/encerramento) | posição `(0, 0,07, 1,30)`, alvo `(0, 0,125, 0)` |
| Fila | posições x do próprio GLB (±0,0575, ±0,1725, ±0,2875), y 0, rotação y `x·−0,5` (leque leve), x 0,05 |
| Potes saindo pela lente | `(sinal(x)·(0,45 + 0,08n), 0,12 − 0,04n, 0,55)` × `dive`, escala `1 − dive`, giro +1,5 rad |
| Retrato (aspecto < 1) | distância × `1 + k·(1 − aspecto)`, `k` = 1,2 no herói e 2,6 na fila |
| Mouse | `drift` suavizado (`1 − e^(−2,5·dt)`); câmera x `+drift.x·0,06·d`, y `−drift.y·0,04·d` |
| Sombra de contato | plano 0,17 × 0,17 em y −0,098, gradiente radial preto 0,55 → 0, opacidade `0,9 − bob·40` |

### 2.3 Ingredientes (por sabor: 20 sprites, `camada = n % 3`)

| Camada | Tamanho (m) | Raio (m) | z (m) | Paralaxe no scroll (× `lt−0,45`) | x acompanha o pote | Textura |
|---|---|---|---|---|---|---|
| 0 fundo | 0,022 × (0,75–1,35) | 0,20 + 0–0,09 | −0,24 ± 0,04 | +0,06 | × 0,6 | nítida |
| 1 entorno | 0,030 × (0,75–1,35) | 0,11 + 0–0,05 | 0,00 ± 0,04 | −0,14 | × 1,0 | nítida |
| 2 frente | 0,060 × (0,75–1,35) | 0,17 + 0–0,07 | +0,22 ± 0,04 | −0,42 | × 1,6 | **desfocada 7 px** |

- Posição base: ângulo aleatório, `(cos·r, sin·r·0,75, z)` — elipse achatada.
- Lado do texto: `if (x·lado < 0) x *= 0,45`.
- Deriva: y `+ sin(t·0,6 + fase)·0,008`; rotação do sprite `+ spin·dt`, spin ∈ ±0,3 rad/s.
- Aleatório **determinístico**: `rnd(n, s) = frac(sin(n·12,9898 + s·78,233)·43758,5453)`.
  O layout é igual a cada visita (e nas fotos de teste).
- Textura: imagem do catálogo desenhada num canvas com margem `3×blur` e `ctx.filter = blur(7px)`
  para a camada da frente. (Safari ignora `ctx.filter`: lá a frente fica nítida, aceitável.)

### 2.4 Luz e material

| Item | Valor |
|---|---|
| Renderer | `antialias`, `alpha`, `setClearColor(0, 0)`, pixel ratio ≤ 2, sRGB, ACES, exposição 1,05 |
| Ambiente | `PMREMGenerator.fromScene(new RoomEnvironment(), 0,035)` |
| Hemisférica | céu `#fff2e6`, chão `#2a0a0a`, 0,55 |
| Key | `#fff0dc` 2,6 em (−0,7, 0,9, 1,1) |
| Rim 1 | `#ffffff` 3,4 em (0,9, 0,6, −1,2) |
| Rim 2 | `#ffe2c4` 1,8 em (−1,0, 0,2, −0,9) |
| Dourado (`/dourado/i`) | cor `#d38c55`, metalness 1, roughness 0,24, env 1,8 |
| Demais | roughness = máx(original, 0,4), env 0,8 |
| Fita de caramelo | `MeshPhysicalMaterial` `#9a4c14`, roughness 0,3, clearcoat 1 (rugosidade 0,1), dupla face, env 0,9 |

### 2.5 Cores por sabor (`data-sweep` = luz, médio, sombra; `data-ink`)

| Sabor | Sweep | Texto | Lado do texto |
|---|---|---|---|
| Abertura / encerramento | `#f0383a, #c8141c, #5e060b` | `#fff5e9` | centro (0) |
| Pistache | `#bcd685, #6f8f3a, #26380f` | `#fff9ea` | esquerda (1) |
| Chocolate belga | `#8c4a38, #4b1e16, #1d0806` | `#fff1e4` | direita (−1) |
| Avelã com chocolate | `#c98a55, #7f4524, #2f1307` | `#fff4e6` | esquerda |
| Iogurte com frutas silvestres | `#d9497a, #a51f4a, #4a0619` | `#fff2f4` | direita |
| Mousse de maracujá | `#f6c766, #e08c2c, #8a3b0b` | `#4a2205` | esquerda |
| Doce de leite | `#e7aa62, #b0632a, #4c210a` | `#fff6ea` | direita |

`data-side="1"` = texto à esquerda, produto à direita. Ordem dos sabores = ordem do vídeo.

### 2.6 CSS do palco

```css
.sweep  radial-gradient(ellipse 55% 60% at var(--sx) 46%, var(--c1) 0%, transparent 70%),
        radial-gradient(ellipse 120% 95% at var(--sx) 40%, var(--c2) 0%, var(--c3) 100%)
canvas  filter: blur(var(--blur))                      /* o "motion blur" do chicote */
.leak   opacity var(--leak); mix-blend-mode: screen;
        radial-gradient(ellipse 45% 70% at var(--lx) 45%, #fffaf0, #ffe2b0 28%, transparent 62%)
        + linear-gradient(105deg, transparent 30%, #fff4dc90 48%, transparent 62%)   /* raio diagonal */
.grain  SVG feTurbulence (baseFrequency .85, 2 oitavas), opacity .07, overlay, 6 passos em .9s
```

`--sx` = `50% + 17%·lado` (o pool de luz acompanha o produto); `--lx` varre de 20% a 80%
com o tempo local (o flash atravessa a tela).

Revelação do texto:

```css
.copies .copy        opacity: r·(1−o); translate(o·dir·60px, −50%); filter: blur(o·10px)
.copies h1/h2        clip-path: inset(−10% 0 (1−r)·110% 0); translateY((1−r)·40px)
.copies h2 em        translateY((1−r2)·50px); opacity r2
small/.ml/.more      opacity r3; translateY((1−r3)·14px)
```

Tipografia: título `Playfair 400, clamp(54px, 6.4vw, 112px)/.98, letter-spacing −.02em`;
`em` itálico `1.12em` em bloco; rótulo Fredoka 600 11 px `.34em`; medida Fredoka 500 12 px `.22em`;
abertura `clamp(44px, 5vw, 86px)` com `em` em linha; celular `clamp(42px, 12vw, 64px)`.

---

## 3. Anatomia de `gelatos.js`

1. **Topo (sem WebGL):** lê seções, chaves, lados, cores (`THREE.Color`), `reduce`, catálogo
   (`window.DIELO`). Cada `.copy` recebe `color = data-ink` e `data-side`.
2. **`progress()`:** índice contínuo do scroll (seção 3 do SKILL.md).
3. **`ui(p)`:** cores do sweep, `--sx`, variáveis de cada texto, `visibility`/`inert`,
   `aria-current` da barra, `--blur`/`--leak`/`--lx`. Chamada a cada quadro com o 3D ligado
   e a cada scroll sem ele.
4. **Fichas:** botão `.more` abre `<dialog>` com as 3 imagens de `fichas` + link da arte em alta.
   O nome vem do `h2` da própria cópia (a cópia pode ter sido movida para `.copies`).
5. **`start()` (async):** recusa sem WebGL 2; renderer; ambiente e luzes; câmera; GLB;
   ajuste de materiais; mapeia `pots[k] = { root, row }` por nome; sombras de contato;
   texturas nítidas/desfocadas e sprites; fita; rig de câmera; `shot()`; `outward`; `frame()`.
   Ao fim: move as cópias para `.copies`, `resize()`, classe `wait → live`.
6. **`shot(k, lt, t)`:** escreve `pose.pos`, `pose.rot`, `eye`, `at`; devolve `lado·settle`
   (o deslocamento do quadro). É a função que define o plano — mexa aqui para mudar o estilo.
7. **`frame()`:** suaviza `shown`, chama `ui`, decide o estado (abertura / produto / fechamento),
   posiciona cada pote e sua sombra, câmera (com retrato e mouse), `setViewOffset`,
   ingredientes, fita, render. Pede o próximo quadro enquanto houver movimento.
8. **Ciclo:** `IntersectionObserver` e `visibilitychange` param o render fora de vista;
   `webglcontextlost` cai para `still-mode`.

### A fita (geometria do momento assinatura)

Faixa de 240 pontos numa hélice: ângulo `s·2π·1,4 + 0,5`, raio `0,079 + 0,012·sin(9s)`,
altura `−0,11 + 0,25s`. Em cada ponto: tangente por diferença finita; vetor de largura =
`(0,1,0)` sem a componente da tangente, girado em torno da tangente por `0,9·sin(7s)`
(a torção de seda); meia-largura `0,016·(0,35 + 0,65·sin(π·min(1, 1,15s)))` (afina nas
pontas). Dois vértices por ponto, dois triângulos por segmento, `computeVertexNormals`.
Cresce com `geometry.setDrawRange(0, segmentos·6·grow)`; gira `t·0,25 + lt·1,2` e segue
a posição do pote. Para outros produtos: troque a curva (calda escorrendo, fio de chocolate,
fita da marca) mantendo a mesma construção.

---

## 4. Erros desta jornada e a correção (não repita)

| Sintoma | Causa | Correção |
|---|---|---|
| "Que lixo… cadê a interação 3D, o destaque no produto" | Carrossel com 6 potes visíveis, tampa voando, fundo chapado, texto genérico, sem cortes | A gramática da seção 4 do SKILL.md: um produto, macro → herói → chicote |
| Tampa mostrando o oco/aro por baixo | Tampa girada para trás; o modelo não tem miolo | Não abrir a tampa. Se precisar, incline para a câmera e coloque disco de "recheio" |
| Pote aberto transparente, via-se o pote de trás | Paredes de face única (`FrontSide`) | `side = DoubleSide` nas malhas do corpo |
| Fundo marrom-lamacento no mergulho | Interpolação vermelho → verde ao longo do plano | Trocar a cor só em 0,90–1,00, sob o flash |
| Potes e ingredientes por cima do texto | Roleta circular; partículas simétricas | Um produto por vez; `setViewOffset` para o lado livre; comprimir x do lado do texto |
| Título da abertura sobre os potes | `.copy {max-width: 34rem}` forçava 3 linhas | `max-width: none` no `data-side="0"`; alvo da câmera mais alto (0,125) empurra a fila para baixo |
| Fila cortada no celular | Recuo de retrato pensado para um pote | Fator 2,6 para a fila, 1,2 para o herói |
| `Missing 01 Caixa kraft` / nó não encontrado | GLTFLoader troca espaço por `_` (`PropertyBinding.sanitizeNodeName`) | Buscar por nome normalizado (`norm(o.name).includes(chave)`) ou sanitizar antes |
| Caixa do GLB com ±3·10⁷ | Posições quantizadas (accessors `normalized`) | Dividir por 32767/65535/127/255 (o `inspecionar_glb.py` já faz) |
| `Failed to resolve module specifier "three"` | CSP bloqueou o importmap inline | Hash do importmap em `script-src` (§7) |
| Nada carrega ao abrir pelo explorador | `file://` não permite módulos nem `fetch` do GLB | `servir.cmd` (HTTP); a página degrada para fotos |
| `Target crashed` ao extrair quadros | Chromium do Playwright sem H.264 | OpenCV (`folha_de_contato.py`) |
| Fotos do final borradas | Suavização no SwiftShader converge devagar | Espera de 5000–7000 ms, ou modo `reduce` para enquadramento |
| Sprites com tamanho errado | Textura ainda não carregada ao criar | Carregar a imagem antes (Promise) e usar o aspecto do canvas |
| Botões vermelhos com halo vermelho | Sombra colorida (o verificador de design marca) | Sombra neutra `0 8px 22px #00000033` |
| Primeira versão Torfresma descartada | Assumi "sabores" = tipos de máquina sem perguntar | Na dúvida sobre o assunto (marca, produto), perguntar uma vez antes de construir |

Do ambiente (Windows + OneDrive):

- `git pull` com vídeos grandes é lento dentro do OneDrive (descompacta objeto a objeto).
  Veja se já existe um pull rodando (`Get-CimInstance Win32_Process | ? Name -match git`) antes de
  abrir outro; dois fetch simultâneos disputam o mesmo repositório.
- `git fetch` pode travar esperando credencial: use `GIT_TERMINAL_PROMPT=0`.
- `rm -f $VAR/*` é bloqueado pela checagem de segurança: use caminho literal ou `"${VAR:?}"/*`.
- O console do Windows quebra acentos no Python: `sys.stdout.reconfigure(encoding="utf-8")`.
- O Anderson usa cmd.exe: comandos para ele em cmd ou PowerShell, nunca grep/awk.

---

## 5. Como testar (comandos prontos)

```bash
# servir (em segundo plano) a partir da pasta da página
cd dielo && python -m http.server 8090

# fotos no desktop: abertura, mergulho, macro, herói, chicote, próximo herói
node .claude/skills/filme-3d-scroll/scripts/fotografar.mjs http://localhost:8090/gelatos.html 1440 900 0,0.85,1.05,1.45,1.9,2.45 <pasta>
# momento assinatura e encerramento, com espera longa
node .claude/skills/filme-3d-scroll/scripts/fotografar.mjs http://localhost:8090/gelatos.html 1440 900 6.45,7 <pasta> 7000
# celular
node .claude/skills/filme-3d-scroll/scripts/fotografar.mjs http://localhost:8090/gelatos.html 390 844 0,1.45,6.45 <pasta> 5000
# enquadramento sem suavização (câmera crava no plano)
node .claude/skills/filme-3d-scroll/scripts/fotografar.mjs http://localhost:8090/gelatos.html 1440 900 1,2,3 <pasta> 1500 reduce
```

Grade de comparação com OpenCV (uma linha):

```bash
python -I -c "import cv2,numpy as np,sys; ims=[cv2.resize(cv2.imread(f),(720,450)) for f in sys.argv[2:]]; cv2.imwrite(sys.argv[1], np.vstack([np.hstack(ims[i:i+2]) for i in range(0,len(ims),2)]))" grade.png a.png b.png c.png d.png
```

Parar o servidor que você abriu (PowerShell):
`Stop-Process -Id (Get-NetTCPConnection -LocalPort 8090 -State Listen).OwningProcess -Force`

---

## 6. Peças reaproveitáveis sem mudança

- `progress()`, `seg`, `easeOut`, `rnd`, a suavização com corte em salto longo.
- `ui()` inteira (só depende de `data-side`, `data-sweep`, `data-ink` nas seções).
- O CSS do palco, da revelação do texto, da barra e do diálogo.
- A textura desfocada para foco raso, a sombra de contato, o ciclo de render com observadores.

O que é específico de cada produto: `shot()` (estilo de câmera), a escala dos números
(o pote tem 0,1 m; uma máquina tem 2 m — multiplique distâncias e amplitudes pela escala),
o momento assinatura e o ajuste de materiais por nome.

---

## 7. CSP e importmap

O importmap é um script inline; o CSP só o aceita pelo hash. Depois de qualquer mudança no
bloco (inclusive espaço), recalcule e troque o `sha256-…` em `script-src`:

```bash
python -I -c "import re,hashlib,base64;s=open('dielo/gelatos.html',encoding='utf-8').read();m=re.search(r'<script type=\"importmap\">(.*?)</script>',s,re.S).group(1);print(base64.b64encode(hashlib.sha256(m.encode()).digest()).decode())"
```

Hash atual (importmap `{"imports":{"three":"./vendor/three/three.module.min.js"}}`):
`uLhD/r2Bu+yRMzVNGyOPQhGusfjjpgJEKiXwWQIiBOQ=`.

---

## 8. Dentro do `trf-site` (Vite + React + SSG)

Lá o three.js vem do npm (`three@0.160`) e entra por `import()` dinâmico só no cliente,
para não rodar no build do `vite-react-ssg` (veja `trf-site/src/lib/machineTour.ts` e
`heroRobot.ts`). Para portar o filme para lá:

- o texto de cada plano fica no JSX (sai no HTML do SSG); o motor 3D é um módulo em
  `src/lib/` com a mesma API do `cinema.ts`/`machineTour.ts`: `setProgress(p)`, `setActive(b)`,
  `setPointer(x,y)`, `dispose()`;
- `matchMedia`, `window`, `IntersectionObserver` só dentro de `useEffect`;
- modelos em `public/assets/media/`; o STEP vira GLB com `trf-site/scripts/step2glb.py`
  (unidades em mm: escale por 0,001 ou multiplique as distâncias da tabela por 1000);
- há um rascunho anterior (home da Torfresma em filme 3D) guardado no stash
  `torfresma: home em filme 3D (cinema.ts/Film.tsx)`, com IK analítica do IRB 4600 e
  integração SSG prontas — útil como ponto de partida, mas com a gramática antiga
  (sem macro/chicote); aplique a deste documento.

---

## 9. Roteiro para portar a outro produto

1. Pegue a referência visual do cliente (vídeo, render, campanha). Gere folhas de contato.
2. Rode `inspecionar_glb.py`: nós por produto, peças animáveis, materiais, unidade, caixas.
3. Escreva o roteiro: ordem dos produtos, lado do texto alternando, três cores de fundo
   e cor do texto por produto, um momento assinatura (e só um ou dois).
4. Copie `gelatos.html/.css/.js` para o novo arquivo; troque seções, chaves, catálogo e GLB.
5. Ajuste `shot()` à escala e ao formato do produto (objetos altos pedem câmera mais
   frontal e distância maior; objetos largos, deslocamento de quadro menor).
6. Ajuste os materiais por nome (metais, vidro, rótulo).
7. Construa o momento assinatura como geometria procedural que cresce com `lt`.
8. Fotografe todos os pontos da seção 5; compare com a folha de contato; corrija.
9. Verifique movimento reduzido, sem WebGL, `file://`, celular; pare o servidor.
