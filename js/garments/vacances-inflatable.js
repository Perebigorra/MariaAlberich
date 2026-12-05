import * as THREE from 'three';
import {
  TAU, makeCanvas, toTexture, mapper, createSurface, lerpTable,
  applyDissolve, createDissolveUniforms,
} from './shared.js';

/* =========================================================
   Proyecto 02 · Vacances al Mar — Look 5
   Basado en la ficha técnica y las fotos:
   - Dos piezas hinchables de PVC charol con patrón de camiseta de hombre
   - Unidas por hombros y costados con botones a presión
   - Estampado de traje azul con camisa, corbata rosa y bolsillos
   - Babero hinchable con langosta, encima
   ========================================================= */

const Y0 = 1.24;
const Y1 = 2.38;
const DEPTH = 0.78;

// silueta del hinchable: hombros anchos, cuerpo recto, bordes redondeados
const OUTLINE = [
  [2.38, 0.165], [2.355, 0.24], [2.315, 0.36], [2.265, 0.435], [2.2, 0.462],
  [2.08, 0.458], [1.85, 0.448], [1.55, 0.452], [1.38, 0.458], [1.31, 0.44],
  [1.275, 0.39], [1.25, 0.32], [1.24, 0.28],
];

function bodyRadius(phi, y) {
  const base = lerpTable(OUTLINE, y);
  // costura sellada en los costados
  const side = Math.exp(-Math.pow((Math.abs(phi) - Math.PI / 2) / 0.09, 2));
  // ligera ondulación del plástico inflado
  const puff = 0.006 * Math.sin(phi * 6 + y * 9) * Math.sin(Math.PI * (y - Y0) / (Y1 - Y0));
  return base * (1 - 0.055 * side) + puff;
}

// sisas: el patrón de camiseta deja salir los brazos entre hombro y costado
const ARM_Y = 2.08;
const ARM_H = 0.12;
const ARM_W = 0.32;
const inArmhole = (phi, y) =>
  Math.pow((Math.abs(phi) - Math.PI / 2) / ARM_W, 2) + Math.pow((y - ARM_Y) / ARM_H, 2) < 1;

/* ---------- Estampado del traje ---------- */
const INK = '#13213d';
const BLUE = '#2f6db5';

