---
name: filme-3d-scroll
description: Método aprovado pelo Anderson para páginas de produto em three.js que funcionam como um filme cinematográfico conduzido pelo scroll — macro que recua, herói flutuando, chicote com desfoque e flash de luz, paralaxe de ingredientes em três profundidades, tipografia serifada revelada pelo scroll. Use SEMPRE que o pedido envolver three.js, 3D, GLB/STEP/Blender, "cinematográfico", "design motion", "paralaxe", "filme", "vitrine 3D", lançamento de produto, ou navegar por sabores/modelos/linhas/máquinas com scroll — em dielo/, trf-site/ ou qualquer parte deste repositório. A implementação de referência é dielo/gelatos.html + gelatos.js + gelatos.css.
---

# Filme 3D conduzido pelo scroll

Esta skill registra tudo o que levou ao lançamento **"Seis sabores de Gelato"** da Diêlo
(`dielo/gelatos.html`), aprovado pelo Anderson com "agora isso ficou pika". Ela existe
porque a primeira tentativa foi rejeitada como "lixo… sem habilidade nenhuma em design
motion". Leia as duas partes: o que funcionou e, em `REFERENCIA.md`, o que deu errado.

- **Implementação de referência:** `dielo/gelatos.html`, `dielo/gelatos.js`, `dielo/gelatos.css` (produto com modelo 3D).
- **Variante institucional:** `dielo/sobre.html`, `dielo/sobre.js`, `dielo/sobre.css` (fotografias + mapa 3D de dados). Ver seção 8.
- **Variante interativa (home):** `dielo/home.html`, `dielo/home.js`, `dielo/home.css` (vitrine 3D manipulada pela mão, não pelo scroll). Ver seção 9.
- **Referência visual do cliente:** `dielo/videos/Dielo-Gelatos-Web.mp4` (18 s, 1600×900, 24 fps).
- **Todos os números, a anatomia do código e os erros cometidos:** [REFERENCIA.md](REFERENCIA.md).
- **Ferramentas testadas:** [scripts/](scripts/) (folha de contato de vídeo, raio-x de GLB, fotos em pontos do scroll).

---

## 1. A regra que decide tudo

**O padrão de qualidade é o vídeo de referência, não uma página web.** Quando existir um
filme, render ou animação do cliente, a página reproduz a linguagem dele em tempo real.
Quando não existir, use a gramática da seção 4 deste arquivo, que é a linguagem do vídeo
da Diêlo traduzida para o scroll.

O que o Anderson reprovou na primeira versão, e que não deve voltar:

- carrossel/roleta com vários produtos visíveis ao mesmo tempo disputando atenção;
- tampa abrindo e mostrando o oco do modelo, ou pote vazio (o modelo não tem recheio);
- fundo chapado de uma cor só, sem luz;
- tipografia sem serifa genérica, tudo com o mesmo peso;
- ingredientes espalhados por cima do texto;
- "interface de site" (cards, pílulas, botões grandes) competindo com o produto.

O que ele aprovou: **um produto por vez, grande, flutuando, com luz de estúdio, câmera que
se move como câmera de cinema, cortes com desfoque e flash, e tipografia elegante revelada
em sincronia com a câmera.**

---

## 2. Processo, na ordem (não pule etapas)

### 2.1 Estudar a referência antes de escrever código

1. Gere folhas de contato do vídeo do cliente, um quadro a cada 0,5 s e outro a cada 1 s:
   ```bash
   python -I .claude/skills/filme-3d-scroll/scripts/folha_de_contato.py dielo/videos/Dielo-Gelatos-Web.mp4 <scratchpad> 0.5
   ```
   Use OpenCV (`cv2` já está instalado). **Não** tente extrair quadros com o Playwright:
   o Chromium dele não decodifica H.264 e a aba cai (`Target crashed`). Não há ffmpeg na máquina.
2. Abra cada folha com a ferramenta de leitura de imagem e escreva, para cada trecho:
   enquadramento, lado do produto, lado do texto, cor do fundo, de onde vem a luz,
   como é o corte para o próximo, que elementos flutuam e em que profundidade.
3. Só então escreva o roteiro de planos (seção 4). Se o resultado não lembrar a folha de
   contato lado a lado, não está pronto.

