import * as THREE from 'three';
import { radiusAt, phiForX } from '../form.js';
import {
  TAU, makeCanvas, toTexture, createShell, mapper,
  applyDissolve, createDissolveUniforms,
} from './shared.js';

/* =========================================================
   Proyecto 01 · Corpiño esmeralda con apliques dorados
   - Raso verde esmeralda, escote cuadrado, tirantes anchos
   - Bajo en pico ligeramente desplazado
   - Galón dorado en todos los bordes
   - Apliques de guipur dorado con rosas sobre el pecho
   - Minifalda oscura con abertura delantera
   ========================================================= */

const B_Y0 = 1.28;   // rango vertical de la capa del corpiño
const B_Y1 = 2.37;
const TEX_W = 2048;
const TEX_H = 1024;

// Medidas del patrón (unidades del maniquí)
const NECK_Y = 2.06;        // escote delantero
const BACK_NECK_Y = 1.98;   // escote trasero
const STRAP_IN = 0.15;      // borde interior del tirante (x)
const STRAP_OUT = 0.23;     // borde exterior del tirante (x)
const ARM_FRONT_Y = 2.14;   // unión tirante-sisa delante
const ARM_LOW_Y = 2.0;      // fondo de la sisa
const ARM_BACK_Y = 2.08;    // unión tirante-sisa detrás
const POINT_PHI = -0.12;    // el pico queda un poco a la izquierda
const POINT_Y = 1.31;
const TRIM = 0.022;         // ancho del galón

const yRange = (a, b, n = 40) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

// Altura a la que el radio del torso vale r (zona del hombro)
function yWhereRadius(r) {
  for (let y = 2.36; y > 2.1; y -= 0.0005) if (radiusAt(y) >= r) return y;
  return 2.1;
}

/* ---------- Contornos del patrón en (phi, y) ---------- */
function hemLine() {
  const pts = [];
  for (let i = 0; i <= 240; i++) {
    const phi = -Math.PI + (TAU * i) / 240;
    let y;
    if (phi >= POINT_PHI && phi <= Math.PI / 2) {
      const t = (phi - POINT_PHI) / (Math.PI / 2 - POINT_PHI);
      y = POINT_Y + (1.6 - POINT_Y) * Math.pow(t, 0.92);
    } else if (phi < POINT_PHI && phi >= -Math.PI / 2) {
      const t = (POINT_PHI - phi) / (Math.PI / 2 + POINT_PHI);
      y = POINT_Y + (1.62 - POINT_Y) * Math.pow(t, 0.85);
    } else {
      y = phi > 0 ? 1.6 + 0.01 * ((phi - Math.PI / 2) / (Math.PI / 2)) : 1.62 - 0.01 * ((-Math.PI / 2 - phi) / (Math.PI / 2));
    }
    pts.push([phi, y]);
  }
  return pts;
}

function topLine() {
  const apex = yWhereRadius(STRAP_IN);
  const half = [];
  // escote trasero, desde el centro de la espalda
  const backIn = (y) => Math.PI - phiForX(STRAP_IN, y);
  half.push([Math.PI, BACK_NECK_Y], [backIn(BACK_NECK_Y), BACK_NECK_Y]);
  // tirante, borde interior: sube por la espalda y baja por delante
  yRange(BACK_NECK_Y, apex).forEach((y) => half.push([backIn(y), y]));
  yRange(apex, NECK_Y).forEach((y) => half.push([phiForX(STRAP_IN, y), y]));
  // escote cuadrado hasta el centro
  half.push([0, NECK_Y]);
  // lado derecho = espejo
  const right = half.slice().reverse();
  const left = half.map(([p, y]) => [-p, y]);
  return [...left, ...right.slice(1)];
}

