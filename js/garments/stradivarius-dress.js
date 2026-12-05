import * as THREE from 'three';
import { radiusAt, bustOffset, surfacePoint, phiForX, DEPTH } from '../form.js';
import {
  TAU, makeCanvas, toTexture, createShell, mapper,
  applyDissolve, createDissolveUniforms,
} from './shared.js';

/* =========================================================
   Proyecto 01 · Stradivarius x RGB — Look 10
   Basado en la ficha técnica y las fotos:
   - Dos copas fruncidas separadas, con abertura en gota entre ellas
   - Un único tirante que se cruza delante, rodea el cuello,
     se cruza en la espalda y se ata con un lazo
   - Panel evasé que cuelga del centro del pecho, con 30 botones forrados
   - Aberturas laterales y espalda al aire hasta la cintura
   ========================================================= */

const GREEN = '#127540';
const GREEN_DARK = '#0b5a2f';

/* ---------- Materiales ---------- */
function solidMap() {
  const c = makeCanvas(4, 4);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, 4, 4);
  return new THREE.CanvasTexture(c);
}

function satin({ map, alphaMap, bumpMap, side = THREE.FrontSide, color = 0xffffff }) {
  return new THREE.MeshPhysicalMaterial({
    map,
    alphaMap: alphaMap || null,
    alphaTest: alphaMap ? 0.5 : 0,
    bumpMap: bumpMap || null,
    bumpScale: 3,
    color,
    roughness: 0.48,
    metalness: 0,
    envMapIntensity: 0.65,
    sheen: 0.4,
    sheenRoughness: 0.4,
    sheenColor: new THREE.Color(0x5cc48e),
    side,
  });
}

/* ---------- Copas fruncidas ---------- */
const C_Y0 = 1.87;
const C_Y1 = 2.1;
const CUP_BOTTOM_FRONT = 1.885;
const CUP_TOP_FRONT = 2.085;
const BACK_GAP = 0.11; // separación en el centro de la espalda (rad)

// borde interior de la gota entre copas
const keyholeX = (y) => 0.006 + 0.074 * Math.pow(Math.max(0, (y - CUP_BOTTOM_FRONT) / (CUP_TOP_FRONT - CUP_BOTTOM_FRONT)), 0.62);
const cupTop = (a) => CUP_TOP_FRONT - 0.045 * Math.min(1, a / Math.PI);       // a = |phi|
const cupBottom = (a) => CUP_BOTTOM_FRONT + 0.04 * Math.min(1, a / Math.PI);

function cupProfile(y) {
  const t = Math.min(1, Math.max(0, (y - 1.885) / 0.2));
  const puff = 0.022 * Math.pow(Math.sin(Math.PI * t), 0.8);
  return { r: radiusAt(y) + 0.014 + puff };
}

