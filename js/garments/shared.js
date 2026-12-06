import * as THREE from 'three';
import { DEPTH, radiusAt, bustOffset } from '../form.js';

/* =========================================================
   Utilidades compartidas por todas las prendas
   ========================================================= */

export const TAU = Math.PI * 2;

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function toTexture(canvas, { srgb = false, renderer } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  if (renderer) tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

// Promedia las normales de vértices que comparten posición (costura del cilindro)
export function smoothSeam(geometry) {
  geometry.computeVertexNormals();
  const pos = geometry.attributes.position;
  const nor = geometry.attributes.normal;
  const groups = new Map();
  for (let i = 0; i < pos.count; i++) {
    // redondeo a enteros (+ 0 convierte -0 en 0): con toFixed, -0.00000001 daba "-0.0000"
    // y la costura del centro trasero no se unía, dejando una arista de luz
    const k = `${Math.round(pos.getX(i) * 1e4) + 0}|${Math.round(pos.getY(i) * 1e4) + 0}|${Math.round(pos.getZ(i) * 1e4) + 0}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(i);
  }
  const n = new THREE.Vector3();
  for (const idx of groups.values()) {
    if (idx.length < 2) continue;
    n.set(0, 0, 0);
    idx.forEach((i) => { n.x += nor.getX(i); n.y += nor.getY(i); n.z += nor.getZ(i); });
    n.normalize();
    idx.forEach((i) => nor.setXYZ(i, n.x, n.y, n.z));
  }
  nor.needsUpdate = true;
}

/*
  Capa que envuelve el torso. Desplaza la superficie `offset` en la normal
  del perfil, así la prenda queda por encima también en la pendiente del hombro.
  `profile(y)` puede devolver { r, depth } para salirse del torso (faldas).
  UV: u = 0.5 + phi / 2π (0.5 es el frente), v = (y - y0) / (y1 - y0)
*/
export function createShell({ y0, y1, offset = 0.01, segU = 192, segV = 140, profile }) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let j = 0; j <= segV; j++) {
    const v = j / segV;
    const yBase = y0 + (y1 - y0) * v;

    let r;
    let y = yBase;
    let depth = DEPTH;

    if (profile) {
      const p = profile(yBase);
      r = p.r;
      depth = p.depth ?? DEPTH;
      if (p.y !== undefined) y = p.y;
    } else {
      // normal del perfil en el plano (r, y)
      const h = 0.002;
      const dr = (radiusAt(yBase + h) - radiusAt(yBase - h)) / (2 * h);
      const len = Math.hypot(1, dr);
      r = radiusAt(yBase) + offset / len;
      y = yBase - (offset * dr) / len;
    }

    for (let i = 0; i <= segU; i++) {
      const u = i / segU;
      const phi = (u - 0.5) * TAU;
      const x = Math.sin(phi) * r;
      let z = Math.cos(phi) * r * depth;
      if (z > 0) z += bustOffset(x, yBase);
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  const row = segU + 1;
  for (let j = 0; j < segV; j++) {
    for (let i = 0; i < segU; i++) {
      const a = j * row + i;
      const b = a + 1;
      const c = a + row;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  smoothSeam(geo);
  return geo;
}

// Convierte (phi, y) a píxeles de una textura de la capa
export function mapper(W, H, y0, y1) {
  return {
    px: (phi) => (0.5 + phi / TAU) * W,
    py: (y) => (1 - (y - y0) / (y1 - y0)) * H,
    // píxeles por unidad de mundo en x (frente) e y, alrededor de un punto
    scale: (x, y) => {
      const r = radiusAt(y);
      const dphi = 1 / Math.sqrt(Math.max(1e-4, r * r - x * x));
      return { sx: (W / TAU) * dphi, sy: H / (y1 - y0) };
    },
  };
}

/* ---------- Ruido para el efecto de aparición ---------- */
let noiseTex = null;

export function dissolveNoise() {
  if (noiseTex) return noiseTex;
  const S = 256;
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(S, S);
  const vals = new Float32Array(S * S);

  const octave = (cells, amp) => {
    const g = [];
    for (let i = 0; i < cells * cells; i++) g.push(Math.random());
    const at = (x, y) => g[((y % cells) * cells) + (x % cells)];
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const fx = (x / S) * cells;
        const fy = (y / S) * cells;
        const ix = Math.floor(fx);
        const iy = Math.floor(fy);
        const tx = fx - ix;
        const ty = fy - iy;
        const sx = tx * tx * (3 - 2 * tx);
        const sy = ty * ty * (3 - 2 * ty);
        const a = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * sx;
        const b = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * sx;
        vals[y * S + x] += (a + (b - a) * sy) * amp;
      }
    }
  };
  octave(4, 0.55);
  octave(8, 0.3);
  octave(32, 0.15);

  let min = Infinity;
  let max = -Infinity;
  for (const v of vals) { min = Math.min(min, v); max = Math.max(max, v); }
  for (let i = 0; i < vals.length; i++) {
    const v = Math.round(((vals[i] - min) / (max - min)) * 255);
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  noiseTex = new THREE.CanvasTexture(c);
  noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping;
  return noiseTex;
}

/*
  Añade al material un "disolver": los fragmentos aparecen según el ruido
  y el borde que avanza brilla en dorado. El material necesita `map`.
*/
export function applyDissolve(material, uniforms) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uReveal = uniforms.uReveal;
    shader.uniforms.uNoise = uniforms.uNoise;
    shader.uniforms.uEdge = uniforms.uEdge;
    shader.fragmentShader =
      'uniform float uReveal;\nuniform sampler2D uNoise;\nuniform vec3 uEdge;\n' +
      shader.fragmentShader
        .replace(
          '#include <alphatest_fragment>',
          `#include <alphatest_fragment>
          float dn = texture2D(uNoise, vMapUv * vec2(4.0, 2.0)).r;
          if (dn > uReveal) discard;
          float dEdge = (1.0 - smoothstep(0.0, 0.05, uReveal - dn)) * step(uReveal, 0.999);`
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          totalEmissiveRadiance += uEdge * dEdge * 1.4;`
        );
  };
  material.customProgramCacheKey = () => 'dissolve';
}

