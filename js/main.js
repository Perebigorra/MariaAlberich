import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { DEPTH, TORSO_PROFILE, radiusAt, bustOffset, surfacePoint } from './form.js';
import { smoothSeam } from './garments/shared.js';
import { projects } from './projects.js';
import { sheetHtml } from './sheet.js';

/* =========================================================
   Ajustes
   ========================================================= */
const TURN_WIDTH = 0.85;      // fracción del ancho de pantalla que equivale a una vuelta
const COMMIT_AT = 0.25;       // fracción de vuelta para pasar al siguiente proyecto
const FLICK_SPEED = 4;        // rad/s: un gesto rápido también pasa de proyecto
const EDGE_LIMIT = 0.45;      // giro máximo (rad) en los extremos del carrusel
const TAP_MAX_MOVE = 6;       // px: por debajo es un toque, no un arrastre

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Solo para revisar prendas: ?debug expone el ángulo y el zoom de cámara
const debug = { angle: 0, zoom: 1, cy: null };
if (new URLSearchParams(location.search).has('debug')) {
  window.__dbg = {
    setAngle: (a) => { debug.angle = a; },
    setZoom: (z, cy = null) => { debug.zoom = z; debug.cy = cy; },
  };
}

const stage = document.getElementById('stage');
const canvas = document.getElementById('scene');
const dotsEl = document.getElementById('dots');
const labelEl = document.getElementById('projectLabel');
const noteEl = document.getElementById('renderNote');
const header = document.querySelector('.site-header');

/* =========================================================
   Renderer, escena y cámara
   ========================================================= */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
} catch (err) {
  document.getElementById('fallback').hidden = false;
  document.getElementById('carouselUi').hidden = true;
  document.getElementById('projectLabel').hidden = true;
  document.body.classList.remove('is-intro');
  document.body.classList.add('is-rendered');
  throw err;
}

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
if (window.__dbg) window.__dbg.renderer = renderer;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xffffff);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.4;

const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);

/* =========================================================
   Luces
   ========================================================= */
scene.add(new THREE.HemisphereLight(0xffffff, 0xe9e2d6, 0.55));

const key = new THREE.DirectionalLight(0xfff6ea, 2.7);
key.position.set(-2.2, 5.5, 3.6);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -1.6;
key.shadow.camera.right = 1.6;
key.shadow.camera.top = 3.2;
key.shadow.camera.bottom = -0.6;
key.shadow.camera.near = 1;
key.shadow.camera.far = 14;
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.02;
key.shadow.radius = 6;
scene.add(key);

const rim = new THREE.DirectionalLight(0xffffff, 0.6);
rim.position.set(3, 3, -3);
scene.add(rim);

/* =========================================================
   Texturas generadas por código (sin descargas)
   ========================================================= */