function paintCups() {
  const W = 2048;
  const H = 512;
  const m = mapper(W, H, C_Y0, C_Y1);

  const region = new Path2D();
  const gathers = [];
  [1, -1].forEach((side) => {
    const inner = [];
    for (let i = 0; i <= 30; i++) {
      const y = CUP_BOTTOM_FRONT + ((CUP_TOP_FRONT - CUP_BOTTOM_FRONT) * i) / 30;
      inner.push([phiForX(keyholeX(y), y), y]);
    }
    const a0 = inner[0][0];
    const a1 = Math.PI - BACK_GAP;
    const top = [];
    const bottom = [];
    for (let i = 0; i <= 60; i++) {
      const a = inner[inner.length - 1][0] + ((a1 - inner[inner.length - 1][0]) * i) / 60;
      top.push([a, cupTop(a)]);
    }
    for (let i = 60; i >= 0; i--) {
      const a = a0 + ((a1 - a0) * i) / 60;
      bottom.push([a, cupBottom(a)]);
    }
    const poly = [...inner, ...top, ...bottom].map(([a, y]) => [m.px(a * side), m.py(y)]);
    region.moveTo(poly[0][0], poly[0][1]);
    poly.forEach(([x, y]) => region.lineTo(x, y));
    region.closePath();

    // frunces: líneas que recorren la copa y se juntan en los extremos
    for (let k = 1; k < 8; k++) {
      const f = k / 8;
      const line = [];
      for (let i = 0; i <= 50; i++) {
        const u = i / 50;
        const a = a0 + (a1 - a0) * u;
        const pinch = Math.pow(Math.sin(Math.PI * u), 0.6);
        const yb = cupBottom(a);
        const yt = u < 0.08 ? CUP_TOP_FRONT : cupTop(a);
        const mid = (yb + yt) / 2;
        const y = mid + (yb + (yt - yb) * f - mid) * (0.35 + 0.65 * pinch) + 0.002 * Math.sin(u * 40 + k);
        line.push([m.px(a * side), m.py(y)]);
      }
      gathers.push(line);
    }
  });

  const paint = (base, dark, light, w) => {
    const c = makeCanvas(W, H);
    const ctx = c.getContext('2d');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.clip(region);
    gathers.forEach((l) => {
      [[dark, w, 0], [light, w * 0.7, -w * 0.9]].forEach(([col, lw, off]) => {
        ctx.beginPath();
        l.forEach(([x, y], i) => (i ? ctx.lineTo(x, y + off) : ctx.moveTo(x, y + off)));
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.stroke();
      });
    });
    ctx.restore();
    return c;
  };

  const mask = makeCanvas(W, H);
  const k = mask.getContext('2d');
  k.fillStyle = '#000';
  k.fillRect(0, 0, W, H);
  k.fillStyle = '#fff';
  k.fill(region);

  return {
    color: paint(GREEN, 'rgba(0,35,15,0.2)', 'rgba(200,255,220,0.08)', 6),
    bump: paint('#808080', '#4a4a4a', '#c4c4c4', 10),
    mask,
  };
}

/* ---------- Panel del vestido ---------- */
const D_Y0 = 0.98;
const D_Y1 = 1.9;
const PANEL_TOP = 1.886;
const PANEL_HALF = 0.17;  // ancho del frunce central (rad)

const aLine = (y) => 0.3 + (1.92 - y) * 0.18;
const bodyDepth = (y) => DEPTH + 0.08 * Math.min(1, Math.max(0, (1.4 - y) / 0.4));

// máximo suave: evita una arista (y una banda de luz) donde el vuelo toca la cadera
const softMax = (a, b, k = 0.04) => (a + b + Math.sqrt((a - b) * (a - b) + k * k)) / 2;

function bodyProfile(y) {
  const r = y >= 1.24 ? softMax(radiusAt(y) + 0.012, aLine(y)) : softMax(0.39, aLine(y));
  return { r, depth: bodyDepth(y) };
}

function bodyTop(phi) {
  const a = Math.abs(phi);
  if (a <= Math.PI / 2) {
    const t = Math.max(0, (a - PANEL_HALF) / (Math.PI / 2 - PANEL_HALF));
    return 1.6 + (PANEL_TOP - 1.6) * Math.pow(1 - t, 1.5);
  }
  return 1.6 - 0.075 * Math.pow(Math.sin(a - Math.PI / 2), 2);
}

const hem = (phi) => 1.0 + 0.06 * Math.pow(Math.sin(phi), 2);