export function createDissolveUniforms() {
  return {
    uReveal: { value: -0.05 },
    uNoise: { value: dissolveNoise() },
    uEdge: { value: new THREE.Color(0xf2d58a) },
  };
}

/*
  Superficie libre alrededor del maniquí: el radio puede variar con el
  ángulo (prendas hinchables, piezas abombadas). radius(phi, y) y depth(y).
*/
export function createSurface({ y0, y1, segU = 192, segV = 120, radius, depth = () => DEPTH, bust = true }) {
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let j = 0; j <= segV; j++) {
    const v = j / segV;
    const y = y0 + (y1 - y0) * v;
    const d = depth(y);
    for (let i = 0; i <= segU; i++) {
      const u = i / segU;
      const phi = (u - 0.5) * TAU;
      const r = radius(phi, y);
      const x = Math.sin(phi) * r;
      let z = Math.cos(phi) * r * d;
      if (bust && z > 0) z += bustOffset(x, y);
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }
  const row = segU + 1;
  for (let j = 0; j < segV; j++) {
    for (let i = 0; i < segU; i++) {
      const a = j * row + i;
      indices.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  smoothSeam(geo);
  return geo;
}

// Textura blanca mínima: las piezas de color liso la necesitan para el disolver
export function solidMap() {
  const c = makeCanvas(4, 4);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, 4, 4);
  return new THREE.CanvasTexture(c);
}

// Interpolación lineal de una tabla [[y, valor], ...] ordenada por y descendente o ascendente
export function lerpTable(table, y) {
  const t = table[0][0] < table[table.length - 1][0] ? table : [...table].reverse();
  if (y <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) {
    if (y <= t[i][0]) {
      const [y0, v0] = t[i - 1];
      const [y1, v1] = t[i];
      const k = (y - y0) / (y1 - y0);
      return v0 + (v1 - v0) * (k * k * (3 - 2 * k));
    }
  }
  return t[t.length - 1][1];
}
