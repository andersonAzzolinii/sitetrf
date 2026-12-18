import * as THREE from 'three';
import { GLTFLoader } from './vendor/three/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from './vendor/three/jsm/environments/RoomEnvironment.js';

/*
 * "Seis sabores de Gelato": a scroll-driven studio film after Dielo-Gelatos-3D.mp4.
 * Each flavour opens on a macro of its pot, pulls back to a floating hero shot
 * with the type on the free side, and leaves on a whip pan (motion blur + light
 * leak) into the next. Ingredients float on three depth planes, the front one
 * out of focus. Every pose is a function of the scroll position p
 * (0 opening, 1..6 flavours, 7 closing), so any flavour can be reached from the bar.
 * Units are metres, as exported from Blender (a pot is about 10 cm wide).
 */

const film = document.querySelector('.film');
const stage = film.querySelector('.stage');
const canvas = stage.querySelector('canvas');
const shots = [...film.querySelectorAll('[data-shot]')];
const copies = shots.map((s) => s.querySelector('.copy'));
const keys = shots.filter((s) => s.dataset.key).map((s) => s.dataset.key);
const links = [...document.querySelectorAll('.flavors a')];
const last = shots.length - 1;
const sides = shots.map((s) => +s.dataset.side);
const sweeps = shots.map((s) => s.dataset.sweep.split(',').map((c) => new THREE.Color(c)));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
const line = window.DIELO?.linhas.find((l) => l.slug === 'potes-gelatos');
const item = (key) => line?.itens.find((i) => norm(i.nome).includes(key));

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const seg = (x, a, b) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeOut = (t) => 1 - (1 - t) ** 3;
const rnd = (n, s) => { const x = Math.sin(n * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x); };
const lerp = THREE.MathUtils.lerp;

copies.forEach((c, i) => { c.style.color = shots[i].dataset.ink; c.dataset.side = sides[i]; });

/* scroll -> continuous shot index */
function progress() {
  let p = 0;
  for (let i = 0; i < shots.length; i++) {
    const { top, height } = shots[i].getBoundingClientRect();
    if (top <= 0) p = i + Math.min(1, -top / Math.max(1, height));
  }
  return Math.min(last, p);
}

/* everything outside WebGL: sweep colours, copy reveals, blur, light leak, the bar */
const mix = new THREE.Color();
function ui(p) {
  const i = Math.min(last, Math.floor(p)), t = p - i, j = Math.min(last, i + 1);
  // the colour changes on the cut, under the light leak, never as a muddy blend
  const turn = seg(t, 0.9, 1);
  ['--c1', '--c2', '--c3'].forEach((v, n) => stage.style.setProperty(v, '#' + mix.copy(sweeps[i][n]).lerp(sweeps[j][n], turn).getHexString()));
  stage.style.setProperty('--sx', 50 + 17 * lerp(sides[i], sides[j], turn) + '%');

  copies.forEach((c, n) => {
    const lt = p - n;
    let r, o;
    if (n === 0) { r = 1; o = seg(lt, 0.3, 0.55); }
    else if (n === last) { r = seg(lt, -0.22, 0); o = 0; }
    else { r = seg(lt, 0.12, 0.34); o = seg(lt, 0.64, 0.8); }
    c.style.setProperty('--r', r.toFixed(3));
    c.style.setProperty('--r2', clamp01((r - 0.3) / 0.7).toFixed(3));
    c.style.setProperty('--r3', clamp01((r - 0.55) / 0.45).toFixed(3));
    c.style.setProperty('--o', o.toFixed(3));
    c.style.setProperty('--dir', sides[n] > 0 ? -1 : 1);
    const on = r > 0.02 && o < 0.98;
    c.style.visibility = on ? '' : 'hidden';
    c.inert = !on;
  });

  const now = Math.round(p);
  links.forEach((a, k) => a.toggleAttribute('aria-current', k === now - 1));

  // the whip: blur and a light leak peaking on each cut
  let whip = i === 0 ? seg(t, 0.6, 1) ** 2 : Math.max(seg(t, 0.8, 1) ** 2, i < last ? (1 - seg(t, 0, 0.16)) ** 2 : 0);
  if (i === last || reduce) whip = 0;
  stage.style.setProperty('--blur', (whip * 18).toFixed(1) + 'px');
  stage.style.setProperty('--leak', (whip * 0.95).toFixed(3));
  stage.style.setProperty('--lx', 20 + 60 * t + '%');
}