function canvasTexture(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  paint(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

// Trama de lino para el relieve de la tela
const linenBump = canvasTexture(256, 256, (ctx, w, h) => {
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const weave = ((x >> 1) + (y >> 1)) % 2 === 0 ? 22 : 0;
      const slub = Math.sin(y * 0.9 + Math.sin(x * 0.07) * 3) * 6;
      const v = 120 + weave + slub + Math.random() * 30;
      const i = (y * w + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
});
linenBump.repeat.set(10, 7);

// Veta de madera clara
const woodMap = canvasTexture(256, 512, (ctx, w, h) => {
  const light = [229, 197, 148];
  const dark = [204, 163, 108];
  const img = ctx.createImageData(w, h);
  for (let x = 0; x < w; x++) {
    const grain = 0.5 + 0.5 * Math.sin(x * 0.32 + Math.sin(x * 0.045) * 4);
    const ring = Math.pow(grain, 3);
    for (let y = 0; y < h; y++) {
      const n = (Math.random() - 0.5) * 0.08 + Math.sin(y * 0.02 + x * 0.1) * 0.04;
      const t = Math.min(1, Math.max(0, ring * 0.85 + n));
      const i = (y * w + x) * 4;
      img.data[i] = light[0] + (dark[0] - light[0]) * t;
      img.data[i + 1] = light[1] + (dark[1] - light[1]) * t;
      img.data[i + 2] = light[2] + (dark[2] - light[2]) * t;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
});
woodMap.colorSpace = THREE.SRGBColorSpace;
woodMap.repeat.set(3, 1);

// Sombra de contacto suave bajo la base
const contactShadow = canvasTexture(256, 256, (ctx, w, h) => {
  const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  g.addColorStop(0, 'rgba(0,0,0,0.55)');
  g.addColorStop(0.45, 'rgba(0,0,0,0.22)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
});

/* =========================================================
   Materiales
   ========================================================= */
const fabric = new THREE.MeshPhysicalMaterial({
  color: 0xece5d8,
  roughness: 0.92,
  sheen: 0.6,
  sheenRoughness: 0.8,
  sheenColor: new THREE.Color(0xffffff),
  bumpMap: linenBump,
  bumpScale: 0.35,
});

const seamMat = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.8 });

const wood = new THREE.MeshStandardMaterial({
  map: woodMap,
  color: 0xffffff,
  roughness: 0.5,
  metalness: 0,
});

/* =========================================================
   Utilidades de geometría
   ========================================================= */
const v2 = (x, y) => new THREE.Vector2(x, y);

function lathe(points, segments = 96) {
  // phiStart = PI deja la junta del torno en la espalda, no en el frente
  return new THREE.LatheGeometry(points, segments, Math.PI, Math.PI * 2);
}

function addMesh(geometry, material, parent) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/* =========================================================
   Maniquí
   ========================================================= */
const model = new THREE.Group();
model.scale.set(0.86, 1, 0.9); // silueta más estilizada (afecta también a las prendas)
scene.add(model);

// --- Base de madera ---
addMesh(lathe([
  v2(0, 0), v2(0.355, 0), v2(0.368, 0.012), v2(0.372, 0.045),
  v2(0.366, 0.072), v2(0.35, 0.085), v2(0.338, 0.092),
  v2(0.336, 0.108), v2(0.325, 0.12), v2(0, 0.12),
]), wood, model);

// --- Pie torneado ---
addMesh(lathe([
  v2(0, 0.12), v2(0.072, 0.12), v2(0.072, 0.15), v2(0.062, 0.17),
  v2(0.062, 0.36), v2(0.074, 0.38), v2(0.08, 0.405), v2(0.074, 0.43), v2(0.064, 0.45),
  v2(0.064, 0.60), v2(0.077, 0.62), v2(0.083, 0.655), v2(0.077, 0.69), v2(0.06, 0.71),
  v2(0.055, 1.02), v2(0.07, 1.04), v2(0.07, 1.06), v2(0.083, 1.09),
  v2(0.089, 1.15), v2(0.086, 1.21), v2(0.072, 1.245), v2(0, 1.245),
], 64), wood, model);

// --- Torso de tela ---
// Perfil, radio, pecho y superficie vienen de form.js
const seamPoint = (phi, y, lift) => {
  const p = surfacePoint(phi, y, lift);
  return new THREE.Vector3(p.x, p.y, p.z);
};

const torsoGeo = lathe(TORSO_PROFILE.map(([r, y]) => v2(r, y)), 128);
{
  const p = torsoGeo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    let z = p.getZ(i) * DEPTH;
    if (z > 0) z += bustOffset(x, y);
    p.setZ(i, z);
  }
  smoothSeam(torsoGeo);
}
addMesh(torsoGeo, fabric, model);

// --- Costuras ---
function seamTube(points, closed = false, radius = 0.0032) {
  const curve = new THREE.CatmullRomCurve3(points, closed);
  const geo = new THREE.TubeGeometry(curve, points.length * 3, radius, 6, closed);
  const mesh = new THREE.Mesh(geo, seamMat);
  mesh.castShadow = false;
  model.add(mesh);
}

function verticalSeam(phiFn, yStart, yEnd, steps = 60) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const y = yStart + ((yEnd - yStart) * i) / steps;
    pts.push(seamPoint(phiFn(y), y));
  }
  seamTube(pts);
}

function ringSeam(y, lift = 0.004) {
  const pts = [];
  for (let i = 0; i < 96; i++) pts.push(seamPoint((i / 96) * Math.PI * 2, y, lift));
  seamTube(pts, true);
}

// Centro delantero y trasero
verticalSeam(() => 0, 1.25, 2.355);
verticalSeam(() => Math.PI, 1.25, 2.355);
// Costados
verticalSeam(() => Math.PI / 2, 1.25, 2.22);
verticalSeam(() => -Math.PI / 2, 1.25, 2.22);

// Costuras princesa (siguen el pecho y la cintura)
const princessX = (y) => {
  if (y < 1.79) return 0.155 - ((y - 1.25) / 0.54) * 0.045;   // cadera → cintura
  if (y < 1.99) return 0.11 + ((y - 1.79) / 0.2) * 0.02;      // cintura → pecho
  return 0.13 + ((y - 1.99) / 0.23) * 0.07;                   // pecho → sisa
};
[1, -1].forEach((side) => {
  verticalSeam((y) => side * Math.asin(Math.min(0.98, princessX(y) / radiusAt(y))), 1.25, 2.22);
  verticalSeam((y) => side * (Math.PI - Math.asin(Math.min(0.98, princessX(y) / radiusAt(y)))), 1.25, 2.22);
});

// Cuello y bajo
ringSeam(2.36, 0.02);
ringSeam(1.247, 0.006);

// --- Tapa del cuello y pomo ---
addMesh(lathe([
  v2(0, 2.495), v2(0.146, 2.495), v2(0.159, 2.506), v2(0.161, 2.52),
  v2(0.153, 2.535), v2(0.112, 2.546), v2(0.062, 2.556), v2(0.046, 2.572),
  v2(0.05, 2.605), v2(0.058, 2.62), v2(0.046, 2.644), v2(0.035, 2.66), v2(0, 2.66),
], 64), wood, model);

const knob = addMesh(new THREE.SphereGeometry(0.077, 48, 32), wood, model);
knob.position.y = 2.725;
knob.scale.y = 0.96;

const MODEL_TOP = 2.81;
const MODEL_WIDTH = 0.78 * 0.86;

// --- Suelo: solo recibe sombras ---
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(12, 12),
  new THREE.ShadowMaterial({ opacity: 0.07 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const blob = new THREE.Mesh(
  new THREE.PlaneGeometry(1.25, 0.95),
  new THREE.MeshBasicMaterial({ map: contactShadow, transparent: true, depthWrite: false, opacity: 0.55 })
);
blob.rotation.x = -Math.PI / 2;
blob.position.set(0.05, 0.002, -0.02);
scene.add(blob);

/* =========================================================
   Encuadre
   El maniquí se centra en una "región" de la pantalla. Con un proyecto
   abierto la región se reduce: a la izquierda en escritorio (ficha a la
   derecha) o arriba en móvil (ficha como hoja inferior).
   ========================================================= */
const panel = document.getElementById('projectPanel');
const carouselUi = document.getElementById('carouselUi');
const isCompact = () => stage.clientWidth < 820;

let viewW = 0;
let viewH = 0;

function resize() {
  viewW = stage.clientWidth;
  viewH = stage.clientHeight;
  renderer.setSize(viewW, viewH, false);
  camera.aspect = viewW / viewH;
}

function regionFor(open) {
  const top = header.offsetHeight;
  if (!open) return { x0: 0, x1: viewW, y0: top, y1: viewH - 104 };
  if (isCompact()) {
    return { x0: 0, x1: viewW, y0: top - 8, y1: viewH - panel.offsetHeight - 80 };
  }
  const right = parseFloat(getComputedStyle(panel).right) || 0;
  return { x0: 0, x1: viewW - panel.offsetWidth - right, y0: top, y1: viewH - 72 };
}

function layoutCamera(t) {
  const a = regionFor(false);
  const b = regionFor(true);
  const r = {
    x0: a.x0 + (b.x0 - a.x0) * t,
    x1: a.x1 + (b.x1 - a.x1) * t,
    y0: a.y0 + (b.y0 - a.y0) * t,
    y1: a.y1 + (b.y1 - a.y1) * t,
  };
  const rw = Math.max(120, r.x1 - r.x0);
  const rh = Math.max(160, r.y1 - r.y0);

  const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const byHeight = (MODEL_TOP * viewH) / (0.86 * rh);
  const byWidth = (MODEL_WIDTH * viewH) / (0.62 * rw);
  const dist = Math.max(byHeight, byWidth) / (2 * tanHalf) / debug.zoom;

  const centerY = debug.cy ?? MODEL_TOP / 2;
  camera.position.set(0, centerY + 0.2, dist);
  camera.lookAt(0, centerY, 0);

  // desplaza la imagen para centrarla en la región
  const cx = (r.x0 + r.x1) / 2;
  const cy = (r.y0 + r.y1) / 2;
  camera.setViewOffset(viewW, viewH, -(cx - viewW / 2), -(cy - viewH / 2), viewW, viewH);
  camera.updateProjectionMatrix();

  // los puntos siguen al maniquí
  carouselUi.style.left = `${cx}px`;
  carouselUi.style.bottom = isCompact() && t > 0 ? `${26 + (panel.offsetHeight + 4) * t}px` : '';
}

window.addEventListener('resize', resize);
resize();

/* =========================================================
   Prendas de cada proyecto (se crean una vez y se ocultan)
   ========================================================= */
const garments = projects.map((p) => {
  if (!p.create) return { setReveal() {}, group: null };
  const g = p.create({ renderer });
  model.add(g.group);
  return g;
});

// índice 0 = maniquí desnudo; índice n = projects[n - 1]
const STATES = projects.length + 1;
const garmentFor = (index) => (index > 0 ? garments[index - 1] : null);

/* =========================================================
   Carrusel: arrastrar gira el maniquí; cada vuelta = un proyecto
   ========================================================= */
const params = new URLSearchParams(location.search);
const startSlug = params.get('project');
let index = Math.max(0, projects.findIndex((p) => p.slug === startSlug) + 1);

let theta = 0;          // giro respecto a la posición de reposo
let pending = null;     // índice hacia el que se está girando
let anim = null;        // animación en curso
let layoutT = 0;        // 0 = maniquí centrado, 1 = ficha abierta
let layoutTarget = 0;
let introOffset = reduceMotion ? 0 : -0.3;
let introStart = Infinity; // empieza cuando la presentación deja paso al render
const introInner = document.getElementById('introInner');
const INTRO_MS = 2000;      // giro de entrada del maniquí

const drag = { id: null, startX: 0, startY: 0, startT: 0, lastX: 0, lastT: 0, velocity: 0, moved: 0 };

const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const rubber = (x) => Math.sign(x) * EDGE_LIMIT * (1 - Math.exp(-Math.abs(x) / EDGE_LIMIT));

// girar a la izquierda (theta < 0) avanza, como pasar página en el móvil
const targetFromTheta = (t) => {
  const next = index + (t < 0 ? 1 : -1);
  return next >= 0 && next < STATES ? next : null;
};

function applyReveals() {
  const p = Math.min(1, Math.abs(theta) / (Math.PI * 2));
  garments.forEach((g) => g.setReveal(0));
  const current = garmentFor(index);
  if (pending === null) {
    if (current) current.setReveal(1);
    return;
  }
  if (current) current.setReveal(1 - smoothstep(0.1, 0.48, p));
  const next = garmentFor(pending);
  if (next) next.setReveal(smoothstep(0.52, 0.9, p));
}

function radPerPx() {
  return (Math.PI * 2) / (TURN_WIDTH * Math.min(1000, Math.max(320, stage.clientWidth)));
}

function animateTo(to, duration, onDone) {
  anim = { from: theta, to, start: performance.now(), duration, onDone };
}

function commit(target) {
  const dir = target > index ? -1 : 1;
  pending = target;
  showPanel(target);
  const remaining = 1 - Math.min(1, Math.abs(theta) / (Math.PI * 2));
  animateTo(dir * Math.PI * 2, 260 + 620 * remaining, () => {
    index = target;
    pending = null;
    theta = 0;
    updateUi();
  });
}

function cancel() {
  animateTo(0, 420, () => { pending = null; });
  showPanel(index);
}

// Navegación por botones, teclado o puntos
function goTo(target) {
  if (anim || drag.id !== null || target === index || target < 0 || target >= STATES) return;
  introOffset = 0;
  commit(target);
}

/* ---------- Puntero ---------- */
stage.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || drag.id !== null || anim) return;
  drag.id = e.pointerId;
  drag.startX = drag.lastX = e.clientX;
  drag.startY = e.clientY;
  drag.startT = drag.lastT = performance.now();
  drag.velocity = 0;
  drag.moved = 0;
  try { stage.setPointerCapture(e.pointerId); } catch (_) { /* puntero sintético */ }
  stage.classList.add('is-dragging');
});

