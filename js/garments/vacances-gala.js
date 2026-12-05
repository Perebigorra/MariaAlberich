import * as THREE from 'three';
import {
  TAU, makeCanvas, toTexture, mapper, createSurface, lerpTable,
  applyDissolve, createDissolveUniforms,
} from './shared.js';

/* =========================================================
   Proyecto 02 · Vacances al Mar — Look 9 (vestido de gala)
   Basado en la portada de la memoria, la foto y la ilustración final:
   - Hinchable largo de PVC charol con estampado de vestido de gala
     amarillo con brillantes, cintura marcada y escote cruzado
   - Collar de diamantes y piel ilustrada en el escote
   - Rosa hinchable dorada en la cadera
   - Cola hinchable que se arrastra por el suelo, con un lazo al final
   - Tira lateral blanca con botones a presión
   ========================================================= */

const Y0 = 0.06;
const Y1 = 2.38;
const DEPTH = 0.72;

// silueta: hombros redondeados, cuerpo recto y bajo algo más ancho
const OUTLINE = [
  [2.38, 0.17], [2.36, 0.27], [2.33, 0.4], [2.28, 0.48], [2.2, 0.5],
  [2.0, 0.48], [1.7, 0.47], [1.3, 0.46], [0.8, 0.47], [0.3, 0.5], [0.1, 0.5], [0.06, 0.46],
];

const ARM_Y = 2.1;
const ARM_H = 0.12;
const ARM_W = 0.3;

function bodyRadius(phi, y) {
  const base = lerpTable(OUTLINE, y);
  const side = Math.exp(-Math.pow((Math.abs(phi) - Math.PI / 2) / 0.08, 2));
  const puff = 0.008 * Math.sin(phi * 5 + y * 7) * Math.sin(Math.PI * (y - Y0) / (Y1 - Y0));
  return base * (1 - 0.05 * side) + puff;
}

/* ---------- Estampado ---------- */
const LIME = '#e6ea3a';
const LEMON = '#f6f19a';
const SKIN = '#f3d9c9';
const INK = '#2a2a1a';

function speckle(ctx, x, y, w, h, density = 0.0016) {
  const n = Math.round(w * h * density);
  for (let i = 0; i < n; i++) {
    const px = x + Math.random() * w;
    const py = y + Math.random() * h;
    const r = 1.5 + Math.random() * 3.5;
    ctx.fillStyle = Math.random() < 0.8 ? 'rgba(255,255,255,0.85)' : 'rgba(170,190,40,0.6)';
    ctx.beginPath();
    ctx.ellipse(px, py, r, r * (0.6 + Math.random() * 0.6), Math.random() * 3, 0, TAU);
    ctx.fill();
  }
}

