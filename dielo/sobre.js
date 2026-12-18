import * as THREE from 'three';

/*
 * Sobre a Diêlo: o mesmo filme conduzido pelo scroll do lançamento (gelatos.js), agora com
 * placas fotográficas. Cada placa é movida como uma câmera: começa perto do assunto
 * (data-focus), recua até o enquadramento e deriva; sai num chicote com desfoque e flash.
 * O momento assinatura é o mapa 3D do Sul feito com os 5.277 pontos de venda reais
 * (dados/lojas.js): os pontos acendem em ondas a partir das três unidades, colunas de luz
 * marcam a densidade por cidade e arcos ligam a matriz aos centros de distribuição.
 * p é o índice contínuo de plano: 0 abertura … último encerramento.
 */

const film = document.querySelector('.film');
const stage = film.querySelector('.stage');
const canvas = stage.querySelector('canvas');
const shots = [...film.querySelectorAll('[data-shot]')];
const copies = shots.map((s) => s.querySelector('.copy'));
const plates = shots.map((s) => s.querySelector('.plate'));
const links = [...document.querySelectorAll('.flavors a')];
const chapters = links.map((a) => shots.findIndex((s) => '#' + s.id === a.hash));
const last = shots.length - 1;
const mapShot = shots.findIndex((s) => s.classList.contains('map'));
const sides = shots.map((s) => +s.dataset.side);
const sweeps = shots.map((s) => s.dataset.sweep.split(',').map((c) => new THREE.Color(c)));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const seg = (x, a, b) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeOut = (t) => 1 - (1 - t) ** 3;
const lerp = THREE.MathUtils.lerp;
const fmt = new Intl.NumberFormat('pt-BR');

copies.forEach((c, i) => { c.style.color = shots[i].dataset.ink; c.dataset.side = sides[i]; });
const counters = copies.map((c) => [...c.querySelectorAll('.count')].map((el) => ({
  el, to: +el.dataset.to, pre: el.dataset.pre || '', suf: el.dataset.suf || '',
})));
// placa: três poses [escala, x%, y%, giro°] — começo | plano | fim
const moves = plates.map((pl, i) => {
  if (!pl) return null;
  pl.dataset.side = sides[i];
  pl.dataset.id = shots[i].id || 'abertura';
  pl.style.transformOrigin = pl.dataset.focus || '50% 50%';
  return {
    keys: pl.dataset.move.split('|').map((k) => k.split(',').map(Number)),
    layers: [...pl.querySelectorAll('[data-depth]')].map((el) => ({ el, depth: +el.dataset.depth })),
  };
});

function progress() {
  let p = 0;
  for (let i = 0; i < shots.length; i++) {
    const { top, height } = shots[i].getBoundingClientRect();
    if (top <= 0) p = i + Math.min(1, -top / Math.max(1, height));
  }
  return Math.min(last, p);
}

