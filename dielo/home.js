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
  const step = (d) => { target = Math.round(target) + d; };
  box.querySelector('.prev').onclick = () => step(-1);
  box.querySelector('.next').onclick = () => step(1);
  box.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { step(-1); e.preventDefault(); }
    if (e.key === 'ArrowRight') { step(1); e.preventDefault(); }
  });
  // no índice, clicar escolhe a linha na vitrine; "Ver a linha" é que navega
  links.forEach((a, k) => a.addEventListener('click', (e) => {
    e.preventDefault();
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
  select(0);
}

/* ======================= 2. potes que reagem ao cursor ======================= */
async function pots() {
  const sec = document.querySelector('.launch');
  const canvas = sec.querySelector('canvas');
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
  camera.position.set(0, 0.13, 1.3);
  camera.lookAt(0, 0.005, 0);
  let w = 1, h = 1;
  const resize = () => {
    w = canvas.clientWidth; h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = camera.aspect < 1.6 ? 1.3 + 1.2 * (1.6 - camera.aspect) : 1.3;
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
  const anchors = { pistache: 'pistache', avela: 'avela', iogur: 'iogurte', doce: 'doce-de-leite', belga: 'chocolate-belga', maracuja: 'maracuja' };
  const list = gltf.scene.children.map((root) => {
    const key = Object.keys(anchors).find((k) => norm(root.name).includes(k));
    root.userData = { x: root.position.x, lift: 0, spin: 0, spinTo: 0, href: 'gelatos.html#' + anchors[key] };
    root.position.y = 0;
    return root;
  });
  scene.add(gltf.scene);

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(9, 9);
  let hover = null, wasHover = null;
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  });
  canvas.addEventListener('pointerleave', () => ndc.set(9, 9));
  canvas.addEventListener('click', () => { if (hover) location.href = hover.userData.href; });

  const clock = new THREE.Clock();
  let raf = 0, visible = false;
  function frame() {
    raf = 0;
    const dt = Math.min(clock.getDelta(), 0.05);
    const time = reduce ? 0 : clock.elapsedTime;
    ray.setFromCamera(ndc, camera);
    const hit = ndc.x < 2 ? ray.intersectObjects(list, true)[0] : null;
    hover = hit ? list.find((r) => r === hit.object || r.getObjectById(hit.object.id)) : null;
    if (hover !== wasHover) {
      if (hover && !reduce) hover.userData.spinTo += Math.PI * 2; // uma volta completa ao passar o cursor
      wasHover = hover;
      canvas.style.cursor = hover ? 'pointer' : 'default';
    }
    list.forEach((r, n) => {
      const u = r.userData;
      const k = 1 - Math.exp(-dt * 6);
      u.lift += ((r === hover ? 0.035 : 0) - u.lift) * k;
      u.spin += (u.spinTo - u.spin) * (1 - Math.exp(-dt * 3.2));
      // os potes acompanham o cursor com o olhar
      const look = ndc.x < 2 ? THREE.MathUtils.clamp(ndc.x - u.x * 3, -1, 1) * 0.45 : 0;
      r.position.set(u.x, u.lift + (reduce ? 0 : Math.sin(time * 1.3 + n * 0.8) * 0.004), 0);
      r.rotation.set(0.06 + (r === hover ? -0.05 : 0), u.x * -0.6 + look + u.spin, 0);
      r.scale.setScalar(1 + u.lift * 2.4);
    });
    renderer.render(scene, camera);
    if (visible) raf = requestAnimationFrame(frame);
  }
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting && !document.hidden;
    if (visible && !raf) { clock.getDelta(); raf = requestAnimationFrame(frame); }
  }).observe(sec);
}

/* ======================= 3. paralaxe e números ======================= */
function life() {
  const photo = document.querySelector('.story-photo img');
  const cut = document.querySelector('.pdv-cut');
  const par = () => {
    if (reduce) return;
    const s = photo.parentElement.parentElement.getBoundingClientRect();
    photo.style.transform = `translateY(${(s.top / innerHeight) * -70}px) scale(1.06)`;
    const c = cut.getBoundingClientRect();
    cut.style.transform = `translateY(${((c.top + c.height / 2) / innerHeight - 0.5) * -60}px) rotate(${((c.top / innerHeight) - 0.5) * -3}deg)`;
  };
  addEventListener('scroll', par, { passive: true });
  par();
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