function armhole(side) {
  const apex = yWhereRadius(STRAP_OUT);
  const pFront = phiForX(STRAP_OUT, ARM_FRONT_Y);
  const pBack = Math.PI - phiForX(STRAP_OUT, ARM_BACK_Y);
  const pLow = Math.PI / 2 + 0.12;
  const pts = [];
  // fondo de la sisa (delante → detrás)
  for (let i = 0; i <= 40; i++) {
    const phi = pFront + ((pLow - pFront) * i) / 40;
    const t = i / 40;
    pts.push([phi, ARM_LOW_Y + (ARM_FRONT_Y - ARM_LOW_Y) * (1 + Math.cos(Math.PI * t)) / 2]);
  }
  for (let i = 1; i <= 40; i++) {
    const phi = pLow + ((pBack - pLow) * i) / 40;
    const t = 1 - i / 40;
    pts.push([phi, ARM_LOW_Y + (ARM_BACK_Y - ARM_LOW_Y) * (1 + Math.cos(Math.PI * t)) / 2]);
  }
  // borde exterior del tirante: sube por detrás, baja por delante
  yRange(ARM_BACK_Y, apex).forEach((y) => pts.push([Math.PI - phiForX(STRAP_OUT, y), y]));
  yRange(apex, ARM_FRONT_Y).forEach((y) => pts.push([phiForX(STRAP_OUT, y), y]));
  return pts.map(([p, y]) => [p * side, y]);
}

/* ---------- Dibujo de los apliques (unidades del maniquí) ---------- */
function leaf(ctx, x, y, len, angle, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const w = len * 0.42;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.45, w, len, 0);
  ctx.quadraticCurveTo(len * 0.45, -w, 0, 0);
  ctx.fillStyle = s.fill;
  ctx.fill();
  ctx.lineWidth = 0.0032;
  ctx.strokeStyle = s.line;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(len * 0.08, 0);
  ctx.lineTo(len * 0.85, 0);
  ctx.lineWidth = 0.0018;
  ctx.stroke();
  ctx.restore();
}

function rose(ctx, x, y, R, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = s.fill;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = s.line;
  // pétalos exteriores festoneados
  ctx.lineWidth = 0.0032;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU + 0.3;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * R * 0.62, Math.sin(a) * R * 0.62, R * 0.42, a - 1.25, a + 1.25);
    ctx.stroke();
  }
  // espiral central
  ctx.lineWidth = 0.0028;
  for (let k = 0; k < 4; k++) {
    const rr = R * (0.62 - k * 0.14);
    const a0 = k * 1.7;
    ctx.beginPath();
    ctx.arc(R * 0.04 * k, -R * 0.03 * k, rr, a0, a0 + Math.PI * 1.5);
    ctx.stroke();
  }
  ctx.restore();
}

function flower(ctx, x, y, r, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = s.line;
  ctx.fillStyle = s.fill;
  ctx.lineWidth = 0.0024;
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * TAU;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r, Math.sin(a) * r, r * 0.75, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.45, 0, TAU);
  ctx.fillStyle = s.line;
  ctx.fill();
  ctx.restore();
}

function stem(ctx, pts, s) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i += 2) {
    ctx.quadraticCurveTo(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
  }
  ctx.lineWidth = 0.0045;
  ctx.strokeStyle = s.line;
  ctx.lineCap = 'round';
  ctx.stroke();
}

// Composición de un aplique (lado derecho; el izquierdo es su espejo)
// Coordenadas relativas al centro (0.135, 1.975). x crece hacia fuera.
function applique(ctx, s) {
  stem(ctx, [[-0.06, -0.13], [-0.02, -0.07], [0, 0], [0.03, 0.05], [0.06, 0.075]], s);
  stem(ctx, [[0, 0], [0.05, -0.02], [0.095, -0.03]], s);
  stem(ctx, [[-0.01, -0.04], [-0.04, -0.045], [-0.065, -0.03]], s);
  stem(ctx, [[0.02, 0.03], [0.0, 0.07], [-0.03, 0.085]], s);

  const L = 0.03;
  [
    [0.035, 0.055, 0.9], [0.05, 0.07, 0.3], [0.06, 0.075, 1.2], [0.015, 0.045, 1.8],
    [0.06, -0.022, -0.3], [0.08, -0.028, 0.4], [0.095, -0.03, -0.6], [0.045, -0.02, -1.4],
    [-0.04, -0.045, 2.6], [-0.06, -0.035, 3.4],
    [-0.03, -0.085, 3.9], [-0.045, -0.105, 3.3], [-0.06, -0.125, 4.2], [-0.015, -0.07, 4.9], [0.0, -0.11, 5.4],
    [-0.01, 0.07, 2.2], [-0.03, 0.085, 2.8], [0.005, 0.08, 1.4],
  ].forEach(([x, y, a], i) => leaf(ctx, x, y, L * (0.8 + (i % 3) * 0.15), a, s));

  rose(ctx, 0, 0, 0.036, s);
  rose(ctx, 0.05, -0.075, 0.022, s);
  flower(ctx, -0.045, 0.03, 0.008, s);
  flower(ctx, 0.075, 0.02, 0.007, s);
  flower(ctx, -0.055, -0.065, 0.007, s);
  flower(ctx, 0.03, -0.12, 0.006, s);
  flower(ctx, 0.1, -0.06, 0.006, s);
}

