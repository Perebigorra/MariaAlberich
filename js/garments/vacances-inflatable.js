import * as THREE from 'three';
import { radiusAt, bustOffset, DEPTH as BODY_DEPTH } from '../form.js';
import { solidMap, makeCanvas, applyDissolve, createDissolveUniforms } from './shared.js';
import { LOOK5 } from './vacances-look5-data.js';

/* =========================================================
   Proyecto 02 · Vacances al Mar, Look 5
   Referencias: ficha técnica (componentes 01, 02 y 03) y fotos del look.
   - Dos cojines hinchables de PVC charol con patrón de camiseta de hombre,
     unidos por los hombros y los costados. Estampado del traje de la ficha.
   - Borde soldado blanco alrededor de cada pieza, con arrugas de tensión.
   - Babero hinchable con langosta, cordón rojo y blanco y su propia válvula.
   Los contornos y estampados salen de la ficha (vacances-look5-data.js
   y las texturas look5-*.jpg). La forma hinchada se calcula aquí.
   ========================================================= */

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;
const softMax = (a, b, k) => (a + b + Math.sqrt((a - b) * (a - b) + k * k)) / 2;

const TEX = (name) => new URL(`../../images/projects/vacances-al-mar/textures/${name}`, import.meta.url).href;

/* ---------- Polígonos ---------- */
function resample(poly, n) {
  const pts = poly.map(([x, y]) => [x, y]);
  const seg = [];
  let total = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    seg.push(l);
    total += l;
  }
  const out = [];
  let i = 0;
  let acc = 0;
  for (let k = 0; k < n; k++) {
    const s = (k / n) * total;
    while (acc + seg[i] < s) { acc += seg[i]; i++; }
    const t = (s - acc) / (seg[i] || 1);
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return { pts: out, length: total };
}

function resampleOpen(path, n) {
  const seg = [];
  let total = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const l = Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]);
    seg.push(l);
    total += l;
  }
  const out = [];
  let i = 0;
  let acc = 0;
  for (let k = 0; k < n; k++) {
    const s = (k / (n - 1)) * total;
    while (i < seg.length - 1 && acc + seg[i] < s) { acc += seg[i]; i++; }
    const t = clamp((s - acc) / (seg[i] || 1), 0, 1);
    out.push([mix(path[i][0], path[i + 1][0], t), mix(path[i][1], path[i + 1][1], t)]);
  }
  return out;
}

// normal hacia fuera de un contorno cerrado antihorario (muestreado)
function outwardNormals(pts) {
  return pts.map((_, k) => {
    const a = pts[(k - 1 + pts.length) % pts.length];
    const b = pts[(k + 1) % pts.length];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    return [dy / l, -dx / l];
  });
}

// cortes con una recta horizontal / vertical
function crossings(poly, value, axis) {
  const res = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const u0 = a[axis];
    const u1 = b[axis];
    if ((u0 <= value && u1 > value) || (u1 <= value && u0 > value)) {
      const t = (value - u0) / (u1 - u0);
      res.push(a[1 - axis] + (b[1 - axis] - a[1 - axis]) * t);
    }
  }
  return res;
}

function table(x0, x1, step, fn, blur = 0) {
  const n = Math.round((x1 - x0) / step) + 1;
  let v = new Float32Array(n);
  for (let i = 0; i < n; i++) v[i] = fn(x0 + i * step);
  if (blur > 0) {
    // suavizado gaussiano: el contorno dibujado a mano tiene pequeñas ondas
    const R = Math.ceil((blur * 2) / step);
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let acc = 0;
      let ws = 0;
      for (let k = -R; k <= R; k++) {
        const w = Math.exp(-((k * step) ** 2) / (blur * blur));
        acc += v[clamp(i + k, 0, n - 1)] * w;
        ws += w;
      }
      out[i] = acc / ws;
    }
    v = out;
  }
  return (x) => {
    const f = clamp((x - x0) / step, 0, n - 1.0001);
    const i = Math.floor(f);
    return v[i] + (v[i + 1] - v[i]) * (f - i);
  };
}

