import * as THREE from 'three';
import { GLTFLoader } from './vendor/three/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from './vendor/three/jsm/environments/RoomEnvironment.js';

/*
 * Home Diêlo. Ao contrário do lançamento e do Sobre (filmes assistidos pelo scroll), aqui
 * o visitante manipula: a vitrine é uma espiral 3D com as 21 linhas que se gira com a mão
 * (arrastar com inércia e encaixe, setas, teclado, índice). A cor da linha inunda a tela
 * a partir do produto, o nome entra letra a letra e os ingredientes explodem para fora a
 * cada troca. Abaixo, os seis potes reagem ao cursor, e a história e a revenda têm
 * paralaxe e números que contam.
 */

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const L = window.DIELO?.linhas ?? [];
const N = L.length;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const easeOut = (t) => 1 - (1 - t) ** 3;
const rnd = (n, s) => { const x = Math.sin(n * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x); };
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
const fmt = new Intl.NumberFormat('pt-BR');
const webgl = (c) => { try { return !!c.getContext('webgl2'); } catch { return false; } };

/* textura de um recorte, opcionalmente desfocada (foco raso dos ingredientes da frente) */
const cutout = (src, blur = 0) => new Promise((ok) => {
  const img = new Image();
  img.onload = () => {
    const pad = blur * 3, c = document.createElement('canvas');
    c.width = img.width + pad * 2;
    c.height = img.height + pad * 2;
    const x = c.getContext('2d');
    if (blur) x.filter = `blur(${blur}px)`;
    x.drawImage(img, pad, pad);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    ok({ t, aspect: c.width / c.height });
  };
  img.onerror = () => ok(null);
  img.src = src;
});

/* ======================= opções de junção (revisão) ======================= */
// shortcut: as três opções convivem só para o Anderson escolher; depois da escolha, apagar as outras e o seletor
const asked = new URLSearchParams(location.search).get('opcao');
const OPCAO = ['1', '2', '3'].includes(asked) ? asked : '1';
document.body.dataset.opcao = OPCAO;
(() => {
  const vit = document.querySelector('.vitrine');
  const season = document.querySelector('.season');
  const board = season.querySelector('.billboard');
  const copy = season.querySelector('.season-copy');
  const nav = document.createElement('nav');
  nav.className = 'opcoes';
  nav.setAttribute('aria-label', 'Opções de junção');
  nav.innerHTML = ['Campanha primeiro', 'Cartão ao lado', 'Verão de cenário']
    .map((t, i) => `<a href="?opcao=${i + 1}"${OPCAO === String(i + 1) ? ' aria-current="page"' : ''}><b>${i + 1}</b> ${t}</a>`).join('');
  document.body.append(nav);
  if (OPCAO === '1') {
    // a campanha é a primeira cena da vitrine; "Ver as 21 linhas" abre a espiral
    const camp = document.createElement('div');
    camp.className = 'camp';
    const go = Object.assign(document.createElement('button'), { type: 'button', className: 'btn see-lines', textContent: 'Ver as 21 linhas →' });
    copy.querySelector('.actions').prepend(go);
    camp.append(copy, board);
    vit.append(camp);
    const back = document.createElement('li');
    back.innerHTML = '<button type="button" class="to-camp" aria-label="Voltar para a temporada de verão">☀</button>';
    vit.querySelector('.lines').prepend(back);
  } else if (OPCAO === '2') {
    // o cartão pop-up entra na vitrine, no lugar do título
    const card = document.createElement('div');
    card.className = 'vit-card';
    const link = Object.assign(document.createElement('a'), { className: 'more', href: copy.querySelector('.btn').href, textContent: 'Temporada de verão: Dias perfeitos' });
    card.append(board, link);
    vit.append(card);
  } else {
    // o verão vira o cenário da vitrine: sol, ondas e selo atrás das embalagens
    vit.querySelector('.flood').insertAdjacentHTML('afterend', `
      <div class="scene3" aria-hidden="true">
        <div class="sc-sun"><i></i></div>
        <svg class="sc-wave back" viewBox="0 0 800 220" preserveAspectRatio="none"><path d="M0 70 C90 20 170 20 260 62 S430 108 520 64 S700 18 800 58 V220 H0Z"/></svg>
        <svg class="sc-wave front" viewBox="0 0 800 220" preserveAspectRatio="none"><path d="M0 96 C110 56 200 60 300 92 S480 132 580 92 S730 58 800 84 V220 H0Z"/></svg>
      </div>`);
    // o selo e a temporada acompanham o nome da linha, acima das embalagens
    vit.querySelector('.pick').insertAdjacentHTML('afterbegin',
      '<img class="pick-seal" src="midia/selo-40-anos.webp" alt="Diêlo 40 anos" width="402" height="303"><span class="pick-tag">Dias perfeitos de verão · 2026/27</span>');
  }
  season.hidden = true;
})();