stage.addEventListener('pointermove', (e) => {
  if (e.pointerId !== drag.id) return;
  const now = performance.now();
  const dx = e.clientX - drag.lastX;
  const dt = Math.max(1, now - drag.lastT) / 1000;
  drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY));
  if (drag.moved < TAP_MAX_MOVE) return;

  introOffset = 0;
  const raw = (e.clientX - drag.startX) * radPerPx();
  const target = targetFromTheta(raw);
  if (target === null) {
    pending = null;
    theta = rubber(raw);
  } else {
    pending = target;
    theta = Math.max(-Math.PI * 2, Math.min(Math.PI * 2, raw));
  }
  drag.velocity = drag.velocity * 0.6 + ((dx * radPerPx()) / dt) * 0.4;
  drag.lastX = e.clientX;
  drag.lastT = now;
});

function endDrag(e) {
  if (e.pointerId !== drag.id) return;
  try { if (stage.hasPointerCapture(drag.id)) stage.releasePointerCapture(drag.id); } catch (_) { /* nada */ }
  drag.id = null;
  stage.classList.remove('is-dragging');

  // Un toque sobre la prenda abre el proyecto
  if (drag.moved < TAP_MAX_MOVE && e.type === 'pointerup') {
    if (index > 0 && hitsModel(e.clientX, e.clientY)) location.href = projects[index - 1].url;
    return;
  }

  const p = Math.abs(theta) / (Math.PI * 2);
  const stale = performance.now() - drag.lastT > 90;
  const flick = !stale && Math.abs(drag.velocity) > FLICK_SPEED && Math.sign(drag.velocity) === Math.sign(theta);
  if (pending !== null && (p > COMMIT_AT || (flick && p > 0.03))) commit(pending);
  else cancel();
}