/* Distancia al borde dentro de un polígono (transformada de distancia exacta) */
function distanceField(polys, res = 260) {
  let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
  polys.forEach((p) => p.forEach(([x, y]) => {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }));
  const pad = 0.04;
  x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
  const cell = Math.max(x1 - x0, y1 - y0) / res;
  const w = Math.ceil((x1 - x0) / cell) + 1;
  const h = Math.ceil((y1 - y0) / cell) + 1;

  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  polys.forEach((p) => p.forEach(([x, y], i) => {
    const px = (x - x0) / cell;
    const py = (y1 - y) / cell;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }));
  ctx.fill('evenodd');
  const img = ctx.getImageData(0, 0, w, h).data;

  const INF = 1e20;
  const g = new Float64Array(w * h);
  for (let i = 0; i < w * h; i++) g[i] = img[i * 4] > 127 ? INF : 0;
  const n = Math.max(w, h);
  const f = new Float64Array(n);
  const d = new Float64Array(n);
  const v = new Int32Array(n);
  const z = new Float64Array(n + 1);
  const dt = (len) => {
    let k = 0;
    v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < len; q++) {
      let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
      k++; v[k] = q; z[k] = s; z[k + 1] = INF;
    }
    k = 0;
    for (let q = 0; q < len; q++) {
      while (z[k + 1] < q) k++;
      d[q] = (q - v[k]) * (q - v[k]) + f[v[k]];
    }
  };
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = g[y * w + x];
    dt(h);
    for (let y = 0; y < h; y++) g[y * w + x] = d[y];
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) f[x] = g[y * w + x];
    dt(w);
    for (let x = 0; x < w; x++) g[y * w + x] = Math.sqrt(d[x]) * cell;
  }
  return (x, y) => {
    const fx = clamp((x - x0) / cell, 0, w - 1.001);
    const fy = clamp((y1 - y) / cell, 0, h - 1.001);
    const i = Math.floor(fx);
    const j = Math.floor(fy);
    const tx = fx - i;
    const ty = fy - j;
    const a = g[j * w + i] + (g[j * w + i + 1] - g[j * w + i]) * tx;
    const b = g[(j + 1) * w + i] + (g[(j + 1) * w + i + 1] - g[(j + 1) * w + i]) * tx;
    return a + (b - a) * ty;
  };
}