function paintSuit() {
  const W = 2048;
  const H = 1024;
  const m = mapper(W, H, Y0, Y1);
  const P = (phi, y) => [m.px(phi), m.py(y)];

  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');

  // azul con sombras suaves hacia los costados
  const g = ctx.createLinearGradient(0, 0, W, 0);
  [[0, '#25599a'], [0.25, '#2b65aa'], [0.5, BLUE], [0.75, '#2b65aa'], [1, '#25599a']].forEach(([o, col]) => g.addColorStop(o, col));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // pantalón (parte baja más clara, como en la ilustración)
  ctx.fillStyle = 'rgba(120,180,240,0.28)';
  ctx.fillRect(0, m.py(1.47), W, m.py(Y0) - m.py(1.47));

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const path = (pts, { fill, stroke = INK, width = 4, close = true } = {}) => {
    ctx.beginPath();
    pts.forEach(([phi, y], i) => (i ? ctx.lineTo(...P(phi, y)) : ctx.moveTo(...P(phi, y))));
    if (close) ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
  };

  // camisa (V blanca)
  path([[-0.36, 2.37], [0.36, 2.37], [0, 1.86]], { fill: '#f4f1ea' });
  // solapas
  [-1, 1].forEach((s) => {
    path([[s * 0.36, 2.37], [s * 0.55, 2.3], [s * 0.42, 2.08], [s * 0.5, 2.03], [s * 0.1, 1.8], [0, 1.86]], { fill: '#2a62a6', width: 4 });
  });
  // corbata
  path([[-0.05, 2.33], [0.05, 2.33], [0.035, 2.27], [-0.035, 2.27]], { fill: '#e46aa7' });
  path([[-0.035, 2.27], [0.035, 2.27], [0.075, 1.93], [0, 1.86], [-0.075, 1.93]], { fill: '#e46aa7' });
  // pañuelo del bolsillo
  path([[-0.78, 2.06], [-0.6, 2.06], [-0.66, 2.11], [-0.72, 2.09]], { fill: '#f6c6dd', width: 3 });
  path([[-0.82, 2.06], [-0.55, 2.06]], { close: false, width: 5 });
  // bajos de la americana y botones
  [-1, 1].forEach((s) => path([[s * 0.04, 1.84], [s * 0.1, 1.55], [s * 0.3, 1.47]], { close: false, width: 5 }));
  [1.74, 1.62].forEach((y) => {
    ctx.beginPath();
    ctx.arc(...P(0, y), 9, 0, TAU);
    ctx.fillStyle = '#1d4680';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();
  });
  // bolsillos con solapa
  [-1, 1].forEach((s) => {
    path([[s * 0.48, 1.63], [s * 0.8, 1.63], [s * 0.8, 1.59], [s * 0.48, 1.59]], { fill: '#3b7cc4', width: 4 });
  });
  // pantalón: bolsillos traseros y pliegues
  [-1, 1].forEach((s) => {
    path([[s * (Math.PI - 0.6), 1.42], [s * (Math.PI - 0.25), 1.42]], { close: false, width: 6 });
    path([[s * 0.25, 1.44], [s * 0.2, 1.26]], { close: false, width: 3 });
  });
  // espalda: costura central, canesú y pinzas
  path([[Math.PI - 0.002, 2.37], [Math.PI - 0.002, 1.48]], { close: false, width: 4 });
  path([[-Math.PI + 0.002, 2.37], [-Math.PI + 0.002, 1.48]], { close: false, width: 4 });
  [-1, 1].forEach((s) => path([[s * (Math.PI / 2 + 0.5), 2.2], [s * (Math.PI - 0.15), 2.05]], { close: false, width: 3 }));

  // trazos de arrugas, al estilo de la ilustración
  ctx.globalAlpha = 0.55;
  for (let i = 0; i < 46; i++) {
    const phi = -Math.PI + Math.random() * TAU;
    const y = 1.5 + Math.random() * 0.75;
    const len = 0.04 + Math.random() * 0.08;
    path([[phi, y], [phi + (Math.random() - 0.5) * 0.12, y - len]], { close: false, width: 3 });
  }
  ctx.globalAlpha = 1;

  // ribete sellado del borde y de las sisas
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 6;
  [-1, 1].forEach((s) => {
    ctx.beginPath();
    ctx.ellipse(m.px(s * Math.PI / 2), m.py(ARM_Y), (ARM_W / TAU) * W + 4, (ARM_H / (Y1 - Y0)) * H + 4, 0, 0, TAU);
    ctx.stroke();
  });

  // botones a presión en los costados
  [-1, 1].forEach((s) => {
    for (let y = 1.32; y < ARM_Y - ARM_H - 0.02; y += 0.065) {
      const [x, yy] = P(s * Math.PI / 2, y);
      ctx.beginPath();
      ctx.arc(x, yy, 9, 0, TAU);
      ctx.fillStyle = '#f4f4f4';
      ctx.fill();
      ctx.strokeStyle = '#9aa3b2';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  });

  // máscara: fuera las sisas
  const mask = makeCanvas(512, 256);
  const k = mask.getContext('2d');
  k.fillStyle = '#fff';
  k.fillRect(0, 0, 512, 256);
  k.fillStyle = '#000';
  [-1, 1].forEach((s) => {
    k.beginPath();
    k.ellipse((0.5 + (s * Math.PI / 2) / TAU) * 512, (1 - (ARM_Y - Y0) / (Y1 - Y0)) * 256, (ARM_W / TAU) * 512, (ARM_H / (Y1 - Y0)) * 256, 0, 0, TAU);
    k.fill();
  });

  return { color: c, mask };
}

/* ---------- Babero con langosta ---------- */
const B_Y0 = 1.74;
const B_Y1 = 2.38;
const BIB_CY = 2.04;
const BIB_RY = 0.27;
const BIB_RPHI = 0.66;

const bibShape = (phi, y) => Math.pow(phi / BIB_RPHI, 2) + Math.pow((y - BIB_CY) / BIB_RY, 2);

function bibRadius(phi, y) {
  const e = Math.min(1, bibShape(phi, y));
  const swell = 0.035 * Math.sqrt(Math.max(0, 1 - e)); // abombado en el centro
  return lerpTable(OUTLINE, y) + 0.012 + swell;
}

function lobster(ctx, s) {
  ctx.lineWidth = 0.008;
  ctx.strokeStyle = '#1a1a1a';
  ctx.fillStyle = '#d43a2c';
  const blob = (x, y, rx, ry, rot = 0) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
    ctx.fill();
    ctx.stroke();
  };
  // patas
  for (let i = 0; i < 4; i++) {
    [-1, 1].forEach((d) => {
      ctx.beginPath();
      ctx.moveTo(d * 0.03, 0.02 - i * 0.03);
      ctx.lineTo(d * 0.1, 0.04 - i * 0.035);
      ctx.lineTo(d * 0.12, 0.0 - i * 0.04);
      ctx.stroke();
    });
  }
  // pinzas y brazos
  [-1, 1].forEach((d) => {
    ctx.beginPath();
    ctx.moveTo(d * 0.03, 0.06);
    ctx.quadraticCurveTo(d * 0.1, 0.1, d * 0.1, 0.16);
    ctx.lineWidth = 0.022;
    ctx.strokeStyle = '#d43a2c';
    ctx.stroke();
    ctx.lineWidth = 0.008;
    ctx.strokeStyle = '#1a1a1a';
    blob(d * 0.11, 0.21, 0.045, 0.06, d * 0.3);
    ctx.beginPath();
    ctx.moveTo(d * 0.11, 0.17);
    ctx.lineTo(d * 0.105, 0.25);
    ctx.lineWidth = 0.01;
    ctx.strokeStyle = '#f4ead0';
    ctx.stroke();
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 0.008;
  });
  // cuerpo y cola
  blob(0, 0.06, 0.035, 0.06);
  for (let i = 0; i < 4; i++) blob(0, -0.02 - i * 0.035, 0.032 - i * 0.003, 0.02);
  ctx.beginPath();
  ctx.moveTo(0, -0.15);
  ctx.lineTo(-0.05, -0.2);
  ctx.lineTo(0.05, -0.2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // antenas
  [-1, 1].forEach((d) => {
    ctx.beginPath();
    ctx.moveTo(d * 0.01, 0.12);
    ctx.quadraticCurveTo(d * 0.05, 0.2, d * 0.02, 0.26);
    ctx.stroke();
  });
}

function paintBib() {
  const W = 1024;
  const H = 512;
  const m = mapper(W, H, B_Y0, B_Y1);
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f1e8cc';
  ctx.fillRect(0, 0, W, H);

  // trazos negros de la ilustración
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineCap = 'round';
  ctx.lineWidth = 6;
  [[-0.5, 2.15, -0.42, 2.02], [0.48, 2.14, 0.42, 2.0], [-0.35, 1.9, -0.25, 1.84], [0.36, 1.9, 0.28, 1.84]].forEach(([a, b, c2, d]) => {
    ctx.beginPath();
    ctx.moveTo(m.px(a), m.py(b));
    ctx.lineTo(m.px(c2), m.py(d));
    ctx.stroke();
  });

  // pespunte rojo del borde
  ctx.setLineDash([14, 10]);
  ctx.strokeStyle = '#d0402e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let i = 0; i <= 120; i++) {
    const t = (i / 120) * TAU;
    const phi = Math.sin(t) * BIB_RPHI * 0.93;
    const y = BIB_CY + Math.cos(t) * BIB_RY * 0.9;
    if (i) ctx.lineTo(m.px(phi), m.py(y)); else ctx.moveTo(m.px(phi), m.py(y));
  }
  ctx.stroke();
  ctx.setLineDash([]);

  // langosta
  const { sx, sy } = m.scale(0, 2.0);
  ctx.save();
  ctx.translate(m.px(0), m.py(1.98));
  ctx.scale(sx * 0.95, -sy * 0.95);
  lobster(ctx);
  ctx.restore();

  // máscara: forma del babero con escote
  const mask = makeCanvas(W, H);
  const k = mask.getContext('2d');
  k.fillStyle = '#000';
  k.fillRect(0, 0, W, H);
  k.fillStyle = '#fff';
  k.beginPath();
  k.ellipse(m.px(0), m.py(BIB_CY), (BIB_RPHI / TAU) * W, (BIB_RY / (B_Y1 - B_Y0)) * H, 0, 0, TAU);
  k.fill();
  k.fillStyle = '#000';
  k.beginPath();
  k.ellipse(m.px(0), m.py(2.36), (0.3 / TAU) * W, (0.075 / (B_Y1 - B_Y0)) * H, 0, 0, TAU);
  k.fill();
  return { color: c, mask };
}