stage.addEventListener('pointerup', endDrag);
stage.addEventListener('pointercancel', endDrag);
stage.addEventListener('contextmenu', (e) => e.preventDefault());

const raycaster = new THREE.Raycaster();
function hitsModel(x, y) {
  const rect = canvas.getBoundingClientRect();
  const ndc = new THREE.Vector2(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  return raycaster.intersectObject(model, true).length > 0;
}

// Teclado: flechas
stage.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') { e.preventDefault(); goTo(index + 1); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(index - 1); }
  if (e.key === 'Enter' && index > 0) location.href = projects[index - 1].url;
});

/* =========================================================
   Interfaz: puntos y título del proyecto
   ========================================================= */
const dots = [];
for (let i = 0; i < STATES; i++) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'dot';
  b.setAttribute('aria-label', i === 0 ? 'Dress form' : `Project ${projects[i - 1].number}: ${projects[i - 1].title}`);
  b.addEventListener('click', () => goTo(i));
  dotsEl.appendChild(b);
  dots.push(b);
}

function updateUi() {
  dots.forEach((d, i) => d.setAttribute('aria-current', i === index ? 'true' : 'false'));
  labelEl.classList.toggle('is-hidden', index > 0);

  // la URL refleja el proyecto visible (para volver desde su página)
  const url = index === 0 ? location.pathname : `${location.pathname}?project=${projects[index - 1].slug}`;
  history.replaceState(null, '', url);
  stage.setAttribute('aria-label',
    index === 0
      ? '3D dress form. Drag horizontally or use the arrow keys to browse projects.'
      : `3D dress form wearing ${projects[index - 1].title}. Drag or use the arrow keys to browse; press Enter to open the project.`);
}