O que o vídeo da Diêlo ensinou (a "decupagem" que virou o código):

| Tempo | O que acontece | Virou no código |
|---|---|---|
| 0,0–1,0 s | Macro inclinado na tampa e no rótulo, câmera recuando | `shot()`: distância 0,17 → 0,60 m, direção de cima/lado para frontal, `settle` com easeOut |
| 1,0–2,0 s | Pote flutuando à direita, texto à esquerda, pistaches orbitando | `setViewOffset` desloca o produto 20% da largura; ingredientes em 3 planos |
| 2,5 s | Flash de luz quente diagonal + desfoque: corte | `.leak` (blend screen) + `filter: blur()` no canvas, pico no corte |
| 3,0–5,0 s | Próximo sabor, **lado invertido** (pote à esquerda, texto à direita) | `data-side` alterna 1 / -1 |
| 10,0 s | Chicote horizontal com borrão | pote sai para o lado com giro em Y de 2,2 rad + blur |
| 13,0–14,5 s | Fita de caramelo envolvendo o pote (doce de leite) | `ribbon`: faixa torcida em hélice que cresce com o scroll |
| 15,5–17,5 s | Fundo vermelho da marca, logo, "Seis sabores de *Gelato.*", fila com os seis | abertura e encerramento usam a mesma composição |
| sempre | Fundo de estúdio: luz no centro atrás do produto, bordas escuras | `.sweep` com dois `radial-gradient` em variáveis CSS |
| sempre | Ingredientes grandes e desfocados na frente da lente | camada 2 de partículas com textura pré-desfocada |
| sempre | Tampa de alumínio dourado/rosé com brilho forte | material `/dourado/i`: `#d38c55`, metalness 1, roughness 0,24 |

### 2.2 Inventariar o material 3D e os dados

```bash
python -I .claude/skills/filme-3d-scroll/scripts/inspecionar_glb.py dielo/modelos/Dielo-Gelatos-3D.glb 3
```

Anote: nomes dos nós raiz (um por produto?), subpeças animáveis (tampa, cabeçote, eixos),
materiais por nome (para ajustar dourado, metal, rótulo), unidade (metros? milímetros?),
caixa de cada peça (para saber o centro e a base) e se há animação embutida (o GLB dos
gelatos não tem: "sem sequência", então toda animação é procedural).

No GLB dos gelatos: 6 nós raiz `Diêlo • <Sabor>` (o separador é `•`, U+2022), cada um com
`Rótulo`, `Verso liso`, `Base` e o grupo `Tampa • <Sabor>` (`Aro` + `Arte`). Pote com
~0,10 m de largura e altura, origem no meio da altura (base em y −0,053). Os nós vêm em
fila em x = ±0,0575, ±0,1725, ±0,2875.

Dados do produto: o catálogo do acervo está em `dielo/dados/site.js` (`window.DIELO.linhas`,
linha `potes-gelatos`). Cada item tem `foto` (PNG recortado do pote), `particulas` (2–3
recortes de ingredientes — são eles que flutuam na cena), `fichas` (3 imagens de
informação da embalagem) e `alta` (link da arte em alta). Case produto ↔ nó do GLB por
nome normalizado (`norm()` sem acentos, `includes(chave)`), nunca pela ordem.

### 2.3 Montar o roteiro de planos

Defina a lista de "shots" (seções). Um índice contínuo `p` atravessa todos:
`0` abertura, `1..N` um produto cada, `N+1` encerramento. Para cada produto decida:
lado do produto (`data-side`), as três cores do fundo (`data-sweep="clara,média,escura"`),
a cor do texto (`data-ink`, escura quando o fundo é claro, como o maracujá) e se ele tem
um **momento assinatura** (no doce de leite, a fita de caramelo). Um momento assinatura
por página, no máximo dois: é o que fica na memória.

### 2.4 Construir a partir do esqueleto de referência

Copie a estrutura de `dielo/gelatos.html` (palco fixo + seções-trilho + camada de textos)
e adapte. A seção 3 explica cada peça. Não reinvente a mecânica de scroll: ela já trata
salto pela barra, movimento reduzido, fallback sem WebGL e celular.