/* ---------- Ensamblado ---------- */
function pvc({ map, alphaMap, color = 0xffffff }) {
  return new THREE.MeshPhysicalMaterial({
    map,
    alphaMap: alphaMap || null,
    alphaTest: alphaMap ? 0.5 : 0,
    color,
    roughness: 0.22,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    envMapIntensity: 0.9,
    side: THREE.DoubleSide,
  });
}

export function createVacancesInflatable({ renderer }) {
  const group = new THREE.Group();
  const uniforms = createDissolveUniforms();

  const suit = paintSuit();
  const bodyMat = pvc({
    map: toTexture(suit.color, { srgb: true, renderer }),
    alphaMap: toTexture(suit.mask, { renderer }),
  });
  applyDissolve(bodyMat, uniforms);
  group.add(new THREE.Mesh(
    createSurface({ y0: Y0, y1: Y1, segU: 220, segV: 140, radius: bodyRadius, depth: () => DEPTH, bust: false }),
    bodyMat
  ));

  const bib = paintBib();
  const bibMat = pvc({
    map: toTexture(bib.color, { srgb: true, renderer }),
    alphaMap: toTexture(bib.mask, { renderer }),
  });
  applyDissolve(bibMat, uniforms);
  group.add(new THREE.Mesh(
    createSurface({ y0: B_Y0, y1: B_Y1, segU: 200, segV: 90, radius: bibRadius, depth: () => DEPTH, bust: false }),
    bibMat
  ));

  group.visible = false;
  return {
    group,
    setReveal(v) {
      uniforms.uReveal.value = v <= 0 ? -0.05 : v * 1.06 - 0.03;
      group.visible = v > 0.001;
    },
  };
}