/* ---------- Ficha del proyecto ---------- */
let panelFor = 0;
let panelToken = 0;

function panelHtml(p) {
  return sheetHtml(p, { root: '', url: p.url, compact: isCompact() });
}

function showPanel(target) {
  layoutTarget = target > 0 ? 1 : 0;
  labelEl.classList.toggle('is-hidden', target > 0);
  noteEl.classList.toggle('is-visible', target > 0);
  if (target === panelFor) return;
  const open = target > 0;
  const token = ++panelToken;
  const swap = async () => {
    if (open) {
      panel.innerHTML = panelHtml(projects[target - 1]);
      // espera a que la foto esté lista y a que el navegador pinte el estado
      // cerrado; si no, los elementos nuevos aparecen sin animación
      const img = panel.querySelector('.sheet-photo img');
      if (img) {
        img.loading = 'eager';
        await Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 400))]);
      }
      void panel.offsetWidth;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    }
    if (token !== panelToken) return; // otra petición más reciente manda
    panel.classList.toggle('is-open', open);
    panel.setAttribute('aria-hidden', open ? 'false' : 'true');
    panel.inert = !open;
  };
  // si ya había otra ficha abierta, se funde antes de cambiar el contenido
  if (panelFor > 0 && open) {
    panel.classList.remove('is-open');
    setTimeout(swap, 260);
  } else {
    swap();
  }
  panelFor = target;
}