### 2.5 Verificar com fotos em pontos exatos do scroll

Sirva a pasta e fotografe pontos de `p` que cobrem cada fase, inclusive o meio dos cortes:

```bash
cd dielo && python -m http.server 8090        # em outro terminal / em segundo plano
node .claude/skills/filme-3d-scroll/scripts/fotografar.mjs http://localhost:8090/gelatos.html 1440 900 0,0.85,1.05,1.45,1.9,2.45 <scratchpad>
node .claude/skills/filme-3d-scroll/scripts/fotografar.mjs http://localhost:8090/gelatos.html 390 844 0,1.45,6.45 <scratchpad> 5000
```

Pontos que sempre valem foto: `0` (abertura), `0.85` (mergulho), `k+0.05` (macro com
desfoque), `k+0.45` (plano herói, texto legível), `k+0.9` (chicote), o produto com momento
assinatura, `último−0.1` e `último` (encerramento, com espera de 7000 ms). Monte as fotos
numa grade com OpenCV para comparar com a folha de contato do vídeo. Repita até não
haver: texto sobre produto, cor "lamacenta" no meio de uma troca, produto cortado no
celular, macro sem desfoque, ingrediente em cima do texto.

Ao terminar: pare o servidor que você abriu (pelo PID/porta) e apague scripts temporários.

---

## 3. Arquitetura (o que cada peça faz)

```
<main class="film">
  <div class="stage">            sticky, 100svh — tudo que se vê
    <div class="sweep">          fundo de estúdio (CSS, cores por variável)
    <canvas>                     three.js com alpha: o sweep aparece por trás
    <div class="leak">           flash de luz do corte (blend screen)
    <div class="grain">          granulação de filme (SVG feTurbulence animado)
  <div class="copies">           fixo; os textos das seções são movidos para cá quando o 3D liga
  <nav class="flavors">          barra de navegação por produto (âncoras)
  <section data-shot …> × N      trilho de scroll: altura = tempo de tela de cada plano
```

- **Página autônoma, sem build.** `dielo/` abre sem npm. O three.js r160 está copiado em
  `dielo/vendor/three/` (módulo + GLTFLoader + BufferGeometryUtils + RoomEnvironment + LICENSE)
  e é resolvido por `<script type="importmap">`. O CSP da página libera esse bloco inline
  **por hash** (`script-src 'self' 'sha256-…'`): se mudar uma vírgula do importmap,
  recalcule o hash (comando em REFERENCIA.md §7), senão `Failed to resolve module specifier "three"`.
- **Precisa de HTTP.** Módulos ES e o `fetch` do GLB não funcionam em `file://`.
  `dielo/servir.cmd` sobe `python -m http.server 8090`. Aberta direto do disco, a página
  degrada para as fotos (`.still`) com os textos nas seções — por isso o HTML traz texto e
  foto de cada produto, e o JS só acrescenta.
- **Dados vêm do acervo**: `dados/site.js` carregado como script clássico antes do módulo.
- **Um único contexto WebGL**, renderizado só quando o palco está visível e a aba ativa.

### O índice contínuo `p`

`progress()` percorre as seções: para a última cujo topo já passou do topo da janela,
`p = i + (-top / altura)`. As alturas definem o tempo de cada plano:
abertura `170vh`, produto `200vh`, encerramento `100vh` (o fim da página é `p = último`).
O quadro usa `shown`, uma versão suavizada de `p` (`1 − e^(−6·dt)`), e **tudo** — câmera,
poses, cores, textos, desfoque — é função pura de `shown`. Por isso voltar o scroll rebobina
o filme, e qualquer produto é alcançável direto pela barra.

Salto longo (barra de sabores): se `|alvo − shown| > 1,4`, `shown` pula para 0,3 antes do
alvo. Vira **um corte**, não uma montagem passando por todos os produtos.

### Os textos sincronizados com a câmera

Com o 3D ligado, cada `.copy` é movida para `.copies` (fixa, sobre o palco). Por quadro,
`ui(p)` escreve em cada uma: `--r` (entrada 0→1), `--r2` (segunda linha, atrasada),
`--r3` (rótulo, "490 ML" e link, por último), `--o` (saída 0→1) e `--dir` (lado da saída).
O CSS transforma isso em: `clip-path` que revela o título de baixo para cima, a linha
itálica subindo 50 px, saída com deslize de 60 px + `blur(10px)`. Textos fora de cena
recebem `visibility:hidden` e `inert` (leitor de tela e Tab não os alcançam).

