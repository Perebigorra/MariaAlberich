import * as THREE from 'three';
import { radiusAt, surfacePoint, DEPTH } from '../form.js';
import {
  TAU, makeCanvas, toTexture, mapper, createShell, createSurface, lerpTable, solidMap,
  applyDissolve, createDissolveUniforms,
} from './shared.js';

/* =========================================================
   Proyecto 03 · Napoleon x Qipao
   Basado en las fichas técnicas (modelos 001 y 002):
   - Chaqueta militar azul marino con cuello mao alto y faldones traseros
   - Tres alamares de cordón dorado con botones (cierre de Brandemburgo)
   - Cordón dorado en todo el contorno, cuello y puños
   - Mangas sastre (colgando, el maniquí no tiene brazos) con puño negro
   - Vestido qipao largo que nace del forro
   ========================================================= */

const NAVY = '#1c2a55';
const GOLD = 0xc9a24a;

/* ---------- Chaqueta ---------- */
const J_Y0 = 1.08;
const J_Y1 = 2.37;
const jacketHem = (phi) => 1.27 - 0.15 * Math.pow(Math.max(0, -Math.cos(phi)), 0.8); // faldones detrás
const VENT = 0.05; // abertura trasera de los faldones (rad)

function jacketProfile(y) {
  if (y >= 1.26) return null; // sigue el torso (createShell calcula el desplazamiento)
  return { r: radiusAt(1.26) + 0.02 };
}

function paintJacket() {
  const W = 2048;
  const H = 1024;
  const m = mapper(W, H, J_Y0, J_Y1);
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  ctx.fillStyle = NAVY;
  ctx.fillRect(0, 0, W, H);

  // textura de lana fría
  const img = ctx.getImageData(0, 0, W, H);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 10;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);

  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 3;
  const line = (pts) => {
    ctx.beginPath();
    pts.forEach(([phi, y], i) => (i ? ctx.lineTo(m.px(phi), m.py(y)) : ctx.moveTo(m.px(phi), m.py(y))));
    ctx.stroke();
  };
  // costuras: centro espalda, costados, pinzas delanteras
  line([[Math.PI - 0.003, 2.37], [Math.PI - 0.003, 1.3]]);
  line([[-Math.PI + 0.003, 2.37], [-Math.PI + 0.003, 1.3]]);
  [-1, 1].forEach((s) => {
    line([[s * 1.62, 2.18], [s * 1.6, 1.28]]);
    line([[s * 0.42, 1.9], [s * 0.38, 1.6]]);
  });
  // bolsillos de un vivo
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  [-1, 1].forEach((s) => line([[s * 0.2, 1.62], [s * 0.55, 1.61]]));

  // máscara: hueco del cuello delante y abertura de los faldones
  const mask = makeCanvas(W, H);
  const k = mask.getContext('2d');
  k.fillStyle = '#fff';
  k.fillRect(0, 0, W, H);
  k.fillStyle = '#000';
  // bajo con faldones
  k.beginPath();
  for (let i = 0; i <= 240; i++) {
    const phi = -Math.PI + (TAU * i) / 240;
    const x = m.px(phi);
    const y = m.py(jacketHem(phi));
    if (i) k.lineTo(x, y); else k.moveTo(x, y);
  }
  k.lineTo(W, H);
  k.lineTo(0, H);
  k.closePath();
  k.fill();
  // abertura central de los faldones
  [-1, 1].forEach((s) => {
    k.beginPath();
    k.moveTo(m.px(s * Math.PI), m.py(1.3));
    k.lineTo(m.px(s * (Math.PI - VENT)), m.py(jacketHem(Math.PI)));
    k.lineTo(m.px(s * Math.PI), m.py(J_Y0));
    k.closePath();
    k.fill();
  });

  return { color: c, mask, m };
}

/* ---------- Vestido qipao (largo) ---------- */
const Q_Y0 = 0.3;
const Q_Y1 = 1.42;
const QIPAO = [[1.42, 0.0], [1.3, 0.0], [1.0, -0.01], [0.6, -0.035], [0.3, -0.05]];

function qipaoRadius(phi, y) {
  const base = y >= 1.26 ? radiusAt(y) + 0.008 : radiusAt(1.26) + 0.008;
  return base + lerpTable(QIPAO, y);
}

