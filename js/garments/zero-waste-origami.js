import * as THREE from 'three';
import { radiusAt, surfacePoint } from '../form.js';
import {
  TAU, makeCanvas, toTexture, mapper, createSurface, lerpTable, solidMap,
  applyDissolve, createDissolveUniforms,
} from './shared.js';

/* =========================================================
   Proyecto 04 · Zero Waste — Look 8
   Basado en las fotos (no hay ficha técnica: se construye solo con pliegues):
   - Vestido largo tipo pichi, de un solo rectángulo plegado
   - Chaqueta simétrica con alas angulares sobre los hombros
   - Tafetán beige rígido, como el papel
   - Tira naranja al cuello para ajustarlo al cuerpo
   Pocas caras y sombreado plano para que se lean los pliegues.
   ========================================================= */

const TAFFETA = 0xd9d1bc;
const ORANGE = 0xf07a1e;

// pliegues verticales: alterna crestas y valles (origami)
const pleat = (phi, amp) => amp * Math.abs(((phi * 7 / Math.PI) % 2 + 2) % 2 - 1);

/* ---------- Vestido ---------- */
const D_Y0 = 0.34;
const D_Y1 = 2.12;
const dressTopFront = 2.1;
const dressTopBack = 1.72;

function dressRadius(phi, y) {
  const base = y >= 1.26 ? radiusAt(y) + 0.02 : radiusAt(1.26) + 0.02 + (1.26 - y) * 0.06;
  const k = y < 1.3 ? 1 : Math.max(0, (1.7 - y) / 0.4);
  return base + pleat(phi, 0.035) * k;
}

function dressMask() {
  const W = 512;
  const H = 512;
  const m = mapper(W, H, D_Y0, D_Y1);
  const c = makeCanvas(W, H);
  const k = c.getContext('2d');
  k.fillStyle = '#000';
  k.fillRect(0, 0, W, H);
  k.fillStyle = '#fff';
  k.beginPath();
  for (let i = 0; i <= 120; i++) {
    const phi = -Math.PI + (TAU * i) / 120;
    const f = Math.pow(Math.max(0, Math.cos(phi)), 1.6); // 1 delante, 0 detrás
    let top = dressTopBack + (dressTopFront - dressTopBack) * f;
    if (Math.abs(phi) < 0.5) top = dressTopFront - Math.abs(phi) * 0.08; // peto
    const x = m.px(phi);
    const y = m.py(top);
    if (i) k.lineTo(x, y); else k.moveTo(x, y);
  }
  // bajo ligeramente asimétrico, con la abertura delantera
  for (let i = 120; i >= 0; i--) {
    const phi = -Math.PI + (TAU * i) / 120;
    k.lineTo(m.px(phi), m.py(D_Y0 + 0.03 * Math.sin(phi * 3)));
  }
  k.closePath();
  k.fill();
  k.fillStyle = '#000';
  k.beginPath();
  k.moveTo(m.px(-0.05), m.py(D_Y0));
  k.lineTo(m.px(0.03), m.py(0.95));
  k.lineTo(m.px(0.14), m.py(D_Y0));
  k.closePath();
  k.fill();
  return c;
}

/* ---------- Chaqueta con alas ---------- */
const J_Y0 = 1.32;
const J_Y1 = 2.33;
const WING = [[2.33, 0.03], [2.22, 0.16], [2.05, 0.36], [1.85, 0.44], [1.6, 0.36], [1.32, 0.16]];

function jacketRadius(phi, y) {
  const base = radiusAt(Math.max(y, 1.3)) + 0.035;
  const side = Math.exp(-Math.pow((Math.abs(phi) - Math.PI / 2) / 0.75, 2));
  return base + lerpTable(WING, y) * side + pleat(phi * 0.6, 0.03);
}

function jacketMask() {
  const W = 512;
  const H = 512;
  const m = mapper(W, H, J_Y0, J_Y1);
  const c = makeCanvas(W, H);
  const k = c.getContext('2d');
  k.fillStyle = '#fff';
  k.fillRect(0, 0, W, H);
  k.fillStyle = '#000';
  // bajo en picos, como los pliegues del papel
  k.beginPath();
  k.moveTo(0, H);
  for (let i = 0; i <= 24; i++) {
    const phi = -Math.PI + (TAU * i) / 24;
    const tip = i % 2 === 0 ? 0 : 0.16;
    const sideLift = 0.3 * Math.pow(Math.cos(phi), 2);
    k.lineTo(m.px(phi), m.py(J_Y0 + tip + sideLift));
  }
  k.lineTo(W, H);
  k.closePath();
  k.fill();
  // abertura delantera en V que deja ver el peto
  k.beginPath();
  k.moveTo(m.px(-0.36), m.py(J_Y1));
  k.lineTo(m.px(0.36), m.py(J_Y1));
  k.lineTo(m.px(0.2), m.py(1.55));
  k.lineTo(m.px(-0.2), m.py(1.55));
  k.closePath();
  k.fill();
  return c;
}

/* ---------- Ensamblado ---------- */
export function createZeroWasteOrigami({ renderer }) {
  const group = new THREE.Group();
  const uniforms = createDissolveUniforms();
  const white = solidMap();

  const paper = (alpha) => new THREE.MeshStandardMaterial({
    map: white,
    color: new THREE.Color(TAFFETA),
    alphaMap: toTexture(alpha, { renderer }),
    alphaTest: 0.5,
    roughness: 0.5,
    metalness: 0,
    flatShading: true,
    side: THREE.DoubleSide,
  });

  const dressMat = paper(dressMask());
  applyDissolve(dressMat, uniforms);
  group.add(new THREE.Mesh(
    createSurface({ y0: D_Y0, y1: D_Y1, segU: 56, segV: 26, radius: dressRadius, bust: true }),
    dressMat
  ));

  const jacketMat = paper(jacketMask());
  applyDissolve(jacketMat, uniforms);
  group.add(new THREE.Mesh(
    createSurface({ y0: J_Y0, y1: J_Y1, segU: 24, segV: 11, radius: jacketRadius, bust: false }),
    jacketMat
  ));

  // Tira naranja: del peto, alrededor del cuello
  const strapMat = new THREE.MeshStandardMaterial({ map: white, color: new THREE.Color(ORANGE), roughness: 0.6 });
  applyDissolve(strapMat, uniforms);
  [1, -1].forEach((s) => {
    const pts = [
      [s * 0.12, 2.1, 0.03], [s * 0.2, 2.25, 0.04], [s * 0.45, 2.36, 0.05],
      [s * 1.3, 2.4, 0.06], [s * 2.2, 2.36, 0.05], [s * 2.9, 2.3, 0.04], [s * Math.PI, 2.29, 0.04],
    ].map(([phi, y, lift]) => {
      const p = surfacePoint(phi, y, lift);
      return new THREE.Vector3(p.x, p.y, p.z);
    });
    group.add(new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.012, 6, false),
      strapMat
    ));
  });

  group.visible = false;
  return {
    group,
    setReveal(v) {
      uniforms.uReveal.value = v <= 0 ? -0.05 : v * 1.06 - 0.03;
      group.visible = v > 0.001;
    },
  };
}