---

## 4. A gramática dos planos (o "design motion")

Cada produto ocupa uma seção e passa por quatro tempos, medidos pelo tempo local `lt` (0→1):

| `lt` | Tempo | Câmera / produto | Tela |
|---|---|---|---|
| 0 → 0,42 | **Macro recuando** | distância 0,17 → 0,60 m; vem de cima e do lado do produto para quase frontal; inclinação holandesa 0,24 rad que endireita; quadro centralizado indo para o lado | desfoque do corte anterior se dissipando (0 → 0,16) |
| 0,12 → 0,34 | **Texto entra** | — | título revelado de baixo; linha itálica sobe; rótulos por último |
| 0,34 → 0,64 | **Herói** | produto flutuando (oscila 6 mm), gira devagar com o scroll (0,8 rad no trecho todo), lado oposto ao texto; ingredientes em paralaxe | texto parado e legível |
| 0,64 → 0,80 | **Texto sai** | — | desliza para fora + desfoca |
| 0,80 → 1,00 | **Chicote** | produto dispara para o lado (0,34 m) girando 2,2 rad em Y (curva quadrática) | desfoque até 18 px + flash de luz até 0,95; **a cor do fundo troca entre 0,90 e 1,00**, escondida pelo flash |

Abertura (`p` 0 → 1): fila com os seis produtos, título no alto. De 0,55 a 1,00 a câmera
**mergulha** no primeiro produto (vai da posição da fila até a posição de macro dele) e os
outros **passam voando pela lente** (para fora do quadro, na direção da câmera) enquanto
encolhem. Desfoque e flash crescem de 0,60 a 1,00.

Encerramento (`p` último−0,2 → último): os produtos voltam para a fila — o último a partir
de onde estava no chicote, os outros a partir de fora do quadro — e a câmera volta à
posição da abertura. Mesma composição da abertura, com a pergunta final e os dois botões.

Regras de movimento que tornam isso "cinema" e não "site":

1. **Um produto por vez.** Os outros têm escala 0 e `visible = false`.
2. **Toda troca acontece num corte.** Cor, lado e produto mudam sob desfoque + flash,
   nunca à vista. Interpolar a cor do fundo durante o plano dá tons lamacentos
   (vermelho → verde passa por marrom).
3. **Easing em tudo.** `smoothstep` (`seg`) nas janelas, `easeOut` cúbico no recuo do
   macro, curva quadrática no chicote (acelera ao sair).
4. **Profundidade.** Três planos de ingredientes andando em velocidades diferentes com o
   scroll (fundo +0,06, meio −0,14, frente −0,42 por unidade de `lt`) e com o mouse.
5. **Foco raso falso.** Os ingredientes do primeiro plano usam a mesma imagem
   pré-desfocada (canvas 2D com `filter: blur(7px)`), maiores e mais perto da lente.
6. **Lado livre para o texto.** `setViewOffset` empurra o produto 20% da largura para o lado
   oposto ao texto, proporcional ao `settle`; ingredientes do lado do texto ficam a 45% da
   distância. No celular, o deslocamento é vertical (produto em cima, texto embaixo).
7. **Respiração.** Oscilação lenta (flutuar 6 mm, partículas ±8 mm, giro de sprites),
   leve deriva da câmera pelo mouse (6% / 4% da distância). Sem tremedeira.

---

## 5. Visual (luz, material, cor, tipo)

- **Fundo de estúdio no CSS, não no 3D.** Canvas com `alpha:true` e `setClearColor(0,0)`;
  `.sweep` com um pool de luz (`radial-gradient` elíptico 55%×60% na cor clara) sobre um
  gradiente amplo da cor média para a escura. `--sx` move o pool para o lado do produto.
- **Luz três pontos + ambiente:** `RoomEnvironment` via PMREM (sigma 0,035) para reflexos;
  hemisférica creme/vinho 0,55; key quente de cima-esquerda-frente (2,6); rim branco
  de trás-direita (3,4); rim quente de trás-esquerda (1,8). ACES, exposição 1,05.