/* tudo que não é WebGL: fundo, placas, textos, números, corte, barra */
const mix = new THREE.Color();
const pose = [0, 0, 0, 0];
function ui(p, time) {
  const i = Math.min(last, Math.floor(p)), t = p - i, j = Math.min(last, i + 1);
  const turn = seg(t, 0.9, 1); // a cor troca no corte, sob o flash
  ['--c1', '--c2', '--c3'].forEach((v, n) => stage.style.setProperty(v, '#' + mix.copy(sweeps[i][n]).lerp(sweeps[j][n], turn).getHexString()));
  stage.style.setProperty('--sx', 50 + 17 * lerp(sides[i], sides[j], turn) + '%');

  plates.forEach((pl, n) => {
    if (!pl) return;
    const lt = p - n;
    const on = n === last ? lt > -0.001 : lt > -0.001 && lt < 1;
    pl.style.visibility = on ? 'visible' : 'hidden';
    if (!on) return;
    const [k0, k1, k2] = moves[n].keys;
    const settle = n === 0 ? clamp01(lt / 0.6) : easeOut(seg(lt, 0, 0.45));
    const drift = clamp01((lt - 0.45) / 0.55);
    for (let q = 0; q < 4; q++) pose[q] = lerp(lerp(k0[q], k1[q], settle), k2[q], drift);
    // chicote: a placa dispara para o lado do texto e cresce
    const e = n === last ? 0 : seg(lt, 0.8, 1) ** 2;
    const side = sides[n] || 1;
    pl.style.transform = `translate(${pose[1] - side * 14 * e}%, ${pose[2]}%) scale(${pose[0] * (1 + 0.08 * e)}) rotate(${pose[3]}deg)`;
    for (const { el, depth } of moves[n].layers) {
      const bob = reduce ? 0 : Math.sin(time * 0.8 + depth) * 0.6;
      el.style.translate = `0 ${(lt - 0.5) * depth + bob}vh`;
    }
  });

  copies.forEach((c, n) => {
    const lt = p - n;
    let r, o;
    if (n === 0) { r = 1; o = seg(lt, 0.3, 0.55); }
    else if (n === last) { r = seg(lt, -0.22, 0); o = 0; }
    else { r = seg(lt, 0.12, 0.34); o = seg(lt, 0.66, 0.8); }
    c.style.setProperty('--r', r.toFixed(3));
    c.style.setProperty('--r2', clamp01((r - 0.3) / 0.7).toFixed(3));
    c.style.setProperty('--r3', clamp01((r - 0.55) / 0.45).toFixed(3));
    c.style.setProperty('--o', o.toFixed(3));
    c.style.setProperty('--dir', sides[n] > 0 ? -1 : 1);
    const show = r > 0.02 && o < 0.98;
    c.style.visibility = show ? '' : 'hidden';
    c.inert = !show;
    // os números contam enquanto o plano assenta e param quando a câmera para
    const k = reduce ? 1 : seg(lt, n === mapShot ? 0.15 : 0.2, n === mapShot ? 0.55 : 0.48);
    for (const ct of counters[n]) ct.el.textContent = ct.pre + fmt.format(Math.round(ct.to * k)) + ct.suf;
  });

  const now = Math.floor(p + 0.25); // o capítulo acende quando o plano já domina a tela
  let cur = -1;
  chapters.forEach((s, k) => { if (s >= 0 && s <= now) cur = k; });
  if (now === last || now === 0) cur = -1;
  links.forEach((a, k) => a.toggleAttribute('aria-current', k === cur));

  let whip = i === 0 ? seg(t, 0.75, 1) ** 2 : Math.max(seg(t, 0.8, 1) ** 2, i < last ? (1 - seg(t, 0, 0.16)) ** 2 : 0);
  if (i === last || reduce) whip = 0;
  stage.style.setProperty('--blur', (whip * 16).toFixed(1) + 'px');
  stage.style.setProperty('--leak', (whip * 0.9).toFixed(3));
  stage.style.setProperty('--lx', 20 + 60 * t + '%');
  stage.style.setProperty('--map', p > mapShot - 0.001 && p < mapShot + 1 ? 1 : 0);
}

/* ---------------- mapa 3D do Sul ---------------- */
const HUBS = [
  ['Matriz', 'São Miguel do Oeste', -26.7253, -53.5181],
  ['Centro de distribuição', 'Itapema', -27.0903, -48.6114],
  ['Centro de distribuição', 'Rolândia', -23.3101, -51.3659],
];
const STATE = { SC: '#ff4d4d', PR: '#ffbd5c', RS: '#ffe9cf' };
const LAT0 = -26.4, LON0 = -51.6, COS = Math.cos((LAT0 * Math.PI) / 180);
const proj = (lat, lon, out = new THREE.Vector3()) => out.set((lon - LON0) * COS, 0, LAT0 - lat);