/* package information */
const dialog = document.querySelector('#ficha');
dialog.querySelector('.x').onclick = () => dialog.close();
dialog.onclick = (e) => { if (e.target === dialog) dialog.close(); };
shots.forEach((s) => {
  const button = s.querySelector('.more');
  if (!button) return;
  button.onclick = () => {
    const it = item(s.dataset.key);
    if (!it) return;
    const name = s.querySelector('h2')?.textContent || button.closest('.copy').querySelector('h2').textContent;
    const h = document.createElement('h3');
    h.textContent = name + ' · 490 ml';
    const grid = document.createElement('div');
    grid.className = 'grid';
    for (const src of it.fichas) {
      const img = new Image();
      img.src = src;
      img.alt = 'Informações da embalagem · ' + name;
      grid.append(img);
    }
    const alta = Object.assign(document.createElement('a'), { className: 'btn alta', href: it.alta, target: '_blank', rel: 'noopener noreferrer', textContent: 'Imagem em alta ↗' });
    dialog.querySelector('div').replaceChildren(h, grid, alta);
    dialog.showModal();
  };
});

let target = progress();
let live = false;
let request = () => {};
ui(target);
addEventListener('scroll', () => {
  target = progress();
  if (live) request();
  else ui(target);
}, { passive: true });

film.classList.add('wait');
start().catch((error) => {
  console.error('gelatos:', error);
  film.classList.replace('wait', 'still-mode');
});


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