function paintQipao() {
  const W = 1024;
  const H = 1024;
  const m = mapper(W, H, Q_Y0, Q_Y1);
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  // tafetán: azul marino con brillo vertical
  ctx.fillStyle = '#22356f';
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) {
    const x = Math.random() * W;
    const g = ctx.createLinearGradient(x - 18, 0, x + 18, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, 'rgba(160,190,255,0.07)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 18, 0, 36, H);
  }
  // vivos laterales y bajo
  ctx.strokeStyle = '#111b3a';
  ctx.lineWidth = 6;
  [-1, 1].forEach((s) => {
    ctx.beginPath();
    ctx.moveTo(m.px(s * Math.PI / 2), m.py(Q_Y1));
    ctx.lineTo(m.px(s * Math.PI / 2), m.py(Q_Y0));
    ctx.stroke();
  });
  ctx.fillStyle = '#111b3a';
  ctx.fillRect(0, m.py(Q_Y0) - 10, W, 10);
  return { color: c };
}

/* ---------- Cordón dorado, alamares y botones ---------- */
const onSurface = (x, y, lift = 0.075) => {
  const r = radiusAt(y);
  const phi = Math.asin(Math.max(-1, Math.min(1, x / r)));
  const p = surfacePoint(phi, y, lift);
  return new THREE.Vector3(p.x, p.y, p.z);
};

function frogCurves(y) {
  const curves = [];
  // cordón horizontal
  const main = [];
  for (let i = 0; i <= 30; i++) main.push(onSurface(-0.17 + (0.34 * i) / 30, y));
  curves.push(new THREE.CatmullRomCurve3(main));
  // tréboles en los extremos y lazada central
  const loop = (cx, cy, r) => {
    const pts = [];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU;
      pts.push(onSurface(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 1.1));
    }
    return new THREE.CatmullRomCurve3(pts, true);
  };
  [-1, 1].forEach((s) => {
    curves.push(loop(s * 0.196, y, 0.02));
    curves.push(loop(s * 0.175, y + 0.028, 0.016));
    curves.push(loop(s * 0.175, y - 0.028, 0.016));
    curves.push(loop(s * 0.06, y, 0.014));
    curves.push(loop(s * 0.11, y, 0.012));
  });
  return curves;
}

function edgeCurves(m) {
  const curves = [];
  // canto delantero (las dos mitades se besan en el centro)
  [-0.012, 0.012].forEach((x) => {
    const pts = [];
    for (let y = 2.355; y >= 1.272; y -= 0.02) pts.push(onSurface(x, y, 0.066));
    curves.push(new THREE.CatmullRomCurve3(pts));
  });
  // bajo con faldones
  const hem = [];
  for (let i = 0; i <= 120; i++) {
    const phi = -Math.PI + VENT + ((TAU - 2 * VENT) * i) / 120;
    const y = jacketHem(phi) + 0.004;
    const r = (y >= 1.26 ? radiusAt(y) : radiusAt(1.26)) + 0.022;
    hem.push(new THREE.Vector3(Math.sin(phi) * r, y, Math.cos(phi) * r * DEPTH));
  }
  curves.push(new THREE.CatmullRomCurve3(hem));
  return curves;
}