- **Material dourado:** detectar por nome (`/dourado/i`) e forçar `#d38c55`, metalness 1,
  roughness 0,24, envMapIntensity 1,8. Demais materiais: roughness ≥ 0,4, env 0,8.
- **Sombra de contato:** um plano com gradiente radial (canvas 128 px) sob cada produto,
  em y −0,098, sem shadow map (o produto flutua; sombra projetada real seria cara e errada).
- **Cores por produto** tiradas da embalagem/vídeo (três tons: luz, médio, sombra). Texto
  creme no escuro; texto marrom-escuro no fundo claro (maracujá `#4a2205`).
- **Tipografia:** serifa de exibição (Playfair Display, licença OFL em `dielo/OFL-Playfair.txt`)
  com a **segunda voz em itálico 12% maior** (`Chocolate *Belga*`, `Doce de *Leite*`); rótulo
  em caixa alta espaçada 0,34em, 11 px ("DIÊLO GELATO"); medida em caixa alta 0,22em
  ("490 ML"). A fonte da marca (Fredoka) fica para interface e botões.
- **Granulação** a 7% em `overlay`, animada em 6 passos (parada com movimento reduzido).

---

## 6. Acessibilidade e degradação (obrigatórios)

- `prefers-reduced-motion`: sem suavização (a câmera crava no plano), sem tempo (nada
  flutua nem gira), sem desfoque, sem flash, granulação parada. O conteúdo continua inteiro.
- Sem WebGL 2, erro de carga ou contexto perdido: classe `still-mode`, fotos `.still` e
  textos nas seções. Sem JS ou em `file://`: a mesma coisa (o HTML já é a versão estática).
- Link "pular para os sabores", foco visível, `aria-current` na barra, `inert` nos textos
  fora de cena, `alt` em todas as fotos, botões com nome, diálogo nativo `<dialog>` para as
  fichas (fecha por botão, Esc e clique fora).
- Alvos de toque ≥ 44 px. Barra de sabores rola na horizontal no celular.

---

## 7. Checklist antes de dizer "pronto"

- [ ] Folhas de contato da referência geradas e lidas; roteiro de planos escrito.
- [ ] Um produto por vez; nenhum aparece cortado, oco ou atravessando outro.
- [ ] Toda troca de cor/produto/lado acontece sob desfoque + flash.
- [ ] Macro com desfoque no começo de cada produto; recuo com easeOut.
- [ ] Texto nunca sobre o produto nem sob ingredientes, em 1440 e em 390.
- [ ] Momento assinatura presente e crescendo com o scroll.
- [ ] Abertura e encerramento com a mesma composição (fila), produtos inteiros no celular.
- [ ] Barra de navegação: salto longo vira um corte; `aria-current` certo.
- [ ] Movimento reduzido, sem WebGL e `file://` testados ou raciocinados.
- [ ] Console sem erros nas fotos (o script `fotografar.mjs` imprime os avisos).
- [ ] Servidor parado, temporários apagados, nada commitado sem pedido.

Para portar para outro produto (máquinas da Torfresma, outra linha da Diêlo), siga o
roteiro em REFERENCIA.md §9.

---

## 8. Variante institucional: quando não há modelo 3D (`dielo/sobre.html`)

Páginas como "Sobre", história, fábrica e logística raramente têm GLB. A mesma gramática
funciona com **placas fotográficas** e **um momento 3D feito de dados reais**:

- **Placa = câmera sobre a foto.** Cada seção tem uma `.plate` com
  `data-move="escala,x%,y%,giro|…|…"` (começo | plano | fim) e `data-focus` (origem do zoom,
  o assunto da foto). O começo é o "macro": escala 2,7–3,2 no detalhe (o símbolo formado pela
  equipe, a caixa-d'água com a marca) que recua com easeOut até ~1,1 e deriva até o fim.
  Chicote: a placa dispara 14% para o lado do texto e cresce 8%, sob o mesmo desfoque e flash.
- **Profundidade em foto:** filhos com `data-depth` (vh por unidade de `lt`) andam em
  velocidades diferentes — díptico de painéis (produção), recorte flutuando (logo, freezer)
  com `drop-shadow`.
- **Proteção do texto:** gradiente no lado do texto (`--scrim` por `data-side`) + vinheta;
  no celular, gradiente de baixo para cima.
- **Números que contam** enquanto o plano assenta (`.count[data-to]`, `Intl.NumberFormat('pt-BR')`,
  janela 0,2–0,48) e param quando a câmera para.
- **Momento assinatura com dados verdadeiros:** o mapa do Sul desenhado pelos 5.277 pontos
  de venda de `dados/lojas.js` (`THREE.Points` com shader: acendem em onda a partir da
  unidade mais próxima), colunas de luz por cidade (`InstancedMesh`, altura ∝ √pontos),
  feixes e anéis nas três unidades, arcos da matriz aos CDs, rótulos HTML presos à projeção.
  Câmera: de cima (y 13) para oblíqua (−1,6, 5,6, 10,6) com easeOut, depois órbita lenta.
- **Não invente processo industrial.** Texto só com o que a foto mostra ou o material afirma
  (LEVANTAMENTO.md). "Câmaras frias" foi cortado por isso.
- **Fotos repetidas matam o ritmo:** três aéreas parecidas viraram uma abertura (entardecer)
  e um macro na caixa-d'água que recua — mesma fábrica, plano diferente.


---

## 9. Variante interativa: a vitrine que se gira com a mão (`dielo/home.html`)

Pedido do Anderson para a home: "tente inovar, fazer algo diferente do que já temos". Os
dois filmes são assistidos pelo scroll; a home é **manipulada**. Use quando a página for
um ponto de partida (muitas opções, nenhuma história linear).

- **Escada 3D de recortes:** cada linha é um plano com o PNG recortado (`camadas[0]`,
  868×1200) em `MeshBasicMaterial` (as fotos já vêm iluminadas; `toneMapped:false`). A frente
  em 0; as próximas sobem para a direita e para o fundo (`x = 1,5d, y = 0,55d, z = −2,1|d|`,
  giro `−0,32d`); as já vistas descem para a esquerda e **somem antes de chegar ao texto**
  (`opacidade = 1 + 1,25d` para d < 0). Distância circular: a escada não tem fim.
  A primeira tentativa (espiral em círculo) amontoava vizinhos sobre a frente e o texto.
- **Mão:** arrastar com inércia (`vel × 0,18`, máx. 3 itens) e encaixe por mola
  (`1 − e^(−7·dt)`); roda horizontal; setas; teclado (← →); o índice de 21 miniaturas
  escolhe na vitrine (só "Ver a linha" navega). A roda vertical nunca é capturada.
- **Entrada temporizada:** a escada desce 7 itens em 1,8 s (por tempo, não por quadro —
  no SwiftShader a versão por mola levava 10 s).
- **Troca de cor como tinta:** cada troca cria uma camada com o gradiente da linha
  (luz/cor/sombra calculados da cor do catálogo) que abre com `clip-path: circle()` a partir
  do produto em 1,1 s. A tinta do texto vira escura quando a luminância passa de 0,55.
- **Nome letra a letra** (`span` por letra, atraso 28 ms) e ingredientes que orbitam a
  frente e **explodem para fora** quando ela sai (`raio × (1 + 1,6·(1−on))`), frente desfocada.
- **Inclinação para o cursor** só no produto da frente; flutuação de 4 cm.
- **Potes que olham para o cursor** (lançamento): raycast no GLB; o pote sob o cursor sobe
  3,5 cm, cresce 8% e dá uma volta completa; os outros giram na direção do cursor; clique
  leva ao sabor em `gelatos.html#…`.
- **Seções abaixo:** paralaxe da foto da história (`−70 px` por altura de tela), números que
  contam 1,6 s ao entrar em vista, recorte do PDV com paralaxe e leve giro, cards do blog
  com zoom de 4% na foto.
- **Armadilha:** `scrollIntoView` para centralizar a miniatura rola a página inteira
  (sequestra o scroll do visitante). Use `strip.scrollLeft = …`.
- Sem WebGL: o índice vira a grade do catálogo (21 cards com cor e recorte) e os potes
  viram a foto da campanha.