function createMap() {
  if (!canvas.getContext('webgl2') || !window.LOJAS?.length) return null;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  let w = 1, h = 1;
  const resize = () => {
    w = canvas.clientWidth; h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    points.material.uniforms.uPix.value = h * renderer.getPixelRatio();
  };

  const hubs = HUBS.map(([, , lat, lon]) => proj(lat, lon));
  const near = (v) => Math.min(...hubs.map((hb) => hb.distanceTo(v)));

  /* 5.277 pontos: cor do estado, atraso = distância até a unidade mais próxima (onda) */
  const rows = window.LOJAS;
  const pos = new Float32Array(rows.length * 3), col = new Float32Array(rows.length * 3), del = new Float32Array(rows.length);
  const v = new THREE.Vector3(), c = new THREE.Color();
  const cities = new Map();
  let far = 0;
  rows.forEach(([uf, city, , , lat, lon], n) => {
    proj(lat, lon, v);
    pos.set([v.x, 0, v.z], n * 3);
    c.set(STATE[uf] || '#ffffff');
    col.set([c.r, c.g, c.b], n * 3);
    del[n] = near(v);
    far = Math.max(far, del[n]);
    const key = uf + '|' + city;
    const agg = cities.get(key) || { uf, x: 0, z: 0, n: 0 };
    agg.x += v.x; agg.z += v.z; agg.n++;
    cities.set(key, agg);
  });
  for (let n = 0; n < del.length; n++) del[n] /= far;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('delay', new THREE.BufferAttribute(del, 1));
  const points = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: { uGrow: { value: 0 }, uTime: { value: 0 }, uPix: { value: 900 }, uSize: { value: 0.075 } },
    vertexShader: `
      attribute vec3 color; attribute float delay;
      uniform float uGrow, uTime, uPix, uSize;
      varying vec3 vColor; varying float vA;
      void main() {
        float k = clamp((uGrow * 1.35 - delay) / 0.35, 0.0, 1.0);
        vec3 p = position; p.y += (1.0 - k) * 0.35;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float tw = 0.8 + 0.2 * sin(uTime * 2.0 + delay * 60.0);
        gl_PointSize = uSize * uPix * k * tw / -mv.z;
        vColor = color; vA = k;
      }`,
    fragmentShader: `
      varying vec3 vColor; varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(vColor * (0.55 + a), a * a * vA);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  scene.add(points);

  /* colunas de luz por cidade: altura pela raiz do número de pontos */
  const list = [...cities.values()].map((a) => ({ ...a, x: a.x / a.n, z: a.z / a.n }));
  const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const bars = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }), list.length);
  list.forEach((a, n) => {
    a.h = 0.03 + Math.sqrt(a.n) * 0.05;
    a.d = near(v.set(a.x, 0, a.z)) / far;
    bars.setColorAt(n, c.set(STATE[a.uf] || '#ffffff'));
  });
  scene.add(bars);
  const m4 = new THREE.Matrix4();

  /* unidades: feixe de luz e anel pulsando; arcos da matriz aos CDs */
  const gold = new THREE.MeshBasicMaterial({ color: '#ffd7a0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const beams = hubs.map((hb) => {
    const g = new THREE.Group();
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 12).translate(0, 0.5, 0), gold);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.13, 48).rotateX(-Math.PI / 2), gold.clone());
    g.add(beam, ring);
    g.position.copy(hb);
    scene.add(g);
    return { g, beam, ring };
  });
  const arcs = hubs.slice(1).map((hb) => {
    const a = hubs[0], mid = a.clone().add(hb).multiplyScalar(0.5).setY(a.distanceTo(hb) * 0.32);
    const tube = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a.clone().setY(0.02), mid, hb.clone().setY(0.02)), 120, 0.01, 8);
    const mesh = new THREE.Mesh(tube, gold);
    scene.add(mesh);
    return mesh;
  });

  /* rótulos das unidades em HTML, presos à projeção */
  const pins = HUBS.map(([role, city]) => {
    const s = document.createElement('span');
    s.innerHTML = `<b>${role === 'Matriz' ? 'Matriz' : 'CD'}</b>`;
    s.append(city);
    stage.querySelector('.pins').append(s);
    return s;
  });

  const eye = new THREE.Vector3(), at = new THREE.Vector3(), tmp = new THREE.Vector3();
  const topEye = new THREE.Vector3(0.3, 13, 1.1), topAt = new THREE.Vector3(0, 0, 0.2);
  const obEye = new THREE.Vector3(-1.6, 5.6, 10.6), obAt = new THREE.Vector3(0.1, 0, 0.3);
  const drift = new THREE.Vector2();
  new ResizeObserver(resize).observe(canvas);
  resize();

  return function draw(lt, time, dt, pointer) {
    const a = easeOut(seg(lt, 0, 0.5));
    const grow = seg(lt, 0.05, 0.55);
    eye.lerpVectors(topEye, obEye, a);
    at.lerpVectors(topAt, obAt, a);
    // depois de pousar, a câmera orbita devagar em volta do Sul
    const orbit = (reduce ? 0 : 1) * seg(lt, 0.45, 1) * 0.55;
    tmp.subVectors(eye, at).applyAxisAngle(THREE.Object3D.DEFAULT_UP, orbit);
    eye.copy(at).add(tmp);
    if (camera.aspect < 1) eye.sub(at).multiplyScalar(1 + 2.1 * (1 - camera.aspect)).add(at);
    if (!reduce) {
      drift.lerp(pointer, 1 - Math.exp(-dt * 2.5));
      eye.x += drift.x * 0.6;
      eye.y -= drift.y * 0.4;
    }
    camera.position.copy(eye);
    camera.lookAt(at);
    if (w >= 760) camera.setViewOffset(w, h, -0.2 * w * a, 0, w, h);
    else camera.setViewOffset(w, h, 0, 0.24 * h * a, w, h);
    camera.updateProjectionMatrix();

    points.material.uniforms.uGrow.value = grow;
    points.material.uniforms.uTime.value = time;
    list.forEach((b, n) => {
      const k = clamp01((grow * 1.35 - b.d - 0.1) / 0.35);
      m4.makeScale(0.026, Math.max(1e-4, b.h * easeOut(k)), 0.026).setPosition(b.x, 0, b.z);
      bars.setMatrixAt(n, m4);
    });
    bars.instanceMatrix.needsUpdate = true;

    const beam = seg(lt, 0, 0.3);
    beams.forEach(({ beam: b, ring }, n) => {
      b.scale.y = Math.max(1e-4, beam * (n === 0 ? 1.3 : 0.9));
      const pulse = reduce ? 0.5 : (time * 0.6 + n * 0.33) % 1;
      ring.scale.setScalar(0.6 + pulse * 2.2);
      ring.material.opacity = beam * (1 - pulse);
    });
    const arc = seg(lt, 0.2, 0.55);
    arcs.forEach((m) => m.geometry.setDrawRange(0, Math.floor(arc * 120) * 8 * 6));

    renderer.render(scene, camera);
    const label = seg(lt, 0.3, 0.5) * (1 - seg(lt, 0.8, 0.9));
    hubs.forEach((hb, n) => {
      tmp.copy(hb).setY(n === 0 ? 1.3 : 0.9).project(camera);
      pins[n].style.left = ((tmp.x + 1) / 2) * w + 'px';
      pins[n].style.top = ((1 - tmp.y) / 2) * h + 'px';
      pins[n].style.opacity = tmp.z < 1 ? label : 0;
    });
  };
}


// Âncora (#sabor) e barra: as alturas das seções mudam quando o palco liga, então o salto
// do navegador cai no lugar errado. Pousa no plano já assentado, com o texto à vista.
function land(id, hold) {
  const el = id && document.getElementById(id);
  if (!el || !el.hasAttribute('data-shot')) return false;
  scrollTo({ top: el.getBoundingClientRect().top + scrollY + el.offsetHeight * hold, behavior: 'instant' });
  return true;
}
function anchors(hold) {
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || !land(a.hash.slice(1), hold)) return;
    e.preventDefault();
    history.replaceState(null, '', a.hash);
  });
  addEventListener('hashchange', () => land(location.hash.slice(1), hold));
  land(decodeURIComponent(location.hash.slice(1)), hold);
}

/* ---------------- ciclo ---------------- */
let target = progress();
let shown = target;
let raf = 0;
let visible = true;
const pointer = new THREE.Vector2();
const clock = new THREE.Clock();
let draw = null;

function frame() {
  raf = 0;
  const dt = Math.min(clock.getDelta(), 0.05);
  const time = reduce ? 0 : clock.elapsedTime;
  if (Math.abs(target - shown) > 1.4) shown = target - Math.sign(target - shown) * 0.3;
  shown = reduce ? target : shown + (target - shown) * (1 - Math.exp(-dt * 6));
  if (Math.abs(target - shown) < 1e-4) shown = target;
  ui(shown, time);
  const lt = shown - mapShot;
  if (draw && lt > -0.05 && lt < 1.05) draw(clamp01(lt), time, dt, pointer);
  if (!reduce || shown !== target) request();
}
const request = () => { if (!raf && visible) raf = requestAnimationFrame(frame); };

addEventListener('scroll', () => { target = progress(); request(); }, { passive: true });
addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') pointer.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5);
}, { passive: true });
document.addEventListener('visibilitychange', () => { visible = !document.hidden; request(); });

// o palco assume: placas e textos passam para as camadas fixas
const layer = stage.querySelector('.plates');
plates.forEach((pl) => pl && layer.append(pl));
const box = film.querySelector('.copies');
copies.forEach((c) => box.append(c));
try {
  draw = createMap();
} catch (error) {
  console.error('mapa:', error);
}
canvas.addEventListener('webglcontextlost', () => { draw = null; stage.style.setProperty('--map', 0); });
film.classList.add('live');
anchors(0.42);
target = progress();
shown = target;
request();