/* ---------------- 3D ---------------- */
async function start() {
  if (!canvas.getContext('webgl2')) throw new Error('WebGL 2 indisponível');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
  pmrem.dispose();
  // studio: warm key from the upper left, two rims to carve the silhouette
  scene.add(new THREE.HemisphereLight(0xfff2e6, 0x2a0a0a, 0.55));
  const light = (c, i, x, y, z) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); scene.add(l); };
  light(0xfff0dc, 2.6, -0.7, 0.9, 1.1);
  light(0xffffff, 3.4, 0.9, 0.6, -1.2);
  light(0xffe2c4, 1.8, -1.0, 0.2, -0.9);

  const camera = new THREE.PerspectiveCamera(26, 1, 0.005, 10);
  let w = 1, h = 1;
  const resize = () => {
    w = canvas.clientWidth; h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    request();
  };
  new ResizeObserver(resize).observe(canvas);

  const gltf = await new GLTFLoader().loadAsync('modelos/Dielo-Gelatos-3D.glb');
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    if (/dourado/i.test(m.name)) {
      // the rose-gold rim of the film: fully metallic, tight highlight
      m.color.set('#d38c55');
      m.metalness = 1;
      m.roughness = 0.24;
      m.envMapIntensity = 1.8;
    } else {
      m.roughness = Math.max(m.roughness, 0.4);
      m.envMapIntensity = 0.8;
    }
  });
  const pots = keys.map((k) => {
    const root = gltf.scene.children.find((o) => norm(o.name).includes(k));
    if (!root) throw new Error('pote ausente: ' + k);
    return { root, row: new THREE.Vector3(root.position.x, 0, 0) };
  });
  scene.add(gltf.scene);

  /* soft contact shadow under each floating pot */
  const blob = document.createElement('canvas');
  blob.width = blob.height = 128;
  const g = blob.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(0,0,0,.55)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const blobTex = new THREE.CanvasTexture(blob);
  const shadows = pots.map(() => {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.17), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
    s.rotation.x = -Math.PI / 2;
    scene.add(s);
    return s;
  });

  /* ingredients: the catalogue cut-outs on three depth planes; the front one is out of focus */
  const texture = (src, blur) => new Promise((ok) => {
    const img = new Image();
    img.onload = () => {
      const pad = blur * 3;
      const c = document.createElement('canvas');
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
  const crumbs = await Promise.all(keys.map(async (k, f) => {
    const srcs = item(k)?.particulas ?? [];
    const sharp = (await Promise.all(srcs.map((s) => texture(s, 0)))).filter(Boolean);
    const soft = (await Promise.all(srcs.map((s) => texture(s, 7)))).filter(Boolean);
    const list = [];
    for (let n = 0; sharp.length && n < 20; n++) {
      const layer = n % 3; // 0 back, 1 around the pot, 2 in front of the lens
      const tex = (layer === 2 ? soft : sharp)[n % sharp.length];
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.t, transparent: true, depthWrite: false, rotation: rnd(n, f) * 6.28 }));
      const size = [0.022, 0.03, 0.06][layer] * (0.75 + rnd(n, f + 9) * 0.6);
      sprite.scale.set(size * tex.aspect, size, 1);
      const a = rnd(n, f + 3) * Math.PI * 2;
      const r = [0.2, 0.11, 0.17][layer] + rnd(n, f + 5) * [0.09, 0.05, 0.07][layer];
      const z = [-0.24, 0.0, 0.22][layer] + (rnd(n, f + 7) - 0.5) * 0.08;
      sprite.userData = { base: new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r * 0.75, z), layer, phase: rnd(n, f + 11) * 6.28, spin: (rnd(n, f + 13) - 0.5) * 0.6 };
      sprite.visible = false;
      scene.add(sprite);
      list.push(sprite);
    }
    return list;
  }));

  /* the doce de leite caramel ribbon: a twisting strip that wraps the pot as you scroll */
  const ribbon = (() => {
    const N = 240, pos = [], idx = [];
    const p = new THREE.Vector3(), q = new THREE.Vector3(), tan = new THREE.Vector3(), wv = new THREE.Vector3();
    const at = (s, out) => {
      const a = s * Math.PI * 2 * 1.4 + 0.5, r = 0.079 + 0.012 * Math.sin(s * 9);
      return out.set(Math.cos(a) * r, -0.11 + s * 0.25, Math.sin(a) * r);
    };
    for (let n = 0; n < N; n++) {
      const s = n / (N - 1);
      at(s, p);
      at(Math.min(1, s + 0.004), q);
      if (s >= 0.996) at(s - 0.004, q).sub(p).negate().add(p);
      tan.subVectors(q, p).normalize();
      wv.set(0, 1, 0).addScaledVector(tan, -tan.y).normalize().applyAxisAngle(tan, Math.sin(s * 7) * 0.9);
      const half = 0.016 * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, s * 1.15)));
      pos.push(p.x + wv.x * half, p.y + wv.y * half, p.z + wv.z * half, p.x - wv.x * half, p.y - wv.y * half, p.z - wv.z * half);
      if (n) idx.push(2 * n - 2, 2 * n - 1, 2 * n, 2 * n - 1, 2 * n + 1, 2 * n);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: '#9a4c14', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1, side: THREE.DoubleSide, envMapIntensity: 0.9 }));
    mesh.userData.segments = N - 1;
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  })();
  const doce = keys.indexOf('doce');

  /* camera rig */
  const heroCam = new THREE.Vector3(0, 0.07, 1.3), heroLook = new THREE.Vector3(0, 0.125, 0);
  const cam = new THREE.Vector3(), look = new THREE.Vector3(), dir = new THREE.Vector3(), settled = new THREE.Vector3();
  const pointer = new THREE.Vector2(), drift = new THREE.Vector2();
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') pointer.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5);
  }, { passive: true });

  // a flavour shot at local time lt: macro -> hero -> whip out. Returns the frame shift.
  const pose = { pos: new THREE.Vector3(), rot: new THREE.Euler() };
  const eye = new THREE.Vector3(), at = new THREE.Vector3();
  const shot = (k, lt, time) => {
    const side = sides[k + 1];
    const settle = easeOut(seg(lt, 0, 0.42));
    const e = seg(lt, 0.8, 1) ** 2;
    pose.pos.set(-side * 0.34 * e, reduce ? 0 : Math.sin(time * 0.9 + k) * 0.006, 0);
    pose.rot.set(
      0.14 - 0.06 * settle,
      -side * 0.4 + (lt - 0.45) * 0.8 - side * 2.2 * e,
      side * (0.24 * (1 - settle) - 0.1 * settle),
    );
    dir.set(side * 0.55, 0.62, 1).normalize().lerp(settled.set(-side * 0.1, 0.15, 1).normalize(), settle).normalize();
    at.set(0, 0.004 + 0.02 * (1 - settle), 0);
    eye.copy(at).addScaledVector(dir, lerp(0.17, 0.6, settle));
    return side * settle;
  };
  // the pots that are not on stage fly past the lens, out of frame
  const outward = pots.map((pot, n) => new THREE.Vector3(Math.sign(pot.row.x || 1) * (0.45 + 0.08 * n), 0.12 - 0.04 * n, 0.55));
  const from = new THREE.Vector3();

  const clock = new THREE.Clock();
  let shown = target, raf = 0, visible = true;

  function frame() {
    raf = 0;
    const dt = Math.min(clock.getDelta(), 0.05);
    const time = reduce ? 0 : clock.elapsedTime;
    // a jump from the bar becomes one cut, not a montage through every flavour
    if (Math.abs(target - shown) > 1.4) shown = target - Math.sign(target - shown) * 0.3;
    shown = reduce ? target : shown + (target - shown) * (1 - Math.exp(-dt * 6));
    if (Math.abs(target - shown) < 1e-4) shown = target;
    const p = shown;
    ui(p);

    const i = Math.min(last, Math.floor(p)), t = p - i;
    const dive = i === 0 ? seg(t, 0.55, 1) ** 2 : 1; // opening row -> first macro
    const fin = seg(p, 6.8, 7);                     // last whip -> closing row
    const k = i - 1;                                // current flavour
    let offset = 0;
    if (i === 0) shot(0, 0, time);
    else if (i < last) offset = shot(k, t, time);

    pots.forEach((pot, n) => {
      const r = pot.root;
      const bob = reduce ? 0 : Math.sin(time * 1.1 + n * 0.9) * 0.004;
      const rowRot = pot.row.x * -0.5;
      if (i === 0) {
        if (n === 0) {
          r.position.lerpVectors(pot.row, pose.pos, dive).y += bob * (1 - dive);
          r.rotation.set(lerp(0.05, pose.rot.x, dive), lerp(rowRot, pose.rot.y, dive), lerp(0, pose.rot.z, dive));
          r.scale.setScalar(1);
        } else {
          r.position.copy(pot.row).addScaledVector(outward[n], dive).y += bob;
          r.rotation.set(0.05, rowRot + dive * 1.5, 0);
          r.scale.setScalar(1 - dive);
        }
      } else if (i === last || fin > 0) {
        // closing: every pot flies back into the row, the last flavour from where it whipped
        if (n === k && i < last) from.copy(pose.pos); else from.copy(pot.row).add(outward[n]);
        r.position.lerpVectors(from, pot.row, fin).y += bob * fin;
        if (n === k && i < last) r.rotation.set(lerp(pose.rot.x, 0.05, fin), lerp(pose.rot.y, rowRot, fin), lerp(pose.rot.z, 0, fin));
        else r.rotation.set(0.05, rowRot - (1 - fin) * 1.5, 0);
        r.scale.setScalar(n === k && i < last ? 1 : fin);
      } else if (n === k) {
        r.position.copy(pose.pos);
        r.rotation.copy(pose.rot);
        r.scale.setScalar(1);
      } else {
        r.scale.setScalar(0);
      }
      r.visible = r.scale.x > 0.01;
      const sh = shadows[n];
      sh.visible = r.visible;
      sh.position.set(r.position.x, -0.098, r.position.z);
      sh.material.opacity = 0.9 - bob * 40;
      sh.scale.setScalar(r.scale.x);
    });

    // camera
    if (i === 0) {
      cam.lerpVectors(heroCam, eye, dive);
      look.lerpVectors(heroLook, at, dive);
    } else if (i < last) {
      cam.copy(eye).lerp(heroCam, fin);
      look.copy(at).lerp(heroLook, fin);
      offset *= 1 - fin;
    } else {
      cam.copy(heroCam);
      look.copy(heroLook);
    }
    // portrait: back off so the subject fits; the six-pot row needs more room than one pot
    const row = i === last ? 1 : i === 0 ? 1 - dive : fin;
    if (camera.aspect < 1) cam.sub(look).multiplyScalar(1 + lerp(1.2, 2.6, row) * (1 - camera.aspect)).add(look);
    if (!reduce) {
      drift.lerp(pointer, 1 - Math.exp(-dt * 2.5));
      const d = cam.distanceTo(look);
      cam.x += drift.x * 0.06 * d;
      cam.y -= drift.y * 0.04 * d;
    }
    camera.position.copy(cam);
    camera.lookAt(look);
    if (w >= 760) camera.setViewOffset(w, h, -offset * w * 0.2, 0, w, h);
    else camera.setViewOffset(w, h, 0, Math.abs(offset) * h * 0.17, w, h);
    camera.updateProjectionMatrix();

    // ingredients of the current flavour, with scroll parallax by depth
    crumbs.forEach((list, f) => {
      const lt = p - (f + 1);
      const on = seg(lt, -0.06, 0.22) * (1 - seg(lt, 0.8, 1.02));
      const side = sides[f + 1];
      const potX = pots[f].root.position.x;
      for (const s of list) {
        const u = s.userData;
        s.visible = on > 0.01 && pots[f].root.visible;
        if (!s.visible) continue;
        let x = u.base.x;
        if (x * side < 0) x *= 0.45; // keep the copy side clear
        s.position.set(
          x + potX * [0.6, 1, 1.6][u.layer],
          u.base.y + (lt - 0.45) * [0.06, -0.14, -0.42][u.layer] + Math.sin(time * 0.6 + u.phase) * 0.008,
          u.base.z,
        );
        s.material.opacity = on;
        s.material.rotation += reduce ? 0 : u.spin * dt;
      }
    });

    // caramel ribbon grows around the doce de leite pot
    const dl = p - (doce + 1);
    const grow = seg(dl, 0, 0.42) * (1 - seg(dl, 0.8, 1));
    ribbon.visible = grow > 0.01 && pots[doce].root.visible;
    if (ribbon.visible) {
      ribbon.position.copy(pots[doce].root.position);
      ribbon.rotation.y = (reduce ? 0 : time * 0.25) + dl * 1.2;
      ribbon.geometry.setDrawRange(0, Math.floor(grow * ribbon.userData.segments) * 6);
    }

    renderer.render(scene, camera);
    if (!reduce || shown !== target) request();
  }

  request = () => { if (!raf && visible) raf = requestAnimationFrame(frame); };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; request(); }).observe(film);
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; request(); });
  canvas.addEventListener('webglcontextlost', () => film.classList.replace('live', 'still-mode'));

  // the copies now live on the pinned stage
  const box = film.querySelector('.copies');
  copies.forEach((c) => box.append(c));
  resize();
  live = true;
  film.classList.replace('wait', 'live');
  anchors(0.45);
  target = progress();
  shown = target;
  request();
}