if (index > 0) {
  showPanel(index);
  layoutT = 1;
}
updateUi();

/* =========================================================
   Bucle de render
   ========================================================= */
const clock = new THREE.Clock();

function tick() {
  const now = performance.now();

  if (introOffset !== 0) {
    const t = Math.min(1, Math.max(0, (now - introStart) / INTRO_MS));
    const k = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; // easeInOutCubic
    introOffset = -0.3 * (1 - k);
    if (t >= 1) introOffset = 0;
  }

  if (anim) {
    const t = Math.min(1, (now - anim.start) / anim.duration);
    theta = anim.from + (anim.to - anim.from) * easeOutCubic(t);
    if (t >= 1) {
      const done = anim.onDone;
      anim = null;
      if (done) done();
    }
  }

  // desplazamiento suave hacia la posición con o sin ficha
  const dt = Math.min(clock.getDelta(), 0.05);
  layoutT += (layoutTarget - layoutT) * (reduceMotion ? 1 : 1 - Math.exp(-dt * 4));
  if (Math.abs(layoutTarget - layoutT) < 0.0005) layoutT = layoutTarget;
  const eased = layoutT * layoutT * (3 - 2 * layoutT);
  layoutCamera(eased);
  introInner.style.setProperty('--out', eased.toFixed(4));
  // logo del header: aparece cuando el nombre ya ha salido de la landing
  const logoT = isCompact() ? (introDone ? 1 : 0) : Math.min(1, Math.max(0, (eased - 0.55) / 0.45));
  document.body.style.setProperty('--logo', logoT.toFixed(3));

  applyReveals();
  // prendas con animación propia (p. ej. el origami que se pliega)
  for (const g of garments) if (g.update) g.update(now);
  model.rotation.y = theta + introOffset + debug.angle;

  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

renderer.compile(scene, camera);

// Secuencia de entrada (referencia Figma «Anim», sin solapes):
// fuentes listas → nombre y texto centrados (0,7 s) → pausa de lectura →
// el bloque se desliza a la izquierda (0,8 s) → entra el render cuando el
// centro ya está libre → baja el header → aviso de swipe → puntos.
// Con un proyecto en la URL o movimiento reducido se va directo al render.
let introDone = false;
const INTRO_HOLD = 2100;      // ms desde que empieza a aparecer el texto hasta que se desplaza

function startRender() {
  canvas.classList.add('is-ready');
  document.body.classList.add('is-rendered', 'is-entering');
  introStart = performance.now() + 150;
  introDone = true;
  setTimeout(() => document.body.classList.remove('is-entering'), 1800);
}

function whenIntroStarted(cb) {
  if (window.__introAt !== undefined) return cb(window.__introAt);
  const id = setInterval(() => {
    if (window.__introAt !== undefined) { clearInterval(id); cb(window.__introAt); }
  }, 50);
}

function runIntro() {
  whenIntroStarted((at) => {
    const wait = Math.max(250, at + INTRO_HOLD - performance.now());
    setTimeout(() => {
      document.body.classList.remove('is-intro');
      // escritorio: el render entra cuando el texto ha dejado libre el centro;
      // móvil: cuando el texto ya se ha desvanecido
      setTimeout(startRender, isCompact() ? 480 : 300);
    }, wait);
  });
}

if (index > 0 || reduceMotion) {
  document.documentElement.classList.add('skip-intro');
  document.body.classList.remove('is-intro');
  startRender();
  if (index > 0) introStart = performance.now() - INTRO_MS;
} else {
  runIntro();
}
tick();