/* ======================= 1. vitrine ======================= */
function vitrine() {
  const box = document.querySelector('.vitrine');
  const canvas = box.querySelector('canvas');
  if (!N || !webgl(canvas)) return;
  const flood = box.querySelector('.flood');
  const name = box.querySelector('.name');
  const idx = box.querySelector('.idx b');
  const meta = box.querySelector('.meta');
  const go = box.querySelector('.go');
  const links = [...box.querySelectorAll('.lines a')];

  // três tons por linha: luz, cor, sombra; e a tinta do texto pela luminância
  const tones = L.map((l) => {
    const c = new THREE.Color(l.cor);
    const lum = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
    const base = l.slug === 'potes-gelatos' ? new THREE.Color('#2a0c0e') : c;
    return {
      l: '#' + base.clone().lerp(new THREE.Color('#ffffff'), 0.32).getHexString(),
      c: '#' + base.getHexString(),
      d: '#' + base.clone().lerp(new THREE.Color('#000000'), 0.62).getHexString(),
      ink: lum > 0.55 ? '#2a0f14' : '#ffffff',
    };
  });

  let current = -1;
  function select(i) {
    if (i === current) return;
    current = i;
    const l = L[i], t = tones[i];
    const layer = document.createElement('i');
    layer.style.cssText = `--l:${t.l};--c:${t.c};--d:${t.d}`;
    flood.append(layer);
    if (reduce) layer.classList.add('on');
    else requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add('on')));
    while (flood.children.length > 3) flood.firstElementChild.remove();
    box.style.color = t.ink;
    idx.textContent = String(i + 1).padStart(2, '0');
    meta.textContent = l.itens.length + (l.itens.length === 1 ? ' produto' : ' produtos');
    go.href = links[i].getAttribute('href');
    go.setAttribute('aria-label', 'Ver a linha ' + l.nome);
    name.classList.remove('in');
    name.replaceChildren(...[...l.nome].map((ch, n) => {
      const s = document.createElement('span');
      s.textContent = ch;
      s.style.setProperty('--d', n);
      return s;
    }));
    name.setAttribute('aria-label', l.nome);
    if (reduce) name.classList.add('in');
    else requestAnimationFrame(() => requestAnimationFrame(() => name.classList.add('in')));
    links.forEach((a, k) => a.toggleAttribute('aria-current', k === i));
    // centraliza a miniatura no índice sem rolar a página
    const strip = links[i].closest('.lines');
    strip.scrollLeft = links[i].parentElement.offsetLeft - strip.clientWidth / 2 + links[i].offsetWidth / 2;
  }

  /* cena */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  camera.position.set(0, 0.15, 6.2);
  camera.lookAt(0, 0, 0);
  let w = 1, h = 1;
  const resize = () => {
    w = canvas.clientWidth; h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // retrato: recua para a embalagem caber acima do texto
    camera.position.z = camera.aspect < 1 ? 6.2 + 8.5 * (1 - camera.aspect) : 6.2;
    if (w >= 760) camera.setViewOffset(w, h, -w * 0.16, 0, w, h);
    else camera.setViewOffset(w, h, 0, h * 0.04, w, h);
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas);
  resize();

  // sombra de contato sob o produto da frente
  const blob = document.createElement('canvas');
  blob.width = blob.height = 128;
  const g = blob.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(0,0,0,.5)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(blob), transparent: true, depthWrite: false }));
  shadow.position.set(0, -1.42, 0.1);
  scene.add(shadow);

  const H = 1.95; // altura de cada embalagem na cena
  const loader = new THREE.TextureLoader();
  const items = L.map((l) => {
    const mat = new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, alphaTest: 0.02 });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    const it = { mesh, aspect: 0.72, crumbs: null, loading: false };
    mat.map = loader.load(l.camadas[0], (t) => { it.aspect = t.image.width / t.image.height; });
    mat.map.colorSpace = THREE.SRGBColorSpace;
    mat.map.anisotropy = 4;
    mesh.visible = false;
    scene.add(mesh);
    return it;
  });

  // ingredientes da linha: criados na primeira vez que ela vem para a frente
  async function crumbs(i) {
    const it = items[i];
    if (it.crumbs || it.loading) return;
    it.loading = true;
    const srcs = L[i].camadas.slice(1);
    const sharp = (await Promise.all(srcs.map((s) => cutout(s)))).filter(Boolean);
    const soft = (await Promise.all(srcs.map((s) => cutout(s, 5)))).filter(Boolean);
    it.crumbs = [];
    for (let n = 0; sharp.length && n < 16; n++) {
      const layer = n % 3;
      const tex = (layer === 2 ? soft : sharp)[n % sharp.length];
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.t, transparent: true, depthWrite: false, rotation: rnd(n, i) * 6.28 }));
      const size = [0.16, 0.24, 0.46][layer] * (0.7 + rnd(n, i + 3) * 0.6);
      s.scale.set(size * tex.aspect, size, 1);
      const a = rnd(n, i + 5) * Math.PI * 2;
      s.userData = { a, r: [1.55, 1.05, 1.35][layer] + rnd(n, i + 7) * 0.35, y: (rnd(n, i + 9) - 0.5) * 2.2, z: [-0.9, 0.15, 1.3][layer], spin: (rnd(n, i + 11) - 0.5) * 0.8, layer };
      s.visible = false;
      scene.add(s);
      it.crumbs.push(s);
    }
  }

  /* entrada: a espiral desce e assenta na primeira linha */
  let f = reduce ? 0 : -7, target = 0, vel = 0, intro = reduce ? 1 : 0;
  // opção 1: a vitrine abre na campanha; a espiral só entra quando o visitante pede
  let camp = OPCAO === '1';
  const rig = box.querySelector('.camp .rig');
  const showCamp = (on) => {
    camp = on;
    box.classList.toggle('camp-on', on);
    if (on) {
      current = -1;
      const layer = document.createElement('i');
      layer.style.cssText = '--l:#ff6a5c;--c:#e3121b;--d:#7e060c';
      flood.append(layer);
      requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add('on')));
      box.style.color = '#fff5e9';
      if (rig) { rig.dataset.t0 = performance.now(); dispatchEvent(new Event('scroll')); }
      links.forEach((a) => a.removeAttribute('aria-current'));
    } else {
      intro = reduce ? 1 : 0;
      f = reduce ? 0 : -7;
      target = 0;
    }
  };
  if (camp) {
    box.querySelector('.see-lines').onclick = () => showCamp(false);
    box.querySelector('.to-camp').onclick = () => showCamp(true);
    let sx = null;
    box.querySelector('.camp').addEventListener('pointerdown', (e) => { sx = e.clientX; });
    addEventListener('pointerup', (e) => { if (camp && sx !== null && Math.abs(e.clientX - sx) > 70) showCamp(false); sx = null; });
  }
  let drag = null;
  const pxPerItem = () => Math.min(w * 0.2, 300);
  canvas.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, f, last: e.clientX, t: performance.now() };
    vel = 0;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const now = performance.now();
    f = drag.f - (e.clientX - drag.x) / pxPerItem();
    vel = -(e.clientX - drag.last) / pxPerItem() / Math.max(1, now - drag.t) * 1000;
    drag.last = e.clientX;
    drag.t = now;
  });
  const release = () => {
    if (!drag) return;
    drag = null;
    target = Math.round(f + THREE.MathUtils.clamp(vel * 0.18, -3, 3));
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  let wheel = 0;
  canvas.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; // a roda vertical continua rolando a página
    e.preventDefault();
    wheel += e.deltaX;
    if (Math.abs(wheel) > 50) { target += Math.sign(wheel); wheel = 0; }
  }, { passive: false });
  const step = (d) => { if (camp) return showCamp(false); target = Math.round(target) + d; };
  box.querySelector('.prev').onclick = () => step(-1);
  box.querySelector('.next').onclick = () => step(1);
  box.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { step(-1); e.preventDefault(); }
    if (e.key === 'ArrowRight') { step(1); e.preventDefault(); }
  });
  // no índice, clicar escolhe a linha na vitrine; "Ver a linha" é que navega
  links.forEach((a, k) => a.addEventListener('click', (e) => {
    e.preventDefault();
    if (camp) showCamp(false);
    const now = ((Math.round(target) % N) + N) % N;
    let d = k - now;
    if (d > N / 2) d -= N;
    if (d < -N / 2) d += N;
    target = Math.round(target) + d;
  }));

  const pointer = new THREE.Vector2(), drift = new THREE.Vector2();
  box.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') pointer.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5);
  });

  const clock = new THREE.Clock();
  let raf = 0, visible = true;
  function frame() {
    raf = 0;
    const dt = Math.min(clock.getDelta(), 0.05);
    const time = reduce ? 0 : clock.elapsedTime;
    if (intro < 1 && !drag && target === 0) {
      intro = clamp01(intro + dt / 1.8);
      f = -7 * (1 - easeOut(intro));
    } else if (!drag) {
      intro = 1;
      f = reduce ? target : f + (target - f) * (1 - Math.exp(-dt * 7));
    }
    if (camp) { // só a campanha em cena: nada a desenhar na espiral
      if (visible) raf = requestAnimationFrame(frame);
      return;
    }
    const front = ((Math.round(f) % N) + N) % N;
    select(front);
    crumbs(front);
    drift.lerp(pointer, 1 - Math.exp(-dt * 3));

    items.forEach((it, i) => {
      let d = (((i - f) % N) + N) % N;
      if (d > N / 2) d -= N; // distância circular: a espiral não tem fim
      const m = it.mesh;
      // escada: as próximas sobem para a direita e para o fundo; as já vistas descem
      // para a esquerda e somem antes de chegar ao texto
      const fade = d < 0 ? clamp01(1 + d * 1.25) : clamp01(5.5 - d);
      m.visible = fade > 0.01 && Math.abs(d) < 6;
      const w1 = Math.max(0, 1 - Math.abs(d)); // 1 na frente
      if (m.visible) {
        const back = Math.abs(d);
        m.position.set(d * 1.5 - Math.sign(d) * Math.min(back, 1) * 0.15, d * 0.55 + (reduce ? 0 : Math.sin(time * 1.2) * 0.04 * w1), -back * 2.1);
        m.rotation.set(-drift.y * 0.2 * w1, -d * 0.32 + drift.x * 0.35 * w1, (reduce ? 0 : Math.sin(time * 0.7) * 0.025) * w1);
        m.material.opacity = fade;
        m.scale.set(H * it.aspect * (1 + 0.1 * w1), H * (1 + 0.1 * w1), 1);
        m.material.color.setScalar(1 - Math.min(back, 4) * 0.13);
        m.renderOrder = -Math.round(Math.abs(d) * 10);
      }
      // ingredientes: orbitam o produto da frente e explodem para fora quando ele sai
      if (it.crumbs) {
        const on = Math.max(0, 1 - Math.abs(d) * 1.4);
        for (const s of it.crumbs) {
          const u = s.userData;
          s.visible = on > 0.01;
          if (!s.visible) continue;
          const burst = 1 + (1 - on) * 1.6;
          const a = u.a + time * 0.15 * (u.layer === 2 ? 1.6 : 1);
          s.position.set(
            m.position.x + Math.cos(a) * u.r * burst + drift.x * (u.layer - 1) * 0.4,
            m.position.y + u.y * burst + Math.sin(time * 0.9 + u.a) * 0.05 - drift.y * (u.layer - 1) * 0.3,
            m.position.z + u.z,
          );
          s.material.opacity = on;
          s.material.rotation += reduce ? 0 : u.spin * dt;
        }
      }
    });
    shadow.material.opacity = 0.9 * Math.max(0, 1 - Math.abs(f - Math.round(f)) * 2);

    renderer.render(scene, camera);
    if (visible) raf = requestAnimationFrame(frame);
  }
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting && !document.hidden;
    if (visible && !raf) { clock.getDelta(); raf = requestAnimationFrame(frame); }
  }).observe(box);
  canvas.addEventListener('webglcontextlost', () => box.classList.remove('live'));
  box.classList.add('live');
  if (camp) showCamp(true);
  else select(0);
}