/* ---------- Malla (anillos × columnas) ---------- */
function ringGeometry(rings, cols, point, { closed = true, flip = false } = {}) {
  const count = rings * cols;
  const pos = new Float32Array(count * 3);
  const uv = new Float32Array(count * 2);
  const tmp = { p: new THREE.Vector3(), u: 0, v: 0 };
  for (let j = 0; j < rings; j++) {
    for (let i = 0; i < cols; i++) {
      point(j, i, tmp);
      const k = j * cols + i;
      pos[k * 3] = tmp.p.x; pos[k * 3 + 1] = tmp.p.y; pos[k * 3 + 2] = tmp.p.z;
      uv[k * 2] = tmp.u; uv[k * 2 + 1] = tmp.v;
    }
  }
  const cells = closed ? cols : cols - 1;
  const idx = new Uint32Array((rings - 1) * cells * 6);
  let n = 0;
  for (let j = 0; j < rings - 1; j++) {
    for (let i = 0; i < cells; i++) {
      const a = j * cols + i;
      const b = j * cols + ((i + 1) % cols);
      const c = a + cols;
      const d = b + cols;
      if (flip) { idx[n++] = a; idx[n++] = c; idx[n++] = b; idx[n++] = b; idx[n++] = c; idx[n++] = d; }
      else { idx[n++] = a; idx[n++] = b; idx[n++] = c; idx[n++] = b; idx[n++] = d; idx[n++] = c; }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeVertexNormals();
  return geo;
}

/* =========================================================
   Pieza delantera y trasera
   ========================================================= */
const ASPECT = 0.62;          // fondo / ancho de la sección elíptica
const Y_ARM = 1.9;            // fin de la costura lateral (empieza la sisa)
const X_TIP = 0.377;          // punta del hombro
const H_OUT = 0.085;          // grosor del inflado hacia fuera
const H_IN = 0.042;           // hacia el cuerpo (aplastado)
const EDGE_D = 0.16;          // distancia al borde en la que el cojín alcanza su grosor
const FLANGE = 0.032;         // ancho del borde soldado

// longitud de arco de la elipse unitaria (1, ASPECT) desde el centro
const ARC_N = 720;
const ARC = (() => {
  const s = new Float64Array(ARC_N + 1);
  let px = 0;
  let pz = ASPECT;
  for (let i = 1; i <= ARC_N; i++) {
    const t = (i / ARC_N) * Math.PI;
    const x = Math.sin(t);
    const z = ASPECT * Math.cos(t);
    s[i] = s[i - 1] + Math.hypot(x - px, z - pz);
    px = x; pz = z;
  }
  return s;
})();
const QUARTER = ARC[ARC_N / 2];
function tFromArc(s) {
  if (s >= ARC[ARC_N]) return Math.PI;
  let lo = 0;
  let hi = ARC_N;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (ARC[m] < s) lo = m; else hi = m;
  }
  const t = (s - ARC[lo]) / (ARC[hi] - ARC[lo]);
  return ((lo + t) / ARC_N) * Math.PI;
}

const prof = (d, D) => {
  const k = 1 - Math.min(d / D, 1);
  return Math.sqrt(1 - k * k);
};

// pliegues anchos donde el cojín se dobla alrededor del cuerpo
const CREASES = [
  { p: [0, 1.5], n: [0.08, 1], w: 0.09, a: 0.006 },
  { p: [0.52, 1.08], n: [0.7, 0.7], w: 0.04, a: 0.011 },
  { p: [-0.5, 1.12], n: [-0.65, 0.75], w: 0.04, a: 0.01 },
  { p: [0.56, 1.7], n: [1, 0.15], w: 0.07, a: 0.008 },
  { p: [-0.57, 1.66], n: [1, -0.12], w: 0.07, a: 0.008 },
  { p: [0.25, 1.95], n: [0.9, -0.4], w: 0.04, a: 0.006 },
];
function creases(X, Y, side) {
  let v = 0;
  for (const c of CREASES) {
    const l = Math.hypot(c.n[0], c.n[1]);
    const dist = ((X * side - c.p[0]) * c.n[0] + (Y - c.p[1]) * c.n[1]) / l;
    v += c.a * Math.exp(-(dist * dist) / (c.w * c.w));
  }
  return v;
}

function buildPanel(piece, side, map, mats, store) {
  const poly = piece.outline;
  const field = distanceField([poly]);
  // ancho de cada fila (por debajo de la sisa) y altura del borde superior, suavizados
  const halfW = table(0.6, 2.5, 0.004, (y) => {
    const c = crossings(poly, Math.min(y, Y_ARM - 0.02), 1);
    if (c.length < 2) return 0.7;
    return (Math.max(...c) - Math.min(...c)) / 2;
  }, 0.12);
  const topAt = table(-0.95, 0.95, 0.004, (x) => {
    const c = crossings(poly, x, 0);
    return c.length ? Math.max(...c) : 0;
  }, 0.03);

  // superficie media: elipse por filas, convergencia en el hombro y apoyo en el cuerpo
  function mid(X, Y, hin, out) {
    const hw = halfW(Y);
    const a = hw / QUARTER;
    const b = a * ASPECT;
    const t = Math.sign(X) * tFromArc(Math.abs(X) / a);
    const x = a * Math.sin(t);
    let z = b * Math.cos(t);
    // en la costura del hombro delante y detrás se juntan; en la sisa se acercan sin cerrarla
    const dTop = topAt(X) - Y;
    const shoulder = 1 - smooth(X_TIP - 0.06, X_TIP + 0.1, Math.abs(X));
    const fArm = Y > Y_ARM - 0.1 ? 0.42 + 0.58 * smooth(0, 0.22, dTop) : 1;
    z *= mix(fArm, smooth(0, 0.28, dTop), shoulder);
    // el torso termina en la cadera (y = 1.24): se desvanece antes para no dejar un escalón
    const r = Y >= 1.24 ? radiusAt(Y) * smooth(1.24, 1.36, Y) : 0;
    if (Math.abs(x) < r + 0.02) {
      let zb = BODY_DEPTH * Math.sqrt(Math.max(0, r * r - x * x));
      if (side > 0) zb += bustOffset(x, Y);
      const zbe = (zb + hin + 0.014) * smooth(r + 0.02, r - 0.06, Math.abs(x));
      if (zbe > 0) z = softMax(z, zbe, 0.12 * zbe);
    }
    out.set(side > 0 ? x : -x, Y, side * z);
    out.t = t;
    return out;
  }

  const thick = (X, Y, d, s) => {
    const pr = prof(d, EDGE_D);
    const lump = 1 + 0.07 * Math.sin(X * 7.3 + Y * 3.1) * Math.sin(Y * 5.2 - X * 2.4);
    // arrugas de tensión junto a la soldadura
    const edge = 0.0042 * Math.sin((s / 0.12) * Math.PI * 2 + d * 16) * smooth(0.008, 0.04, d) * Math.exp(-d / 0.075);
    const out = H_OUT * pr * lump + edge - creases(X, Y, side) * pr;
    return { out: Math.max(0, out), in: H_IN * pr };
  };

  const toUV = (X, Y, o) => {
    o.u = (piece.cx + X * piece.S) / piece.w;
    o.v = 1 - (piece.top + (piece.yTop - Y) * piece.S) / piece.h;
  };

  const C = [0, 1.55];
  const NB = 360;
  const { pts: B, length: L } = resample(poly, NB);
  const nb = outwardNormals(B);

  const A = new THREE.Vector3();
  const Bv = new THREE.Vector3();
  const M = new THREE.Vector3();
  const n = new THREE.Vector3();
  const e = 0.004;

  // cara exterior con detalle; la interior (casi nunca visible) con la mitad de resolución.
  // Las dos comparten los puntos de la costura.
  const facePoint = (sign, nr, step) => (j, i, o) => {
    const rho = 1 - Math.pow(1 - j / (nr - 1), 1.7);
    const k = i * step;
    const X = C[0] + (B[k][0] - C[0]) * rho;
    const Y = C[1] + (B[k][1] - C[1]) * rho;
    const d = j === nr - 1 ? 0 : field(X, Y);
    const th = thick(X, Y, d, (k / NB) * L);
    mid(X, Y, th.in, M);
    mid(X + e, Y, th.in, A);
    mid(X, Y + e, th.in, Bv);
    A.sub(M);
    Bv.sub(M);
    n.crossVectors(A, Bv).normalize();
    if (n.z * side < 0) n.negate();
    o.p.copy(M).addScaledVector(n, sign > 0 ? th.out : -th.in);
    toUV(X, Y, o);
  };

  // anillos hacia fuera y columnas antihorarias: hay que invertir la cara exterior
  const outer = ringGeometry(44, NB, facePoint(1, 44, 1), { flip: true });
  const inner = ringGeometry(22, NB / 2, facePoint(-1, 22, 2));

  const outerMesh = new THREE.Mesh(outer, mats.print(map));
  outerMesh.castShadow = true;
  const innerMesh = new THREE.Mesh(inner, mats.inside);

  // borde soldado: aleta que sale de la costura
  const seam = new THREE.Vector3();
  const out3 = new THREE.Vector3();
  const radial = new THREE.Vector3();
  const flange = ringGeometry(3, NB, (j, i, o) => {
    const [X, Y] = B[i];
    mid(X, Y, 0, seam);
    const t = seam.t;
    // dirección hacia fuera tomada desde dentro de la pieza (fuera del contorno la
    // superficie media no está definida con sentido)
    mid(X - nb[i][0] * 0.012, Y - nb[i][1] * 0.012, 0, out3);
    out3.subVectors(seam, out3).normalize();
    radial.set(seam.x, 0, seam.z).normalize();
    const sideness = smooth(0.55, 0.95, Math.abs(Math.sin(t))) * (Y < Y_ARM + 0.02 ? 1 : 0.25);
    out3.addScaledVector(radial, sideness * 6).normalize();
    const w = (j / 2) * FLANGE;
    const wave = 0.0025 * Math.sin((i / NB) * L * 70) * (j / 2);
    o.p.copy(seam).addScaledVector(out3, w);
    o.p.z += side * 0.0015 + wave;
    o.u = 0.5; o.v = 0.5;
  });
  const flangeMesh = new THREE.Mesh(flange, mats.flange);

  store.outer.push({ geo: outer });
  return {
    meshes: [outerMesh, innerMesh, flangeMesh],
    surfaceAt(X, Y) {
      const d = field(X, Y);
      const th = thick(X, Y, d, 0);
      mid(X, Y, th.in, M);
      mid(X + e, Y, th.in, A);
      mid(X, Y + e, th.in, Bv);
      A.sub(M); Bv.sub(M);
      n.crossVectors(A, Bv).normalize();
      if (n.z * side < 0) n.negate();
      return { p: M.clone().addScaledVector(n, th.out), n: n.clone() };
    },
  };
}

/* =========================================================
   Babero: se apoya sobre la silueta de las piezas (como una tela tensa)
   ========================================================= */
const BIB_H = 0.052;
const BIB_DROP = 0.0;
const ANCHOR_Y = 2.35;        // altura de la base del cuello: aquí se cuelga la línea central del babero

/* Secciones verticales (planos x = cte) de la silueta exterior de las piezas.
   El babero cuelga de cada sección como una tela: la línea Y = 0 del babero
   (centro del cuello) queda en lo más alto, lo de debajo cae por delante
   y las puntas pasan por encima del hombro hacia la espalda. */
function supportSections(geos) {
  const NX = 97;
  const X0 = -0.6;
  const DX = 1.2 / (NX - 1);
  const bins = Array.from({ length: NX }, () => []);
  const add = (x, y, z) => {
    const f = (x - X0) / DX;
    const k = Math.round(f);
    for (let q = k - 2; q <= k + 2; q++) if (q >= 0 && q < NX) bins[q].push([z, y]);
  };
  geos.forEach(({ geo }) => {
    const p = geo.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) if (p[i + 1] > 1.3) add(p[i], p[i + 1], p[i + 2]);
  });
  // cuello del maniquí (hasta la base de la cabeza)
  for (let k = 0; k < NX; k++) {
    const x = X0 + k * DX;
    for (let y = 2.28; y <= 2.42; y += 0.01) {
      const r = radiusAt(y) + 0.01;
      if (Math.abs(x) >= r) continue;
      const z = BODY_DEPTH * Math.sqrt(r * r - x * x);
      bins[k].push([z, y], [-z, y]);
    }
  }

  const sections = bins.map((pts) => {
    pts.sort((u, v) => u[0] - v[0] || u[1] - v[1]);
    // envolvente superior (de la espalda al frente)
    const up = [];
    for (const p of pts) {
      while (up.length >= 2) {
        const o = up[up.length - 2];
        const q = up[up.length - 1];
        if ((q[0] - o[0]) * (p[1] - o[1]) - (q[1] - o[1]) * (p[0] - o[0]) >= 0) up.pop(); else break;
      }
      up.push(p);
    }
    const chain = up.reverse(); // del frente a la espalda
    // caída vertical por delante y por detrás
    chain.unshift([chain[0][0], 0.5]);
    chain.push([chain[chain.length - 1][0], 0.5]);
    const s = [0];
    for (let i = 1; i < chain.length; i++) s.push(s[i - 1] + Math.hypot(chain[i][0] - chain[i - 1][0], chain[i][1] - chain[i - 1][1]));
    // origen: por delante, a la altura de la base del cuello (o en lo más alto si no llega)
    let top = 0;
    chain.forEach((p, i) => { if (p[1] > chain[top][1]) top = i; });
    let s0 = s[top];
    for (let i = 1; i <= top; i++) {
      if (chain[i][1] >= ANCHOR_Y) {
        const t = (ANCHOR_Y - chain[i - 1][1]) / (chain[i][1] - chain[i - 1][1]);
        s0 = s[i - 1] + (s[i] - s[i - 1]) * t;
        break;
      }
    }
    return { chain, s: s.map((v) => s0 - v) }; // s > 0 hacia delante
  });

  const evalSection = ({ chain, s }, d) => {
    // s decrece a lo largo de la cadena
    let i = 1;
    while (i < chain.length - 1 && s[i] > d) i++;
    const t = clamp((s[i - 1] - d) / (s[i - 1] - s[i] || 1), 0, 1);
    const a = chain[i - 1];
    const b = chain[i];
    const dz = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dz, dy) || 1;
    return { z: mix(a[0], b[0], t), y: mix(a[1], b[1], t), nz: dy / l, ny: -dz / l };
  };

  return (x, d) => {
    const f = clamp((x - X0) / DX, 0, NX - 1);
    const k0 = Math.floor(f);
    const t = f - k0;
    const acc = { z: 0, y: 0, nz: 0, ny: 0 };
    let ws = 0;
    for (let q = -5; q <= 6; q++) {
      const k = clamp(k0 + q, 0, NX - 1);
      const w = Math.exp(-((q - t) ** 2) / 9);
      const c = evalSection(sections[k], d);
      acc.z += c.z * w; acc.y += c.y * w; acc.nz += c.nz * w; acc.ny += c.ny * w;
      ws += w;
    }
    acc.z /= ws; acc.y /= ws;
    const l = Math.hypot(acc.nz, acc.ny) || 1;
    acc.nz /= l; acc.ny /= l;
    return acc;
  };
}