/* ---------- Texturas del corpiño ---------- */
function paintBodice() {
  const m = mapper(TEX_W, TEX_H, B_Y0, B_Y1);
  const toPx = (pts) => pts.map(([p, y]) => [m.px(p), m.py(y)]);

  const top = toPx(topLine());
  const hem = toPx(hemLine());
  const holes = [toPx(armhole(1)), toPx(armhole(-1))];

  const region = new Path2D();
  region.moveTo(top[0][0], top[0][1]);
  top.forEach(([x, y]) => region.lineTo(x, y));
  for (let i = hem.length - 1; i >= 0; i--) region.lineTo(hem[i][0], hem[i][1]);
  region.closePath();
  holes.forEach((h) => {
    region.moveTo(h[0][0], h[0][1]);
    h.forEach(([x, y]) => region.lineTo(x, y));
    region.closePath();
  });

  const edges = [top, hem, ...holes.map((h) => [...h, h[0]])];
  const trimPx = TRIM * m.scale(0, 1.8).sy;

  const styles = {
    color: { base: '#0c4a3e', line: '#d2b06a', fill: 'rgba(196,160,88,0.62)', trim: '#c9a55c', trimLine: '#8a6a2e', seam: 'rgba(0,0,0,0.22)' },
    orm:   { base: 'rgb(0,150,0)', line: 'rgb(0,90,235)', fill: 'rgba(0,95,215,0.62)', trim: 'rgb(0,85,230)', trimLine: 'rgb(0,120,150)', seam: 'rgb(0,130,0)' },
    bump:  { base: '#808080', line: '#f0f0f0', fill: 'rgba(205,205,205,0.7)', trim: '#e6e6e6', trimLine: '#a8a8a8', seam: '#5a5a5a' },
  };

  const paint = (s) => {
    const c = makeCanvas(TEX_W, TEX_H);
    const ctx = c.getContext('2d');
    ctx.fillStyle = s.base;
    ctx.fillRect(0, 0, TEX_W, TEX_H);

    // costuras de los paneles (princesa)
    ctx.strokeStyle = s.seam;
    ctx.lineWidth = 2.5;
    [-1, 1].forEach((side) => {
      [0.1, 0.205].forEach((x0) => {
        ctx.beginPath();
        yRange(1.3, 2.05, 30).forEach((y, i) => {
          const x = x0 + (Math.abs(y - 1.79) * (x0 > 0.15 ? 0.05 : 0.04));
          const px = m.px(side * phiForX(x, y));
          const py = m.py(y);
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        });
        ctx.stroke();
      });
    });

    // apliques
    [1, -1].forEach((side) => {
      const cx = 0.155 * side;
      const cy = 1.93;
      const k = 1.45; // tamaño del aplique
      const { sx, sy } = m.scale(Math.abs(cx), cy);
      ctx.save();
      ctx.translate(m.px(phiForX(cx, cy)), m.py(cy));
      ctx.scale(sx * side * k, -sy * k);
      applique(ctx, s);
      ctx.restore();
    });

    // galón en todos los bordes (solo hacia dentro de la pieza)
    ctx.save();
    ctx.clip(region, 'evenodd');
    ctx.lineJoin = 'round';
    const strokeEdges = (width, style, dash) => {
      ctx.setLineDash(dash || []);
      ctx.lineWidth = width;
      ctx.strokeStyle = style;
      edges.forEach((e) => {
        ctx.beginPath();
        ctx.moveTo(e[0][0], e[0][1]);
        e.forEach(([x, y]) => ctx.lineTo(x, y));
        ctx.stroke();
      });
    };
    strokeEdges(trimPx * 2, s.trim);
    strokeEdges(trimPx * 0.55, s.trimLine, [7, 6]);
    strokeEdges(trimPx * 1.25, s.trimLine === s.trim ? s.trim : s.trimLine, [1, 11]);
    ctx.restore();
    return c;
  };

  // máscara de recorte
  const mask = makeCanvas(TEX_W, TEX_H);
  const mctx = mask.getContext('2d');
  mctx.fillStyle = '#000';
  mctx.fillRect(0, 0, TEX_W, TEX_H);
  mctx.fillStyle = '#fff';
  mctx.fill(region, 'evenodd');

  return { color: paint(styles.color), orm: paint(styles.orm), bump: paint(styles.bump), mask };
}