function paintBody() {
  const W = 2048;
  const H = 1024;
  const m = mapper(W, H, D_Y0, D_Y1);

  const top = [];
  const bottom = [];
  for (let i = 0; i <= 240; i++) {
    const phi = -Math.PI + (TAU * i) / 240;
    top.push([m.px(phi), m.py(bodyTop(phi))]);
    bottom.push([m.px(phi), m.py(hem(phi))]);
  }
  const region = new Path2D();
  region.moveTo(top[0][0], top[0][1]);
  top.forEach(([x, y]) => region.lineTo(x, y));
  for (let i = bottom.length - 1; i >= 0; i--) region.lineTo(bottom[i][0], bottom[i][1]);
  region.closePath();

  const paint = (base, fold, foldLight, placket) => {
    const c = makeCanvas(W, H);
    const ctx = c.getContext('2d');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.clip(region);
    // pliegues que salen del frunce central
    for (let k = -4; k <= 4; k++) {
      if (k === 0) continue;
      const a0 = (k / 4) * PANEL_HALF;
      const a1 = (k / 4) * 1.15 + Math.sin(k * 2.3) * 0.08;
      ctx.beginPath();
      ctx.moveTo(m.px(a0), m.py(PANEL_TOP));
      ctx.quadraticCurveTo(m.px(a0 * 1.8), m.py(1.7), m.px(a1), m.py(1.15));
      ctx.strokeStyle = fold;
      ctx.lineWidth = 16 - Math.abs(k) * 2;
      ctx.stroke();
      ctx.strokeStyle = foldLight;
      ctx.lineWidth = 5;
      ctx.stroke();
    }
    // caída de la espalda (cuello vuelto suave)
    [0.02, 0.045, 0.07].forEach((d, i) => {
      ctx.beginPath();
      for (let j = 0; j <= 40; j++) {
        const phi = Math.PI / 2 + 0.2 + ((Math.PI - 0.4) * j) / 40;
        const y = bodyTop(phi) - d - 0.012 * Math.sin((Math.PI * j) / 40);
        const p = [m.px(phi), m.py(y)];
        if (j) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]);
      }
      ctx.strokeStyle = fold;
      ctx.lineWidth = 8 - i * 2;
      ctx.stroke();
      // mismo pliegue al otro lado del centro trasero
      ctx.beginPath();
      for (let j = 0; j <= 40; j++) {
        const phi = -(Math.PI / 2 + 0.2 + ((Math.PI - 0.4) * j) / 40);
        const y = bodyTop(phi) - d - 0.012 * Math.sin((Math.PI * j) / 40);
        const p = [m.px(phi), m.py(y)];
        if (j) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]);
      }
      ctx.stroke();
    });
    // tapeta de botones
    ctx.fillStyle = placket;
    ctx.fillRect(m.px(0) - 6, m.py(PANEL_TOP), 12, m.py(D_Y0) - m.py(PANEL_TOP));
    ctx.restore();
    return c;
  };

  const mask = makeCanvas(W, H);
  const k = mask.getContext('2d');
  k.fillStyle = '#000';
  k.fillRect(0, 0, W, H);
  k.fillStyle = '#fff';
  k.fill(region);

  return {
    color: paint(GREEN, 'rgba(0,40,18,0.12)', 'rgba(210,255,225,0.04)', GREEN_DARK),
    bump: paint('#808080', '#6a6a6a', '#929292', '#9a9a9a'),
    mask,
  };
}

/* ---------- Tirante cruzado y lazo ---------- */
function strapCurve(side) {
  // puntos (phi, y, lift) que siguen la superficie del maniquí
  const s = side;
  const pts = [
    [s * phiForX(0.078, 2.08), 2.08, 0.07],
    [s * 0.1, 2.15, 0.05 + (s > 0 ? 0 : 0.02)],
    [-s * 0.02, 2.215, 0.05 + (s > 0 ? 0 : 0.03)],
    [-s * 0.45, 2.3, 0.06],
    [-s * 1.0, 2.352, 0.08],
    [-s * 1.6, 2.372, 0.09],
    [-s * 2.2, 2.33, 0.07],
    [-s * 2.75, 2.22, 0.05],
    [s * (Math.PI - 0.02), 2.13, 0.05 + (s > 0 ? 0.02 : 0)],
    [s * (Math.PI - BACK_GAP - 0.05), 2.04, 0.05],
  ];
  return new THREE.CatmullRomCurve3(pts.map(([phi, y, lift]) => {
    const p = surfacePoint(phi, y, lift);
    return new THREE.Vector3(p.x, p.y, p.z);
  }));
}