/* ======================= 2. potes num palco ======================= */
async function pots() {
  const sec = document.querySelector('.launch');
  const stageEl = sec.querySelector('.pots');
  const canvas = stageEl.querySelector('canvas');
  if (!webgl(canvas)) { sec.classList.add('no-gl'); return; }
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
  pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xfff2e6, 0x2a0a0a, 0.55));
  for (const [c, i, x, y, z] of [[0xfff0dc, 2.6, -0.7, 0.9, 1.1], [0xffffff, 3.4, 0.9, 0.6, -1.2], [0xffe2c4, 1.8, -1, 0.2, -0.9]]) {
    const l = new THREE.DirectionalLight(c, i);
    l.position.set(x, y, z);
    scene.add(l);
  }
  const camera = new THREE.PerspectiveCamera(22, 1, 0.01, 10);
  let w = 1, h = 1;
  const resize = () => {
    w = canvas.clientWidth; h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const z = camera.aspect < 1.6 ? 1.0 + 1.25 * (1.6 - camera.aspect) : 1.0;
    camera.position.set(0, 0.2, z);
    camera.lookAt(0, 0.0, -0.05);
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas);
  resize();

  let gltf;
  try {
    gltf = await new GLTFLoader().loadAsync('modelos/Dielo-Gelatos-3D.glb');
  } catch {
    sec.classList.add('no-gl');
    return;
  }
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    if (/dourado/i.test(m.name)) Object.assign(m, { metalness: 1, roughness: 0.24, envMapIntensity: 1.8 }).color.set('#d38c55');
    else Object.assign(m, { roughness: Math.max(m.roughness, 0.4), envMapIntensity: 0.8 });
  });
  // os nomes viram etiquetas presas sob cada pote (continuam sendo os links acessíveis)
  const chips = sec.querySelector('.pot-chips');
  stageEl.append(chips);
  const items = [...chips.querySelectorAll('a')].map((a) => {
    const root = gltf.scene.children.find((r) => norm(r.name).includes(a.dataset.key));
    // palco em arco: as pontas recuam e se voltam para o centro
    const x = root.position.x;
    root.userData = { base: new THREE.Vector3(x * 1.15, 0, -x * x * 2.2), face: -x * 1.6, lift: 0, size: 1 };
    return { a, li: a.parentElement, root };
  });
  scene.add(gltf.scene);
  // sombra de contato sob cada pote
  const blob = document.createElement('canvas');
  blob.width = blob.height = 128;
  const g = blob.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(20,0,0,.6)');
  grad.addColorStop(1, 'rgba(20,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const blobTex = new THREE.CanvasTexture(blob);
  items.forEach((it) => {
    it.shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.15), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
    it.shadow.rotation.x = -Math.PI / 2;
    scene.add(it.shadow);
  });

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(9, 9), v = new THREE.Vector3();
  let hover = null, chipHover = null, was = null;
  // destaque automático: um sabor por vez; o cursor ou o foco assumem e pausam o ciclo
  const spot = document.createElement('div');
  spot.className = 'spot';
  stageEl.prepend(spot);
  let turn = 0, clockTurn = 0;
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  });
  canvas.addEventListener('pointerleave', () => ndc.set(9, 9));
  canvas.addEventListener('click', () => { if (hover) location.href = hover.a.href; });
  items.forEach((it) => {
    it.a.addEventListener('pointerenter', () => { chipHover = it; });
    it.a.addEventListener('pointerleave', () => { chipHover = null; });
    it.a.addEventListener('focus', () => { chipHover = it; });
    it.a.addEventListener('blur', () => { chipHover = null; });
  });

  const clock = new THREE.Clock();
  let raf = 0, visible = false;
  function frame() {
    raf = 0;
    const dt = Math.min(clock.getDelta(), 0.05);
    const time = reduce ? 0 : clock.elapsedTime;
    ray.setFromCamera(ndc, camera);
    const hit = ndc.x < 2 ? ray.intersectObjects(items.map((i) => i.root), true)[0] : null;
    const onPot = hit ? items.find((i) => i.root === hit.object || i.root.getObjectById(hit.object.id)) : null;
    hover = onPot || chipHover;
    if (!hover && !reduce) {
      clockTurn += dt;
      if (clockTurn > 2.6) { clockTurn = 0; turn = (turn + 1) % items.length; }
    } else clockTurn = 0;
    if (hover) turn = items.indexOf(hover);
    const active = reduce && !hover ? null : items[turn];
    if (active !== was) {
      was = active;
      items.forEach((i) => i.a.classList.toggle('on', i === active));
    }
    canvas.style.cursor = onPot ? 'pointer' : 'default';
    items.forEach((it, n) => {
      const r = it.root, u = r.userData;
      const k = 1 - Math.exp(-dt * 5);
      const on = it === active;
      // o destaque sobe e cresce; os outros recuam um pouco. Nada gira.
      u.lift += ((on ? 0.045 : 0) - u.lift) * k;
      u.size += ((on ? 1.14 : active ? 0.93 : 1) - u.size) * k;
      r.position.set(u.base.x, 0.012 + u.lift, u.base.z + (on ? 0.05 : 0) * (u.lift / 0.045));
      r.rotation.set(0.04, u.face, 0);
      r.scale.setScalar(u.size);
      it.shadow.position.set(u.base.x, -0.056, u.base.z);
      it.shadow.scale.setScalar(1 - u.lift * 4);
      it.shadow.material.opacity = 0.95 - u.lift * 8;
      if (on) {
        v.set(u.base.x, -0.055, u.base.z).project(camera);
        spot.style.left = ((v.x + 1) / 2) * 100 + '%';
        spot.style.top = ((1 - v.y) / 2) * 100 + '%';
      }
      // etiqueta logo abaixo da base do pote
      v.set(u.base.x, -0.085, u.base.z).project(camera);
      it.li.style.setProperty('--px', ((v.x + 1) / 2) * 100 + '%');
      it.li.style.setProperty('--py', ((1 - v.y) / 2) * 100 + '%');
    });
    renderer.render(scene, camera);
    if (visible) raf = requestAnimationFrame(frame);
  }
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting && !document.hidden;
    if (visible && !raf) { clock.getDelta(); raf = requestAnimationFrame(frame); }
  }).observe(sec);
}