function paintDress() {
  const W = 2048;
  const H = 2048;
  const m = mapper(W, H, Y0, Y1);
  const P = (phi, y) => [m.px(phi), m.py(y)];
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');

  // falda con brillantes
  ctx.fillStyle = LIME;
  ctx.fillRect(0, 0, W, H);
  speckle(ctx, 0, m.py(1.72), W, H - m.py(1.72));

  // corpiño: degradado amarillo claro
  const g = ctx.createLinearGradient(0, m.py(2.15), 0, m.py(1.62));
  g.addColorStop(0, '#f2ee6a');
  g.addColorStop(1, '#fbf8cf');
  ctx.fillStyle = g;
  ctx.fillRect(0, m.py(2.2), W, m.py(1.62) - m.py(2.2));
  // pico del corpiño delante
  ctx.beginPath();
  ctx.moveTo(...P(-0.9, 1.72));
  ctx.quadraticCurveTo(...P(0, 1.5), ...P(0.9, 1.72));
  ctx.lineTo(...P(0.9, 1.75));
  ctx.lineTo(...P(-0.9, 1.75));
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(...P(-0.9, 1.72));
  ctx.quadraticCurveTo(...P(0, 1.5), ...P(0.9, 1.72));
  ctx.stroke();

  // cinturilla
  ctx.fillStyle = '#e9e06a';
  ctx.fillRect(0, m.py(1.9), W, m.py(1.83) - m.py(1.9));
  ctx.lineWidth = 3;
  [1.9, 1.83].forEach((y) => {
    ctx.beginPath();
    ctx.moveTo(0, m.py(y));
    ctx.lineTo(W, m.py(y));
    ctx.stroke();
  });

  // piel del escote y la espalda (ilustrada en el PVC)
  ctx.fillStyle = SKIN;
  ctx.beginPath();
  ctx.moveTo(...P(-Math.PI, 2.38));
  ctx.lineTo(...P(Math.PI, 2.38));
  ctx.lineTo(...P(Math.PI, 2.02));
  // espalda al aire más baja
  for (let i = 0; i <= 80; i++) {
    const phi = Math.PI - (TAU * i) / 80;
    const a = Math.abs(phi);
    const front = a < Math.PI / 2;
    const y = front ? 2.1 + 0.12 * Math.pow(Math.sin(phi * 1.2), 2) - 0.12 * Math.exp(-Math.pow(phi / 0.25, 2)) : 2.02 + 0.06 * Math.cos(a * 2);
    ctx.lineTo(...P(phi, y));
  }
  ctx.closePath();
  ctx.fill();

  // tirantes cruzados de brillantes
  ctx.lineWidth = 34;
  ctx.strokeStyle = '#efe86a';
  [[-0.35, 2.38, 0.08, 2.0], [0.35, 2.38, -0.08, 2.0], [Math.PI - 0.5, 2.38, Math.PI - 1.1, 2.0], [-Math.PI + 0.5, 2.38, -Math.PI + 1.1, 2.0]].forEach(([a, b, c2, d]) => {
    ctx.beginPath();
    ctx.moveTo(...P(a, b));
    ctx.lineTo(...P(c2, d));
    ctx.stroke();
  });
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  [[-0.35, 2.38, 0.08, 2.0], [0.35, 2.38, -0.08, 2.0]].forEach(([a, b, c2, d]) => {
    [-15, 15].forEach((off) => {
      ctx.beginPath();
      ctx.moveTo(m.px(a) + off, m.py(b));
      ctx.lineTo(m.px(c2) + off, m.py(d));
      ctx.stroke();
    });
  });

  // collar de diamantes
  ctx.fillStyle = '#e8f4f8';
  ctx.strokeStyle = '#7fb3c8';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 22; i++) {
    const phi = -0.42 + (0.84 * i) / 22;
    const y = 2.33 - 0.05 * Math.cos((phi / 0.42) * (Math.PI / 2));
    ctx.beginPath();
    ctx.arc(...P(phi, y), 7, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(...P(0, 2.27));
  ctx.lineTo(...P(0.03, 2.24));
  ctx.lineTo(...P(0, 2.2));
  ctx.lineTo(...P(-0.03, 2.24));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // trazos de pliegues de la falda
  ctx.strokeStyle = INK;
  for (let i = 0; i < 60; i++) {
    const phi = -Math.PI + Math.random() * TAU;
    const y = 0.15 + Math.random() * 1.5;
    const len = 0.15 + Math.random() * 0.45;
    ctx.lineWidth = 2 + Math.random() * 2.5;
    ctx.beginPath();
    ctx.moveTo(...P(phi, Math.min(1.82, y + len)));
    ctx.lineTo(...P(phi + (Math.random() - 0.5) * 0.04, y));
    ctx.stroke();
  }
  // destellos
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 26; i++) {
    const [x, y] = P(-Math.PI + Math.random() * TAU, 0.2 + Math.random() * 1.5);
    ctx.beginPath();
    ctx.moveTo(x, y - 14); ctx.lineTo(x + 3, y - 3); ctx.lineTo(x + 14, y); ctx.lineTo(x + 3, y + 3);
    ctx.lineTo(x, y + 14); ctx.lineTo(x - 3, y + 3); ctx.lineTo(x - 14, y); ctx.lineTo(x - 3, y - 3);
    ctx.closePath();
    ctx.fill();
  }

  // tira lateral blanca con botones a presión (costado izquierdo)
  const sx = m.px(-Math.PI / 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(sx - 18, m.py(ARM_Y - ARM_H), 36, m.py(Y0) - m.py(ARM_Y - ARM_H));
  ctx.strokeStyle = '#c9c9c9';
  ctx.lineWidth = 2;
  for (let y = 0.2; y < ARM_Y - ARM_H - 0.04; y += 0.09) {
    ctx.beginPath();
    ctx.arc(sx, m.py(y), 9, 0, TAU);
    ctx.stroke();
  }

  // máscara: sisas
  const mask = makeCanvas(512, 512);
  const k = mask.getContext('2d');
  k.fillStyle = '#fff';
  k.fillRect(0, 0, 512, 512);
  k.fillStyle = '#000';
  [-1, 1].forEach((s) => {
    k.beginPath();
    k.ellipse((0.5 + (s * Math.PI / 2) / TAU) * 512, (1 - (ARM_Y - Y0) / (Y1 - Y0)) * 512, (ARM_W / TAU) * 512, (ARM_H / (Y1 - Y0)) * 512, 0, 0, TAU);
    k.fill();
  });

  return { color: c, mask };
}

/* ---------- Rosa ---------- */
function paintRose() {
  const S = 512;
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#d9c46a';
  ctx.fillRect(0, 0, S, S);
  ctx.translate(S / 2, S / 2);
  ctx.strokeStyle = '#6f5a1c';
  ctx.lineCap = 'round';
  for (let ring = 0; ring < 6; ring++) {
    const r = 220 - ring * 34;
    const petals = 7 - Math.floor(ring / 2);
    ctx.fillStyle = ring % 2 ? '#e8d47c' : '#cfb85a';
    for (let p = 0; p < petals; p++) {
      const a = (p / petals) * TAU + ring * 0.7;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.35, Math.sin(a) * r * 0.35, r * 0.62, a - 1.1, a + 1.1);
      ctx.lineWidth = 6;
      ctx.stroke();
    }
  }
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 1.6);
  ctx.lineWidth = 7;
  ctx.stroke();
  return c;
}