function bowCurves() {
  const at = (phi, y, lift = 0.06) => {
    const p = surfacePoint(phi, y, lift);
    return new THREE.Vector3(p.x, p.y, p.z);
  };
  const c = Math.PI;
  return [
    // lazadas
    [at(c - 0.12, 1.985), at(c - 0.2, 2.02, 0.09), at(c - 0.05, 2.03, 0.1), at(c, 1.99, 0.07)],
    [at(-c + 0.12, 1.985), at(-c + 0.2, 2.02, 0.09), at(-c + 0.05, 2.03, 0.1), at(c, 1.99, 0.07)],
    // caídas
    [at(c, 1.99, 0.07), at(c - 0.03, 1.92, 0.08), at(c - 0.05, 1.84, 0.1), at(c - 0.04, 1.78, 0.14)],
    [at(c, 1.99, 0.07), at(-c + 0.03, 1.92, 0.08), at(-c + 0.06, 1.85, 0.1), at(-c + 0.05, 1.8, 0.13)],
  ].map((p) => new THREE.CatmullRomCurve3(p));
}

/* ---------- Ensamblado ---------- */
export function createStradivariusDress({ renderer }) {
  const group = new THREE.Group();
  const uniforms = createDissolveUniforms();
  const white = solidMap();

  // Copas
  const cups = paintCups();
  const cupMat = satin({
    map: toTexture(cups.color, { srgb: true, renderer }),
    alphaMap: toTexture(cups.mask, { renderer }),
    bumpMap: toTexture(cups.bump, { renderer }),
    side: THREE.DoubleSide,
  });
  applyDissolve(cupMat, uniforms);
  group.add(new THREE.Mesh(
    createShell({ y0: C_Y0, y1: C_Y1, segU: 256, segV: 60, profile: cupProfile }),
    cupMat
  ));

  // Panel
  const body = paintBody();
  const bodyMat = satin({
    map: toTexture(body.color, { srgb: true, renderer }),
    alphaMap: toTexture(body.mask, { renderer }),
    bumpMap: toTexture(body.bump, { renderer }),
    side: THREE.DoubleSide,
  });
  applyDissolve(bodyMat, uniforms);
  group.add(new THREE.Mesh(
    createShell({ y0: D_Y0, y1: D_Y1, segU: 220, segV: 140, profile: bodyProfile }),
    bodyMat
  ));

  // Tirante y lazo
  const strapMat = satin({ map: white, color: new THREE.Color(GREEN) });
  applyDissolve(strapMat, uniforms);
  [1, -1].forEach((side) => {
    const tube = new THREE.TubeGeometry(strapCurve(side), 160, 0.0065, 8, false);
    tube.scale(1, 1, 1);
    group.add(new THREE.Mesh(tube, strapMat));
  });
  bowCurves().forEach((curve) => {
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.005, 6, false), strapMat));
  });

  // 30 botones forrados en el centro delantero
  const buttonMat = satin({ map: white, color: new THREE.Color(GREEN_DARK) });
  applyDissolve(buttonMat, uniforms);
  const count = 30;
  const buttons = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0072, 12, 8), buttonMat, count);
  const mtx = new THREE.Matrix4();
  const scale = new THREE.Vector3(1, 1, 0.55);
  const q = new THREE.Quaternion();
  for (let i = 0; i < count; i++) {
    const y = PANEL_TOP - 0.02 - (i * (PANEL_TOP - 0.02 - (hem(0) + 0.025))) / (count - 1);
    const { r, depth } = bodyProfile(y);
    const z = r * depth + bustOffset(0, y) + 0.004;
    mtx.compose(new THREE.Vector3(0, y, z), q, scale);
    buttons.setMatrixAt(i, mtx);
  }
  group.add(buttons);

  group.visible = false;

  return {
    group,
    setReveal(v) {
      uniforms.uReveal.value = v <= 0 ? -0.05 : v * 1.06 - 0.03;
      group.visible = v > 0.001;
    },
  };
}
