import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/* =========================================================
   Ajustes
   ========================================================= */
const HOLD_MS = 280;          // duración de la pulsación larga
const MOVE_TOLERANCE = 10;    // px que se puede mover el dedo antes de activar
const ROT_PER_PX = 0.011;     // radianes por píxel de arrastre
const INERTIA_DAMPING = 3.2;  // cuanto mayor, antes frena
const DEPTH = 0.72;           // el busto es más ancho que profundo

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const stage = document.getElementById('stage');
const canvas = document.getElementById('scene');
const holdRing = document.getElementById('holdRing');
const hint = document.getElementById('hint');
const header = document.querySelector('.site-header');

/* =========================================================
   Renderer, escena y cámara
   ========================================================= */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
} catch (err) {
  document.getElementById('fallback').hidden = false;
  hint.hidden = true;
  throw err;
}

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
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

// Suaviza las normales en la costura donde el torno cierra el círculo
function smoothSeam(geometry) {
  geometry.computeVertexNormals();
  const pos = geometry.attributes.position;
  const nor = geometry.attributes.normal;
  const groups = new Map();
  for (let i = 0; i < pos.count; i++) {
    const k = `${pos.getX(i).toFixed(4)}|${pos.getY(i).toFixed(4)}|${pos.getZ(i).toFixed(4)}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(i);
  }
  const n = new THREE.Vector3();
  for (const idx of groups.values()) {
    if (idx.length < 2) continue;
    n.set(0, 0, 0);
    idx.forEach((i) => n.add(new THREE.Vector3(nor.getX(i), nor.getY(i), nor.getZ(i))));
    n.normalize();
    idx.forEach((i) => nor.setXYZ(i, n.x, n.y, n.z));
  }
  nor.needsUpdate = true;
}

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
const torsoProfile = [
  [0.000, 1.240], [0.378, 1.240], [0.390, 1.254], [0.391, 1.330],
  [0.380, 1.450], [0.352, 1.575], [0.308, 1.690], [0.276, 1.780],
  [0.280, 1.860], [0.300, 1.960], [0.315, 2.040], [0.326, 2.120],
  [0.332, 2.170], [0.326, 2.225], [0.302, 2.268], [0.255, 2.302],
  [0.198, 2.330], [0.160, 2.348], [0.148, 2.362], [0.142, 2.440],
  [0.137, 2.490], [0.130, 2.500], [0.000, 2.500],
];

// Radio del torso a una altura dada (interpolación lineal del perfil)
function radiusAt(y) {
  for (let i = 1; i < torsoProfile.length - 1; i++) {
    const [r0, y0] = torsoProfile[i];
    const [r1, y1] = torsoProfile[i + 1];
    if (y >= y0 && y <= y1) return r0 + ((y - y0) / (y1 - y0)) * (r1 - r0);
  }
  return 0;
}

// Volumen del pecho en la parte delantera
function bustOffset(x, y) {
  const vy = Math.exp(-Math.pow((y - 1.98) / 0.1, 2));
  const vx = Math.exp(-Math.pow((Math.abs(x) - 0.13) / 0.085, 2));
  return 0.04 * vy * vx;
}

// Punto sobre la superficie del torso (phi = 0 es el frente)
function surfacePoint(phi, y, lift = 0.004) {
  const r = radiusAt(y) * (1 + lift);
  const x = Math.sin(phi) * r;
  let z = Math.cos(phi) * r * DEPTH;
  if (z > 0) z += bustOffset(x, y);
  return new THREE.Vector3(x, y, z);
}

const torsoGeo = lathe(torsoProfile.map(([r, y]) => v2(r, y)), 128);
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
    pts.push(surfacePoint(phiFn(y), y));
  }
  seamTube(pts);
}

function ringSeam(y, lift = 0.004) {
  const pts = [];
  for (let i = 0; i < 96; i++) pts.push(surfacePoint((i / 96) * Math.PI * 2, y, lift));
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
const MODEL_WIDTH = 0.78;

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
   Encuadre: el maniquí ocupa el espacio bajo el header
   ========================================================= */
function frame() {
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;

  const headerH = header.offsetHeight;
  const bottomGap = 72;
  const avail = Math.max(200, h - headerH - bottomGap);

  const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const byHeight = (MODEL_TOP * h) / (0.86 * avail);
  const byWidth = MODEL_WIDTH / (0.62 * camera.aspect);
  const visibleH = Math.max(byHeight, byWidth);
  const dist = visibleH / (2 * tanHalf);

  const centerY = MODEL_TOP / 2;
  camera.position.set(0, centerY + 0.2, dist);
  camera.lookAt(0, centerY, 0);

  // Desplaza la imagen para centrarla en el hueco libre
  const shift = headerH + avail / 2 - h / 2;
  camera.setViewOffset(w, h, 0, -shift, w, h);
  camera.updateProjectionMatrix();
}

window.addEventListener('resize', frame);
frame();

/* =========================================================
   Interacción: pulsación larga + arrastre horizontal
   ========================================================= */
let targetRot = reduceMotion ? 0 : -0.9;
let shownRot = targetRot;
let velocity = 0;

const gesture = {
  id: null,
  armed: false,
  timer: 0,
  startX: 0,
  startY: 0,
  lastX: 0,
  lastT: 0,
  travelled: 0,
};

let introActive = !reduceMotion;
const introStart = performance.now() + 300;
const INTRO_MS = 1800;

function placeRing(x, y) {
  holdRing.style.left = `${x}px`;
  holdRing.style.top = `${y}px`;
}

function resetGesture() {
  clearTimeout(gesture.timer);
  try {
    if (gesture.id !== null && stage.hasPointerCapture(gesture.id)) stage.releasePointerCapture(gesture.id);
  } catch (_) { /* nada que liberar */ }
  gesture.id = null;
  gesture.armed = false;
  stage.classList.remove('is-armed');
  holdRing.classList.remove('is-holding', 'is-armed');
}

function arm() {
  gesture.armed = true;
  introActive = false;
  velocity = 0;
  stage.classList.add('is-armed');
  holdRing.classList.remove('is-holding');
  holdRing.classList.add('is-armed');
  if (navigator.vibrate) navigator.vibrate(8);
}

stage.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || gesture.id !== null) return;
  gesture.id = e.pointerId;
  gesture.startX = gesture.lastX = e.clientX;
  gesture.startY = e.clientY;
  gesture.lastT = performance.now();
  gesture.travelled = 0;
  try { stage.setPointerCapture(e.pointerId); } catch (_) { /* puntero sintético */ }

  placeRing(e.clientX, e.clientY);
  // reinicia la animación del anillo
  holdRing.classList.remove('is-holding');
  void holdRing.offsetWidth;
  holdRing.classList.add('is-holding');

  gesture.timer = setTimeout(arm, HOLD_MS);
});

stage.addEventListener('pointermove', (e) => {
  if (e.pointerId !== gesture.id) return;

  if (!gesture.armed) {
    const moved = Math.hypot(e.clientX - gesture.startX, e.clientY - gesture.startY);
    if (moved > MOVE_TOLERANCE) resetGesture();
    return;
  }

  const now = performance.now();
  const dx = e.clientX - gesture.lastX;
  const dt = Math.max(1, now - gesture.lastT) / 1000;

  targetRot += dx * ROT_PER_PX;
  const instant = (dx * ROT_PER_PX) / dt;
  velocity = velocity * 0.6 + instant * 0.4;

  gesture.travelled += Math.abs(dx);
  if (gesture.travelled > 30) hint.classList.add('is-hidden');

  gesture.lastX = e.clientX;
  gesture.lastT = now;
  placeRing(e.clientX, e.clientY);
});

function endGesture(e) {
  if (e.pointerId !== gesture.id) return;
  // si el dedo lleva quieto un rato, no hay inercia
  if (!gesture.armed || performance.now() - gesture.lastT > 90) velocity = 0;
  if (reduceMotion) velocity = 0;
  resetGesture();
}

stage.addEventListener('pointerup', endGesture);
stage.addEventListener('pointercancel', endGesture);
stage.addEventListener('contextmenu', (e) => e.preventDefault());

// Teclado (accesibilidad)
stage.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    introActive = false;
    velocity = 0;
    targetRot += (e.key === 'ArrowRight' ? 1 : -1) * 0.3;
    hint.classList.add('is-hidden');
  }
});

/* =========================================================
   Bucle de render
   ========================================================= */
const clock = new THREE.Clock();
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

function tick() {
  const dt = Math.min(clock.getDelta(), 0.05);

  if (introActive) {
    const t = Math.min(1, Math.max(0, (performance.now() - introStart) / INTRO_MS));
    targetRot = shownRot = -0.9 * (1 - easeOutCubic(t));
    if (t >= 1) introActive = false;
  } else if (!gesture.armed && Math.abs(velocity) > 0.001) {
    targetRot += velocity * dt;
    velocity *= Math.exp(-INERTIA_DAMPING * dt);
  }

  shownRot += (targetRot - shownRot) * Math.min(1, dt * 16);
  model.rotation.y = shownRot;

  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

renderer.compile(scene, camera);
canvas.classList.add('is-ready');
tick();