/* ---------- Falda ---------- */
const S_Y0 = 0.97;
const S_Y1 = 1.74;
const SLIT_PHI = -0.34;
const SLIT_TOP = 1.13;

function skirtProfile(y) {
  const off = 0.007;
  if (y >= 1.32) return { r: radiusAt(y) + off };
  const t = (1.32 - y) / (1.32 - S_Y0);
  return { r: radiusAt(1.32) + off + 0.045 * t + 0.01 * t * t, depth: 0.72 + 0.07 * t };
}

function paintSkirt() {
  const W = 1024;
  const H = 512;
  const m = mapper(W, H, S_Y0, S_Y1);

  const color = makeCanvas(W, H);
  const c = color.getContext('2d');
  c.fillStyle = '#0d201c';
  c.fillRect(0, 0, W, H);
  // pliegues suaves
  for (let i = 0; i < 28; i++) {
    const x = (i / 28) * W;
    const g = c.createLinearGradient(x, 0, x + W / 28, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.035)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(x, H * 0.45, W / 28, H);
  }

  const mask = makeCanvas(W, H);
  const k = mask.getContext('2d');
  k.fillStyle = '#fff';
  k.fillRect(0, 0, W, H);
  k.fillStyle = '#000';
  k.beginPath();
  k.moveTo(m.px(SLIT_PHI - 0.075), m.py(S_Y0) + 2);
  k.quadraticCurveTo(m.px(SLIT_PHI - 0.01), m.py(1.08), m.px(SLIT_PHI), m.py(SLIT_TOP));
  k.quadraticCurveTo(m.px(SLIT_PHI + 0.01), m.py(1.08), m.px(SLIT_PHI + 0.075), m.py(S_Y0) + 2);
  k.closePath();
  k.fill();

  return { color, mask };
}

/* ---------- Ensamblado ---------- */
export function createEmeraldCorset({ renderer }) {
  const group = new THREE.Group();
  const uniforms = createDissolveUniforms();

  // Corpiño
  const tex = paintBodice();
  const orm = toTexture(tex.orm, { renderer });
  const bodiceMat = new THREE.MeshPhysicalMaterial({
    map: toTexture(tex.color, { srgb: true, renderer }),
    alphaMap: toTexture(tex.mask, { renderer }),
    alphaTest: 0.5,
    roughnessMap: orm,
    metalnessMap: orm,
    roughness: 1,
    metalness: 1,
    bumpMap: toTexture(tex.bump, { renderer }),
    bumpScale: 2.2,
    envMapIntensity: 0.55,
    sheen: 0.35,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color(0x3c8f7c),
  });
  applyDissolve(bodiceMat, uniforms);

  const bodice = new THREE.Mesh(
    createShell({ y0: B_Y0, y1: B_Y1, offset: 0.013, segU: 256, segV: 180 }),
    bodiceMat
  );
  bodice.receiveShadow = false; // evita bandas de sombra del torso que queda debajo
  group.add(bodice);

  // Falda
  const sk = paintSkirt();
  const skirtMat = new THREE.MeshPhysicalMaterial({
    map: toTexture(sk.color, { srgb: true, renderer }),
    alphaMap: toTexture(sk.mask, { renderer }),
    alphaTest: 0.5,
    roughness: 0.72,
    envMapIntensity: 0.5,
    sheen: 0.4,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color(0x2f5a50),
    side: THREE.DoubleSide,
  });
  applyDissolve(skirtMat, uniforms);

  const skirt = new THREE.Mesh(
    createShell({ y0: S_Y0, y1: S_Y1, segU: 160, segV: 90, profile: skirtProfile }),
    skirtMat
  );
  skirt.receiveShadow = false;
  group.add(skirt);

  group.visible = false;

  return {
    group,
    meshes: [bodice, skirt],
    setReveal(v) {
      uniforms.uReveal.value = v <= 0 ? -0.05 : v * 1.06 - 0.03;
      group.visible = v > 0.001;
    },
  };
}