function buildBib(support, map, mats) {
  const bib = LOOK5.bib;
  const NS = 240;
  const NR = 30;
  const inner = resampleOpen(bib.inner, NS);
  const outer = resampleOpen(bib.outer, NS);
  const field = distanceField([[...bib.outer, ...bib.inner.slice().reverse()]], 220);

  const place = (X, Y, h, out, nOut) => {
    const c = support(X, -Y + BIB_DROP);
    out.set(X, c.y + c.ny * (h + 0.008), c.z + c.nz * (h + 0.008));
    if (nOut) nOut.set(0, c.ny, c.nz);
    return out;
  };
  const thick = (X, Y, d, s) => {
    const pr = prof(d, 0.1);
    const edge = 0.003 * Math.sin((s / 0.06) * Math.PI * 2 + d * 30) * smooth(0.004, 0.02, d) * Math.exp(-d / 0.05);
    return Math.max(0, BIB_H * pr * (1 + 0.06 * Math.sin(X * 9 + Y * 5)) + edge);
  };
  const toUV = (X, Y, o) => {
    o.u = (bib.hx + X * bib.S) / bib.w;
    o.v = 1 - (bib.hy - Y * bib.S) / bib.h;
  };

  // longitud de arco del borde, para las arrugas
  const sOf = (i, j) => (j < NR / 2 ? i / NS : 1 + i / NS);

  const face = (sign, nr, step) => (j, i, o) => {
    const t = 0.5 - 0.5 * Math.cos((Math.PI * j) / (nr - 1));
    const k = Math.min(NS - 1, i * step);
    const X = mix(inner[k][0], outer[k][0], t);
    const Y = mix(inner[k][1], outer[k][1], t);
    const edgeRing = j === 0 || j === nr - 1 || k === 0 || k === NS - 1;
    const d = edgeRing ? 0 : field(X, Y);
    const h = sign > 0 ? 0.006 + thick(X, Y, d, sOf(k, j < nr / 2 ? 0 : NR)) : 0.006 - 0.004 * prof(d, 0.1);
    place(X, Y, h, o.p);
    toUV(X, Y, o);
  };
  const outerGeo = ringGeometry(NR, NS, face(1, NR, 1), { closed: false, flip: true });
  const innerGeo = ringGeometry(16, NS / 2 + 1, face(-1, 16, 2), { closed: false });
  const meshes = [new THREE.Mesh(outerGeo, mats.print(map)), new THREE.Mesh(innerGeo, mats.bibInside)];
  meshes[0].castShadow = true;

  // contorno completo: exterior + interior (cerrado por las puntas)
  const loop = [...outer, ...inner.slice().reverse()];
  const { pts: L } = resample(loop, 640);
  const nb = outwardNormals(L);
  const tmp = new THREE.Vector3();

  // ribete blanco soldado fuera del cordón
  const flange = ringGeometry(2, L.length, (j, i, o) => {
    const w = j * 0.016;
    place(L[i][0] + nb[i][0] * w, L[i][1] + nb[i][1] * w, 0.004, o.p);
    o.u = 0.5; o.v = 0.5;
  });
  meshes.push(new THREE.Mesh(flange, mats.flange));

  // cordón rojo y blanco sobre la costura
  const cordPts = L.map(([X, Y]) => place(X, Y, 0.009, new THREE.Vector3()));
  const cordCurve = new THREE.CatmullRomCurve3(cordPts, true, 'centripetal');
  const cordGeo = new THREE.TubeGeometry(cordCurve, 640, 0.0068, 6, true);
  const cordLen = cordCurve.getLength();
  meshes.push(new THREE.Mesh(cordGeo, mats.cord(cordLen)));

  return {
    meshes,
    surfaceAt(X, Y) {
      const d = field(X, Y);
      const n = new THREE.Vector3();
      const p = place(X, Y, 0.006 + thick(X, Y, d, 0), tmp.clone(), n);
      return { p, n };
    },
  };
}