/* ======================= 3. vida nas seções: painel, 40, paralaxe, números ======================= */
function life() {
  const vh = () => innerHeight;
  // painel da temporada: inclina para o cursor; os produtos saltam do anúncio ao rolar
  const rig = document.querySelector('.rig');
  const season = rig.closest('.camp, .vit-card, section');
  const inHero = !!rig.closest('.vitrine');
  if (inHero && !rig.dataset.t0) rig.dataset.t0 = performance.now();
  const tilt = new THREE.Vector2(), aim = new THREE.Vector2();
  season.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = rig.getBoundingClientRect();
    aim.set((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
  });
  season.addEventListener('pointerleave', () => aim.set(0, 0));
  const forty = document.querySelector('.forty-num span');
  const layers = [...document.querySelectorAll('[data-speed]')].map((el) => ({ el, k: +el.dataset.speed, sec: el.closest('section') }));

  let raf = 0;
  const frame = () => {
    raf = 0;
    const s = season.getBoundingClientRect();
    // na vitrine o cartão abre por tempo ao aparecer; na seção própria, pelo scroll
    const pop = reduce ? 1 : inHero ? easeOut(clamp01((performance.now() - +rig.dataset.t0) / 1500)) : easeOut(clamp01((vh() - s.top) / (vh() * 0.95)));
    tilt.lerp(aim, reduce ? 1 : 0.12);
    rig.style.setProperty('--pop', pop.toFixed(3));
    rig.style.setProperty('--rx', (-tilt.y * 10 + (1 - pop) * 12).toFixed(2) + 'deg');
    rig.style.setProperty('--ry', (tilt.x * 14 - (1 - pop) * 10).toFixed(2) + 'deg');
    if (!reduce) {
      // dentro do 40, a fábrica desliza mais devagar que o número
      const f = forty.getBoundingClientRect();
      const t = clamp01((vh() - f.top) / (vh() + f.height));
      forty.style.setProperty('--by', (15 + t * 70).toFixed(1) + '%');
      forty.style.setProperty('--fs', (0.92 + t * 0.12).toFixed(3));
      // camadas: cada uma anda na sua velocidade conforme a seção cruza a tela
      for (const { el, k, sec } of layers) {
        const r = sec.getBoundingClientRect();
        const off = r.top + r.height / 2 - vh() / 2;
        el.style.translate = `0 ${(-off * k).toFixed(1)}px`;
      }
    }
    if (Math.abs(aim.x - tilt.x) + Math.abs(aim.y - tilt.y) > 0.002 || (inHero && pop < 1)) request();
  };
  const request = () => { if (!raf) raf = requestAnimationFrame(frame); };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request);
  season.addEventListener('pointermove', request);
  season.addEventListener('pointerleave', request);
  request();

  const nums = [...document.querySelectorAll('.numbers b')];
  const show = (k) => nums.forEach((b) => { b.textContent = (b.dataset.pre || '') + fmt.format(Math.round(+b.dataset.to * k)) + (b.dataset.suf || ''); });
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    if (reduce) return show(1);
    const t0 = performance.now();
    const tick = (now) => { const k = clamp01((now - t0) / 1600); show(easeOut(k)); if (k < 1) requestAnimationFrame(tick); };
    show(0);
    requestAnimationFrame(tick);
  }, { threshold: 0.4 }).observe(document.querySelector('.numbers'));
}

vitrine();
pots();
life();