/* ---------- Ensamblado ---------- */
export function createNapoleonQipao({ renderer }) {
  const group = new THREE.Group();
  const uniforms = createDissolveUniforms();
  const white = solidMap();

  // Vestido
  const q = paintQipao();
  const qipaoMat = new THREE.MeshPhysicalMaterial({
    map: toTexture(q.color, { srgb: true, renderer }),
    roughness: 0.5,
    sheen: 0.5,
    sheenRoughness: 0.4,
    sheenColor: new THREE.Color(0x5a78c8),
    side: THREE.DoubleSide,
  });
  applyDissolve(qipaoMat, uniforms);
  group.add(new THREE.Mesh(
    createSurface({ y0: Q_Y0, y1: Q_Y1, segU: 160, segV: 120, radius: qipaoRadius, bust: false }),
    qipaoMat
  ));

  // Chaqueta
  const jk = paintJacket();
  const jacketMat = new THREE.MeshStandardMaterial({
    map: toTexture(jk.color, { srgb: true, renderer }),
    alphaMap: toTexture(jk.mask, { renderer }),
    alphaTest: 0.5,
    roughness: 0.85,
    side: THREE.DoubleSide,
  });
  applyDissolve(jacketMat, uniforms);
  const jacketGeo = createShell({
    y0: J_Y0, y1: J_Y1, offset: 0.02, segU: 220, segV: 150,
    profile: (y) => jacketProfile(y) || (() => {
      const h = 0.002;
      const dr = (radiusAt(y + h) - radiusAt(y - h)) / (2 * h);
      const len = Math.hypot(1, dr);
      return { r: radiusAt(y) + 0.02 / len, y: y - (0.02 * dr) / len };
    })(),
  });
  group.add(new THREE.Mesh(jacketGeo, jacketMat));

  // Cuello mao alto
  const collarMat = new THREE.MeshStandardMaterial({ map: white, color: new THREE.Color(NAVY), roughness: 0.85, side: THREE.DoubleSide });
  applyDissolve(collarMat, uniforms);
  const collar = createSurface({
    y0: 2.35, y1: 2.45, segU: 96, segV: 6, bust: false,
    radius: (phi) => (Math.abs(phi) < 0.08 ? 0.15 : 0.163),
  });
  group.add(new THREE.Mesh(collar, collarMat));

  // Mangas colgando, con puño negro
  const sleeveMat = new THREE.MeshStandardMaterial({ map: white, color: new THREE.Color(NAVY), roughness: 0.85 });
  const cuffMat = new THREE.MeshStandardMaterial({ map: white, color: new THREE.Color(0x0d0d12), roughness: 0.7 });
  applyDissolve(sleeveMat, uniforms);
  applyDissolve(cuffMat, uniforms);
  [-1, 1].forEach((s) => {
    const path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.335, 2.24, 0.0),
      new THREE.Vector3(s * 0.38, 2.12, 0.01),
      new THREE.Vector3(s * 0.4, 1.8, 0.03),
      new THREE.Vector3(s * 0.41, 1.5, 0.05),
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(path, 40, 0.068, 20, false), sleeveMat));
    const cuffPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.408, 1.6, 0.045),
      new THREE.Vector3(s * 0.411, 1.49, 0.051),
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(cuffPath, 6, 0.071, 20, false), cuffMat));
  });

  // Cordón dorado
  const goldMat = new THREE.MeshStandardMaterial({ map: white, color: new THREE.Color(GOLD), metalness: 1, roughness: 0.32 });
  applyDissolve(goldMat, uniforms);
  const cords = [
    ...[2.16, 2.07, 1.98].flatMap(frogCurves),
    ...edgeCurves(jk.m),
  ];
  // borde superior e inferior del cuello
  [2.352, 2.448].forEach((y) => {
    const pts = [];
    for (let i = 0; i <= 64; i++) {
      const phi = -Math.PI + (TAU * i) / 64;
      const r = Math.abs(phi) < 0.08 ? 0.152 : 0.166;
      pts.push(new THREE.Vector3(Math.sin(phi) * r, y, Math.cos(phi) * r * DEPTH));
    }
    cords.push(new THREE.CatmullRomCurve3(pts, true));
  });
  // puños
  [-1, 1].forEach((s) => {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * TAU;
      pts.push(new THREE.Vector3(s * 0.408 + Math.cos(a) * 0.074, 1.6, 0.045 + Math.sin(a) * 0.074));
    }
    cords.push(new THREE.CatmullRomCurve3(pts, true));
  });
  cords.forEach((curve) => {
    const closed = curve.closed;
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, closed ? 48 : 120, 0.006, 6, closed), goldMat));
  });

  // Botones dorados de los alamares
  const btn = new THREE.InstancedMesh(new THREE.SphereGeometry(0.013, 14, 10), goldMat, 12);
  const mtx = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const sc = new THREE.Vector3(1, 1, 0.6);
  let n = 0;
  [2.16, 2.07, 1.98].forEach((y) => {
    [-0.14, -0.025, 0.025, 0.14].forEach((x) => {
      mtx.compose(onSurface(x, y, 0.085), quat, sc);
      btn.setMatrixAt(n++, mtx);
    });
  });
  group.add(btn);

  group.visible = false;
  return {
    group,
    setReveal(v) {
      uniforms.uReveal.value = v <= 0 ? -0.05 : v * 1.06 - 0.03;
      group.visible = v > 0.001;
    },
  };
}