/* ---------- Válvula de inflado ---------- */
function valve(mat, p, n) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.022, 0.006, 24), mat);
  base.position.y = 0.002;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0095, 0.024, 18), mat);
  neck.position.y = 0.016;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0105, 0.007, 18), mat);
  cap.position.y = 0.03;
  g.add(base, neck, cap);
  g.position.copy(p);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n.clone().normalize());
  return g;
}

/* =========================================================
   Ensamblado
   ========================================================= */
export function createVacancesInflatable({ renderer }) {
  const group = new THREE.Group();
  const uniforms = createDissolveUniforms();
  const white = solidMap();
  const loader = new THREE.TextureLoader();
  const aniso = renderer ? renderer.capabilities.getMaxAnisotropy() : 4;
  const load = (name) => {
    const t = loader.load(TEX(name));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = aniso;
    return t;
  };

  const pvc = (extra) => {
    const m = new THREE.MeshPhysicalMaterial({
      map: white,
      roughness: 0.2,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.07,
      envMapIntensity: 1,
      ...extra,
    });
    applyDissolve(m, uniforms);
    return m;
  };

  const cordMap = (() => {
    const c = makeCanvas(64, 32);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f7f3ee';
    ctx.fillRect(0, 0, 64, 32);
    ctx.fillStyle = '#d6402c';
    for (let x = -64; x < 128; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0); ctx.lineTo(x + 16, 0); ctx.lineTo(x + 32, 32); ctx.lineTo(x + 16, 32);
      ctx.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  const mats = {
    print: (map) => pvc({ map }),
    inside: pvc({ color: 0x5b88c6, side: THREE.FrontSide }),
    bibInside: pvc({ color: 0xe9e2c8 }),
    flange: pvc({ color: 0xf2f4f6, roughness: 0.16, side: THREE.DoubleSide }),
    cord: (len) => {
      const t = cordMap.clone();
      t.repeat.set(len / 0.014, 1);
      t.needsUpdate = true;
      return pvc({ map: t, roughness: 0.45, clearcoat: 0.2 });
    },
  };
  const valveMat = pvc({ color: 0x141414, roughness: 0.25 });

  const store = { outer: [] };
  const front = buildPanel(LOOK5.front, 1, load('look5-front.jpg'), mats, store);
  const back = buildPanel(LOOK5.back, -1, load('look5-back.jpg'), mats, store);
  [...front.meshes, ...back.meshes].forEach((m) => group.add(m));

  const support = supportSections(store.outer);
  const bib = buildBib(support, load('look5-bib.jpg'), mats);
  bib.meshes.forEach((m) => group.add(m));

  // válvulas: en la corbata y en el cuerpo de la langosta
  const f = LOOK5.front;
  const tieX = (338 - f.cx) / f.S;
  const tieY = f.yTop - (330 - f.top) / f.S;
  const tv = front.surfaceAt(tieX, tieY);
  group.add(valve(valveMat, tv.p, tv.n));
  const lv = bib.surfaceAt(0.003, -0.5);
  group.add(valve(valveMat, lv.p, lv.n));

  group.visible = false;
  return {
    group,
    setReveal(v) {
      uniforms.uReveal.value = v <= 0 ? -0.05 : v * 1.06 - 0.03;
      group.visible = v > 0.001;
    },
  };
}