/* ---------- Cola con lazo ---------- */
const TRAIN_W = 0.62;
const TRAIN_L = 1.15;

function paintTrain() {
  const W = 512;
  const H = 1024;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  ctx.fillStyle = LIME;
  ctx.fillRect(0, 0, W, H);
  speckle(ctx, 0, 0, W, H, 0.004);
  ctx.strokeStyle = INK;
  for (let i = 0; i < 14; i++) {
    const x = 30 + Math.random() * (W - 60);
    ctx.lineWidth = 2 + Math.random() * 2;
    ctx.beginPath();
    ctx.moveTo(x, Math.random() * 200);
    ctx.lineTo(x + (Math.random() - 0.5) * 30, 300 + Math.random() * 500);
    ctx.stroke();
  }
  // lazo al final
  ctx.save();
  ctx.translate(W / 2, H - 170);
  ctx.fillStyle = '#e3d36a';
  ctx.strokeStyle = '#5b4d14';
  ctx.lineWidth = 6;
  [-1, 1].forEach((s) => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(s * 120, -120, s * 230, -40, s * 190, 50);
    ctx.bezierCurveTo(s * 150, 110, s * 60, 40, 0, 0);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s * 10, 10);
    ctx.quadraticCurveTo(s * 60, 120, s * 110, 160);
    ctx.lineTo(s * 70, 165);
    ctx.quadraticCurveTo(s * 30, 100, 0, 20);
    ctx.fill();
    ctx.stroke();
  });
  ctx.beginPath();
  ctx.ellipse(0, 5, 30, 26, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  return c;
}

function trainGeometry() {
  // tira hinchable que sale de la espalda y se apoya en el suelo
  const segX = 24;
  const segZ = 60;
  const pos = [];
  const uv = [];
  const idx = [];
  for (let j = 0; j <= segZ; j++) {
    const t = j / segZ;
    // perfil: baja desde la espalda (y 0.3) hasta el suelo y se extiende detrás
    const z = -0.34 - t * TRAIN_L;
    const lift = Math.max(0, 0.3 * Math.pow(1 - t / 0.22, 2)) * (t < 0.22 ? 1 : 0);
    const width = TRAIN_W * (0.7 + 0.3 * Math.min(1, t * 3)) * (t > 0.9 ? 1 - (t - 0.9) * 2.5 : 1);
    for (let i = 0; i <= segX; i++) {
      const s = i / segX;
      const x = (s - 0.5) * width;
      const puff = 0.06 * Math.sin(Math.PI * s) * Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.02));
      pos.push(x, 0.012 + lift + puff, z);
      uv.push(s, 1 - t);
    }
  }
  const row = segX + 1;
  for (let j = 0; j < segZ; j++) {
    for (let i = 0; i < segX; i++) {
      const a = j * row + i;
      idx.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/* ---------- Ensamblado ---------- */
function pvc({ map, alphaMap }) {
  return new THREE.MeshPhysicalMaterial({
    map,
    alphaMap: alphaMap || null,
    alphaTest: alphaMap ? 0.5 : 0,
    roughness: 0.22,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    envMapIntensity: 0.85,
    side: THREE.DoubleSide,
  });
}

export function createVacancesGala({ renderer }) {
  const group = new THREE.Group();
  const uniforms = createDissolveUniforms();

  const dress = paintDress();
  const dressMat = pvc({
    map: toTexture(dress.color, { srgb: true, renderer }),
    alphaMap: toTexture(dress.mask, { renderer }),
  });
  applyDissolve(dressMat, uniforms);
  group.add(new THREE.Mesh(
    createSurface({ y0: Y0, y1: Y1, segU: 200, segV: 180, radius: bodyRadius, depth: () => DEPTH, bust: false }),
    dressMat
  ));

  // rosa hinchable en la cadera izquierda
  const roseTex = toTexture(paintRose(), { srgb: true, renderer });
  roseTex.wrapT = THREE.RepeatWrapping;
  const roseMat = pvc({ map: roseTex });
  applyDissolve(roseMat, uniforms);
  const rose = new THREE.Mesh(new THREE.SphereGeometry(0.16, 40, 24), roseMat);
  rose.scale.set(1, 1, 0.42);
  const phiR = -0.62;
  const rR = lerpTable(OUTLINE, 1.66) + 0.04;
  rose.position.set(Math.sin(phiR) * rR, 1.66, Math.cos(phiR) * rR * DEPTH);
  rose.rotation.y = phiR;
  group.add(rose);

  // cola
  const trainMat = pvc({ map: toTexture(paintTrain(), { srgb: true, renderer }) });
  trainMat.map.wrapS = THREE.ClampToEdgeWrapping;
  applyDissolve(trainMat, uniforms);
  group.add(new THREE.Mesh(trainGeometry(), trainMat));

  group.visible = false;
  return {
    group,
    setReveal(v) {
      uniforms.uReveal.value = v <= 0 ? -0.05 : v * 1.06 - 0.03;
      group.visible = v > 0.001;
    },
  };
}
