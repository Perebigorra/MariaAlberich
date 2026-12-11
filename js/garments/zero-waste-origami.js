import * as THREE from 'three';
import { radiusAt, bustOffset, DEPTH } from '../form.js';
import { makeCanvas, solidMap, applyDissolve, createDissolveUniforms } from './shared.js';

/* =========================================================
   Proyecto 04 · Zero Waste, Look 8
   Referencias: fotos del look en tafetán y prototipo en papel.
   - Capa: canesú plano sobre los hombros (hombro recto), espalda en dos
     mitades que se cruzan y dejan un escote en V, costados largos con el
     bajo en punta y delanteros con solapas en triángulo que se encuentran
     en el centro del pecho y pliegues en abanico debajo.
   - Pichi largo: peto con tira naranja al cuello, falda cruzada con el
     borde en diagonal y una solapa plegada en abanico delante.
   Cada pieza es un plano de tafetán con sus pliegues modelados en la malla
   (aristas vivas, facetas planas): la construcción se lee a simple vista.
   ========================================================= */

const TAFFETA = '#c9bda2';
const ORANGE = 0xf26a1b;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const _w = new THREE.Vector3();
const _a = new THREE.Vector3();

function segDist3(p, a, b) {
  _a.subVectors(b, a);
  _w.subVectors(p, a);
  const t = clamp(_w.dot(_a) / (_a.lengthSq() || 1));
  return _w.addScaledVector(_a, -t).length();
}

/* ---------- Pliegues ----------
   crease: arista (a > 0 cresta hacia fuera, a < 0 valle) a lo largo de un
   segmento. El perfil es cóncavo y la arista se redondea apenas (r) para que
   la malla no dibuje dientes de sierra. */
function crease(a, b, w, amp, r = 0.005) {
  return (p) => {
    const d = segDist3(p, a, b);
    const dd = Math.sqrt(d * d + r * r) - r;
    return amp * Math.pow(clamp(1 - dd / w), 1.15);
  };
}

/* fan: abanico de pliegues alternos (cresta, valle...) que salen de un vértice,
   como un plegado en acordeón. Cada sector es un plano exacto que pasa por el
   vértice; las aristas se redondean apenas (h, en metros) para no dibujar dientes. */
function fan({ apex, from, to, normal, n, k, h = 0.005, rMax = 1.2 }) {
  const e1 = from.clone().sub(apex).normalize();
  const e2 = new THREE.Vector3().crossVectors(normal.clone().normalize(), e1).normalize();
  const tv = to.clone().sub(apex);
  let a1 = Math.atan2(tv.dot(e2), tv.dot(e1));
  const sgn = Math.sign(a1) || 1;
  a1 = Math.abs(a1);
  const dA = a1 / n;
  const sD = Math.sin(dA);
  // los rayos de los extremos no se levantan; los interiores alternan cresta y valle
  const sign = (j) => (j <= 0 || j >= n ? 0 : (j % 2 ? 1 : -1));
  const plane = (j, th) => (sign(j) * Math.sin((j + 1) * dA - th) + sign(j + 1) * Math.sin(th - j * dA)) / sD;
  const smin = (x, y) => {
    const q = clamp(0.5 + (0.5 * (y - x)) / h);
    return y + (x - y) * q - h * q * (1 - q);
  };
  const w = new THREE.Vector3();
  return (p) => {
    w.subVectors(p, apex);
    const rho = w.length();
    const th = Math.atan2(w.dot(e2), w.dot(e1)) * sgn;
    if (th <= 0 || th >= a1) return 0;
    const j = Math.min(n - 1, Math.floor(th / dA));
    const own = plane(j, th) * rho;
    const bnd = th - j * dA < dA / 2 ? j : j + 1;
    const nbj = bnd === j ? j - 1 : j + 1;
    let val = own;
    if (nbj >= 0 && nbj < n && sign(bnd) !== 0) {
      const nb = plane(nbj, th) * rho;
      val = sign(bnd) > 0 ? smin(own, nb) : -smin(-own, -nb);
    }
    return k * val * (1 - smooth(rMax * 0.75, rMax, rho));
  };
}

const sum = (...fs) => (p, u, v) => fs.reduce((s, f) => s + f(p, u, v), 0);

/* El tejido nunca atraviesa el maniquí: si un punto queda dentro del torso
   (más un margen), se empuja hacia fuera. */
function clearBody(p, m) {
  if (p.y < 1.24 || p.y > 2.52) return;
  const r = radiusAt(p.y);
  const rx = r + m;
  const rz = r * DEPTH + m;
  const b = p.z > 0 ? bustOffset(p.x, p.y) : 0;
  let z = p.z - b;
  const e = (p.x / rx) ** 2 + (z / rz) ** 2;
  if (e < 1) {
    const k = 1 / Math.sqrt(Math.max(e, 1e-6));
    p.x *= k;
    z *= k;
    p.z = z + b;
  }
}

/* ---------- Textura de cada pieza: tafetán, dobladillo y pespunte naranja ---------- */
function panelTexture(W, H, stitched) {
  const ppu = Math.min(460, 1024 / Math.max(W, H));
  const cw = Math.max(16, Math.round(W * ppu));
  const ch = Math.max(16, Math.round(H * ppu));
  const c = makeCanvas(cw, ch);
  const k = c.getContext('2d');

  k.fillStyle = TAFFETA;
  k.fillRect(0, 0, cw, ch);
  // aguas suaves del tafetán
  for (let i = 0; i < 26; i++) {
    const x = Math.random() * cw;
    const y = Math.random() * ch;
    const r = (0.12 + Math.random() * 0.3) * ppu;
    const g = k.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, Math.random() > 0.5 ? 'rgba(255,250,236,0.08)' : 'rgba(110,94,66,0.06)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    k.fillStyle = g;
    k.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // dobladillo: línea del doblez y pespunte naranja a 1,6 cm del borde
  const edges = {
    bottom: [[0, ch], [cw, ch], [0, -1]],
    top: [[0, 0], [cw, 0], [0, 1]],
    left: [[0, 0], [0, ch], [1, 0]],
    right: [[cw, 0], [cw, ch], [-1, 0]],
  };
  stitched.forEach((name) => {
    const [a, b, [nx, ny]] = edges[name];
    const line = (off, style, width, dash) => {
      k.strokeStyle = style;
      k.lineWidth = width;
      k.setLineDash(dash);
      k.beginPath();
      k.moveTo(a[0] + nx * off, a[1] + ny * off);
      k.lineTo(b[0] + nx * off, b[1] + ny * off);
      k.stroke();
      k.setLineDash([]);
    };
    line(ppu * 0.003, 'rgba(70,56,36,0.30)', Math.max(1.2, ppu * 0.003), []);
    line(ppu * 0.03, 'rgba(70,56,36,0.14)', 1, []);
    line(ppu * 0.016, '#ee6a1e', Math.max(1.4, ppu * 0.0034), [ppu * 0.011, ppu * 0.0055]);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* Arrugas finas del tafetán (mapa de normales compartido) */
function crinkleNormalMap() {
  const N = 256;
  const c = makeCanvas(N, N);
  const k = c.getContext('2d');
  const h = new Float32Array(N * N);
  for (let s = 0; s < 70; s++) {
    const cx = Math.random() * N;
    const cy = Math.random() * N;
    const ang = Math.random() * Math.PI;
    const len = 20 + Math.random() * 90;
    const amp = (Math.random() - 0.5) * 2;
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        let px = x - cx;
        let py = y - cy;
        px -= Math.round(px / N) * N;
        py -= Math.round(py / N) * N;
        const along = px * dx + py * dy;
        if (Math.abs(along) > len) continue;
        const across = -px * dy + py * dx;
        h[y * N + x] += amp * Math.exp(-(across * across) / 6) * (1 - Math.abs(along) / len);
      }
    }
  }
  const img = k.createImageData(N, N);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const gx = h[y * N + ((x + 1) % N)] - h[y * N + ((x - 1 + N) % N)];
      const gy = h[((y + 1) % N) * N + x] - h[((y - 1 + N) % N) * N + x];
      const nx = -gx * 0.9;
      const ny = -gy * 0.9;
      const l = Math.hypot(nx, ny, 1);
      const i = (y * N + x) * 4;
      img.data[i] = (nx / l * 0.5 + 0.5) * 255;
      img.data[i + 1] = (ny / l * 0.5 + 0.5) * 255;
      img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  k.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/* Sombreado de pliegue: los valles se oscurecen un poco respecto a su entorno
   (desplazamiento comparado con su media local), las crestas se aclaran. */
function foldShade(D, nu, nv, k = 9, R = 4) {
  const blur = (src, dx, dy) => {
    const out = new Float32Array(src.length);
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        let s = 0;
        let n = 0;
        for (let t = -R; t <= R; t++) {
          const ii = i + t * dx;
          const jj = j + t * dy;
          if (ii < 0 || jj < 0 || ii >= nu || jj >= nv) continue;
          s += src[jj * nu + ii];
          n++;
        }
        out[j * nu + i] = s / n;
      }
    }
    return out;
  };
  const B = blur(blur(D, 1, 0), 0, 1);
  const col = new Float32Array(D.length * 3);
  for (let i = 0; i < D.length; i++) {
    const c = clamp(1 + (D[i] - B[i]) * k, 0.78, 1.05);
    col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = c;
  }
  return col;
}

/* =========================================================
   Pieza: superficie reglada entre un borde inferior y uno superior
   (polilíneas; si el superior es un solo punto, la pieza es un triángulo).
   u recorre los bordes, v va de abajo arriba. Los pliegues se definen en
   el espacio 3D y se aplican según la normal que mira a `out`.
   ========================================================= */
function sampler(pts) {
  const cum = [0];
  for (let i = 0; i < pts.length - 1; i++) cum.push(cum[i] + pts[i].distanceTo(pts[i + 1]));
  const L = cum[cum.length - 1];
  return {
    L,
    at(u, out) {
      if (pts.length === 1) return out.copy(pts[0]);
      const d = clamp(u) * L;
      let i = 0;
      while (i < pts.length - 2 && cum[i + 1] < d) i++;
      const t = (d - cum[i]) / (cum[i + 1] - cum[i] || 1);
      return out.copy(pts[i]).lerp(pts[i + 1], t);
    },
  };
}

function panel(o) {
  const Bs = sampler(o.bottom);
  const Ts = sampler(o.top);
  const tb = new THREE.Vector3();
  const tt = new THREE.Vector3();
  const base = (u, v, out) => {
    Bs.at(u, tb);
    Ts.at(u, tt);
    out.copy(tb).lerp(tt, v);
    if (o.conform) o.conform(out);
    return out;
  };
  const W = Math.max(Bs.L, Ts.L);
  let Hm = 0;
  const q1 = new THREE.Vector3();
  const q2 = new THREE.Vector3();
  for (let i = 0; i <= 8; i++) Hm = Math.max(Hm, base(i / 8, 0, q1).distanceTo(base(i / 8, 1, q2)));
  const Hu = (u) => base(u, 0, q1).distanceTo(base(u, 1, q2));

  let flip = false;
  const du = new THREE.Vector3();
  const dv = new THREE.Vector3();
  const nrm = (u, v, out) => {
    const e = 0.01;
    const vv = Math.min(v, 0.97);
    base(Math.min(u + e, 1), vv, q1);
    base(Math.max(u - e, 0), vv, q2);
    du.subVectors(q1, q2);
    base(u, Math.min(vv + e, 1), q1);
    base(u, Math.max(vv - e, 0), q2);
    dv.subVectors(q1, q2);
    out.crossVectors(du, dv).normalize();
    if (flip) out.negate();
    return out;
  };
  if (o.out && nrm(0.5, 0.4, new THREE.Vector3()).dot(o.out) < 0) flip = true;

  // distancia (en metros) a cada borde, medida en el espacio de la pieza
  const dist = (name, u, v) => {
    const Wv = Bs.L + (Ts.L - Bs.L) * v;
    if (name === 'bottom') return v * Hu(u);
    if (name === 'top') return (1 - v) * Hu(u);
    if (name === 'left') return u * Wv;
    return (1 - u) * Wv;
  };
  const pinned = o.pinned || [];
  const stitched = o.stitched || [];
  const pinFade = o.pinFade ?? 0.06;
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  const dispAt = (u, v) => {
    base(u, v, p);
    let f = 1;
    pinned.forEach((e) => { f *= smooth(0, pinFade, dist(e, u, v)); });
    let hem = 0;
    stitched.forEach((e) => { hem = Math.max(hem, 1 - smooth(0.009, 0.02, dist(e, u, v))); });
    const d = o.disp ? o.disp(p, u, v) : 0;
    return { fold: d * f, total: d * f + hem * 0.0016 + (o.lift || 0) };
  };

  const step = o.step || 0.015;
  const NU = Math.max(2, Math.ceil(W / step));
  const NV = Math.max(2, Math.ceil(Hm / step));
  const cols = NU + 1;
  const rows = NV + 1;
  const pos = new Float32Array(cols * rows * 3);
  const uv = new Float32Array(cols * rows * 2);
  const D = new Float32Array(cols * rows);
  for (let j = 0; j < rows; j++) {
    const v = j / NV;
    for (let i = 0; i < cols; i++) {
      const u = i / NU;
      const d = dispAt(u, v);
      base(u, v, p);
      nrm(u, v, n);
      p.addScaledVector(n, d.total);
      if (o.clear) clearBody(p, o.clear);
      if (o.skirt) clearSkirt(p, o.skirt);
      const k = j * cols + i;
      pos[k * 3] = p.x;
      pos[k * 3 + 1] = p.y;
      pos[k * 3 + 2] = p.z;
      uv[k * 2] = u;
      uv[k * 2 + 1] = v;
      D[k] = d.fold;
    }
  }
  const idx = [];
  for (let j = 0; j < NV; j++) {
    for (let i = 0; i < NU; i++) {
      const a = j * cols + i;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      if (flip) idx.push(a, c, b, b, c, d);
      else idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(foldShade(D, cols, rows), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return {
    geometry: g,
    W,
    H: Hm,
    texture: panelTexture(W, Hm, stitched),
    point: (u, v, lift = 0) => {
      const d = dispAt(u, v).total;
      const out = base(u, v, new THREE.Vector3());
      return out.addScaledVector(nrm(u, v, new THREE.Vector3()), d + lift);
    },
    normal: (u, v) => nrm(u, v, new THREE.Vector3()),
  };
}

/* =========================================================
   Capa
   ========================================================= */
const YN = 2.355;   // canesú junto al cuello
const YS = 2.23;    // vértice del hombro: unos 15° de caída, plano
const XN = 0.17;    // borde del cuello
const XS = 0.64;    // ancho del hombro de la capa
const ZS = -0.02;   // el vértice del hombro queda alineado con la punta de la manga
const ZNB = -0.165; // nuca (deja ver el cuello por la V)
const ZF = 0.27;    // delantero
// vértice del hombro y punta de la manga: delante y detrás se cierran en una
// sola arista que baja del uno a la otra
const shoulderOf = (s) => V(s * XS, YS, ZS);
const tipOf = (s) => V(s * 0.55, 1.02, -0.02);
const frontInOf = (s) => V(s * 0.22, 1.28, 0.355); // bajo del delantero, junto a la abertura

// profundidad (z) del delantero en (x, y), sin pliegues: sirve para que las
// solapas del pecho queden siempre por delante aunque el delantero gire hacia la arista
function frontZ(s, x, y) {
  const I = frontInOf(s).lerp(V(s * XN, YN, ZF), clamp((y - 1.28) / (YN - 1.28)));
  const O = tipOf(s).lerp(shoulderOf(s), clamp((y - 1.02) / (YS - 1.02)));
  const ax = Math.abs(x);
  const ix = Math.abs(I.x);
  if (ax <= ix) return I.z;
  return I.z + (O.z - I.z) * clamp((ax - ix) / (Math.abs(O.x) - ix));
}
function overFront(s, gap, h = 0.02) {
  return (p) => {
    const m = frontZ(s, p.x, p.y) + gap;
    const d = p.z - m;
    if (d < h) p.z = m + (d < -h ? 0 : (d + h) * (d + h) / (4 * h));
  };
}

// punto de un parche bilineal (esquinas abajo-izq., abajo-der., arriba-der., arriba-izq.)
const bilerp = (a, b, c, d, u, v) => a.clone().lerp(b, u).lerp(d.clone().lerp(c, u), v);

function capePieces() {
  const P = {};
  [1, -1].forEach((s) => {
    const NB = V(s * XN, YN, ZNB);
    const NF = V(s * XN, YN, ZF);
    const S = shoulderOf(s);                // vértice del hombro
    const TIP = tipOf(s);                   // punta de la manga
    const FbIn = frontInOf(s);

    // canesú: un triángulo plano del cuello al vértice del hombro
    P[`yoke${s}`] = {
      bottom: [NB, NF], top: [S], out: UP, clear: 0.02,
      pinned: ['left', 'right'], stitched: ['bottom'], pinFade: 0.04,
      disp: (p) => 0.0025 * Math.sin(p.z * 14 + p.x * 9),
    };

    // delantero: pliegues en abanico que salen de debajo de la solapa del pecho
    // y llegan al bajo (el dobladillo queda en zigzag), y un pliegue diagonal arriba
    const apex = FbIn.clone().lerp(NF, 0.36);
    P[`front${s}`] = {
      bottom: [FbIn, TIP], top: [NF, S], out: V(0, 0, 1), clear: 0.03,
      pinned: ['top', 'right'], stitched: ['bottom', 'left'], pinFade: 0.05,
      disp: sum(
        fan({ apex, from: FbIn.clone().lerp(TIP, 0.04), to: S.clone().lerp(TIP, 0.62), normal: V(0, 0, 1), n: 5, k: 0.055 }),
        crease(S.clone().lerp(NF, 0.1), bilerp(FbIn, TIP, S, NF, 0.35, 0.66), 0.05, 0.012),
      ),
    };

    // mitades de la espalda: se cruzan en el centro y abren la V del escote;
    // el borde exterior baja por la arista del hombro a la manga
    const top = s > 0;
    const C = V(-s * 0.06, 1.62, top ? -0.378 : -0.366);
    const O = S.clone().lerp(TIP, 0.339).add(V(s * 0.004, 0, -0.008));
    P[`backHalf${s}`] = {
      bottom: [C, O], top: [NB, S], out: V(0, 0, -1), clear: 0.012,
      pinned: ['top', 'right'], stitched: ['left', 'bottom'], pinFade: 0.05,
      // doblez en monte del hombro al centro: dos facetas planas con la arista viva
      disp: crease(S.clone().lerp(NB, 0.1), S.clone().lerp(C, 0.8), 0.42, 0.028, 0.004),
    };
  });

  // espalda baja, bajo las dos mitades: pliegues en abanico que nacen bajo el
  // cruce y bajan hasta el dobladillo, que sube del centro a las puntas de las mangas
  const bApex = V(0, 1.74, -0.313);
  const tipL = tipOf(-1);
  const tipR = tipOf(1);
  const edgeAt = (s) => shoulderOf(s).lerp(tipOf(s), 0.287);
  const lowFan = fan({ apex: bApex, from: tipL, to: tipR, normal: V(0, 0, -1), n: 7, k: 0.05 });
  P.backLow = {
    // perfil redondeado en planta para pasar por fuera de la cadera
    bottom: [tipL, V(-0.3, 1.22, -0.33), V(0, 1.36, -0.4), V(0.3, 1.22, -0.33), tipR],
    // el borde superior queda escondido justo por dentro de las dos mitades
    top: [edgeAt(-1), V(-0.3, 1.82, -0.164), V(0, 1.74, -0.313), V(0.3, 1.82, -0.164), edgeAt(1)],
    out: V(0, 0, -1), clear: 0.035,
    pinned: ['left', 'right'], stitched: ['bottom'], pinFade: 0.05,
    // los pliegues se apagan arriba, donde la espalda baja queda tapada por las mitades
    disp: (p) => lowFan(p) * smooth(1.84, 1.7, p.y),
  };
  // la capa nunca atraviesa la falda del pichi
  Object.values(P).forEach((o) => { o.skirt = 0.022; });
  return P;
}

/* =========================================================
   Pichi: falda cruzada con pliegues suaves
   ========================================================= */
const D_TOP_F = 1.8;
const D_TOP_B = 1.56;
const D_HEM = 0.42;

const skirtTop = (phi) => D_TOP_B + (D_TOP_F - D_TOP_B) * Math.pow(Math.max(0, Math.cos(phi)), 1.5);

function dressBodyRadius(phi, y) {
  const t = clamp((D_TOP_F - y) / (D_TOP_F - D_HEM));
  const rx = 0.36 + 0.14 * t;
  const rz = 0.285 + 0.11 * t;
  const base = (rx * rz) / Math.hypot(rz * Math.sin(phi), rx * Math.cos(phi));
  const hips = y >= 1.24 ? (radiusAt(y) + 0.03) / Math.hypot(Math.sin(phi), Math.cos(phi) / DEPTH) : 0;
  return Math.max(base, hips);
}

function skirtRadius(phi, y) {
  // caída suave (frecuencias enteras: el cruce coincide con la capa de debajo)
  const amp = smooth(1.7, D_HEM, y);
  const drape = amp * (
    0.011 * Math.sin(5 * phi + 1.1 + y * 1.3)
    + 0.007 * Math.sin(9 * phi - 0.6 + y * 2.1)
    + 0.004 * Math.sin(16 * phi + 2.0 - y * 3.0)
  );
  // algunos pliegues marcados en los costados y la espalda
  let folds = 0;
  [[1.35, 0.016], [1.9, -0.012], [2.6, 0.014], [3.3, -0.01], [4.1, 0.015], [4.8, -0.012]].forEach(([c, a]) => {
    let d = Math.abs(phi - c) % (Math.PI * 2);
    d = Math.min(d, Math.PI * 2 - d) * 0.45;
    const dd = Math.sqrt(d * d + 0.00005) - 0.007;
    folds += a * Math.pow(clamp(1 - dd / 0.06), 1.6) * smooth(1.6, 0.9, y);
  });
  const lap = smooth(2 * Math.PI - 0.6, 2 * Math.PI - 0.2, phi);
  return dressBodyRadius(phi, y) + drape + folds + lap * 0.016;
}

function dressSkirt() {
  const PHI0 = -0.42;
  const PHI1 = 2 * Math.PI + 0.38;
  const NU = 200;
  const NV = 84;
  const cols = NU + 1;
  const rows = NV + 1;
  const pos = new Float32Array(cols * rows * 3);
  const uv = new Float32Array(cols * rows * 2);
  const D = new Float32Array(cols * rows);
  const topAt = skirtTop;
  // borde del cruce en diagonal: arriba llega a la derecha, abajo se queda corto
  const endPhi = (y) => PHI1 - 0.55 * (1 - (y - D_HEM) / (D_TOP_F - D_HEM));
  for (let j = 0; j < rows; j++) {
    const v = j / NV;
    for (let i = 0; i < cols; i++) {
      const u = i / NU;
      const phiN = PHI0 + (PHI1 - PHI0) * u;
      const yN = D_HEM + (topAt(phiN) - D_HEM) * v;
      const phi = PHI0 + (endPhi(yN) - PHI0) * u;
      const y = D_HEM + (topAt(phi) - D_HEM) * v;
      const r = skirtRadius(phi, y);
      const k = j * cols + i;
      pos[k * 3] = Math.sin(phi) * r;
      pos[k * 3 + 1] = y;
      pos[k * 3 + 2] = Math.cos(phi) * r;
      uv[k * 2] = u;
      uv[k * 2 + 1] = v;
      D[k] = r - dressBodyRadius(phi, y);
    }
  }
  const idx = [];
  for (let j = 0; j < NV; j++) {
    for (let i = 0; i < NU; i++) {
      const a = j * cols + i;
      idx.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(foldShade(D, cols, rows, 7, 3), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return {
    geometry: g,
    texture: panelTexture((PHI1 - PHI0) * 0.43, D_TOP_F - D_HEM, ['bottom', 'right', 'top']),
  };
}

// empuja fuera de la falda un punto que quede dentro (más un margen)
function clearSkirt(p, m) {
  if (p.y < D_HEM || p.y > D_TOP_F + 0.02) return;
  let phi = Math.atan2(p.x, p.z);
  if (phi < 0.38) phi += Math.PI * 2;
  // junto al borde superior de la falda el empuje se desvanece (sin escalón)
  const f = smooth(skirtTop(phi) + 0.03, skirtTop(phi) - 0.08, p.y);
  if (f <= 0) return;
  const r = Math.hypot(p.x, p.z);
  const rs = skirtRadius(phi, p.y) + m;
  if (r < rs && r > 1e-6) {
    const k = (r + (rs - r) * f) / r;
    p.x *= k;
    p.z *= k;
  }
}

// apoya un punto sobre la falda (capa exterior del cruce delante)
function onSkirt(lift) {
  return (p) => {
    let phi = Math.atan2(p.x, p.z);
    if (phi < 0.38) phi += Math.PI * 2;
    const r = skirtRadius(phi, p.y) + lift;
    p.x = Math.sin(phi) * r;
    p.z = Math.cos(phi) * r;
  };
}

/* ---------- Tira naranja (cinta plana) ---------- */
function ribbon(points, width) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const N = 140;
  const pos = [];
  const uv = [];
  const idx = [];
  const out = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t);
    out.set(p.x, 0, p.z / (DEPTH * DEPTH)).normalize();
    const side = new THREE.Vector3().crossVectors(tan, out).normalize().multiplyScalar(width / 2);
    pos.push(p.x + side.x, p.y + side.y, p.z + side.z, p.x - side.x, p.y - side.y, p.z - side.z);
    uv.push(0, t * 10, 1, t * 10);
    if (i < N) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* ---------- Corchete metálico: cúpula con pestaña ---------- */
function snapGeometry() {
  const pts = [
    [0, 0.0045], [0.004, 0.0043], [0.0068, 0.0036], [0.0085, 0.0024],
    [0.0092, 0.0016], [0.012, 0.0012], [0.0128, 0.0006], [0.0128, 0], [0, 0],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(pts, 24);
}

/* =========================================================
   Ensamblado
   ========================================================= */
export function createZeroWasteOrigami() {
  const group = new THREE.Group();
  const uniforms = createDissolveUniforms();
  const crinkle = crinkleNormalMap();

  const taffeta = (map, W = 1, H = 1) => {
    const normalMap = crinkle.clone();
    normalMap.repeat.set(Math.max(1, W / 0.32), Math.max(1, H / 0.32));
    normalMap.needsUpdate = true;
    const m = new THREE.MeshPhysicalMaterial({
      map,
      normalMap,
      normalScale: new THREE.Vector2(0.2, 0.2),
      roughness: 0.42,
      metalness: 0,
      sheen: 0.6,
      sheenRoughness: 0.4,
      sheenColor: new THREE.Color(0xfff2d8),
      vertexColors: true,
      side: THREE.DoubleSide,
    });
    applyDissolve(m, uniforms);
    return m;
  };
  const addPanel = (o) => {
    const pnl = panel(o);
    const mesh = new THREE.Mesh(pnl.geometry, taffeta(pnl.texture, pnl.W, pnl.H));
    mesh.castShadow = true;
    mesh.receiveShadow = o.receive !== false;
    group.add(mesh);
    return pnl;
  };

  // --- pichi ---
  const skirt = dressSkirt();
  const skirtMesh = new THREE.Mesh(skirt.geometry, taffeta(skirt.texture, 2.9, 1.4));
  skirtMesh.castShadow = true;
  group.add(skirtMesh);
  const bib = addPanel({
    bottom: [V(-0.16, 1.76, 0.315), V(0.16, 1.76, 0.315)],
    top: [V(-0.15, 2.17, 0.262), V(0.15, 2.17, 0.262)],
    out: V(0, 0, 1), clear: 0.012, receive: false,
    stitched: ['left', 'right', 'top'],
    disp: (p) => 0.004 * Math.cos(p.x * 10) - 0.003 * Math.sin((p.y - 1.76) * 7.6),
  });
  // solapa delantera: el borde del cruce de la falda se dobla hacia fuera en abanico
  // (el doblez coincide con el borde en diagonal; asoma bajo la capa)
  const edgeAt = (y) => {
    const phi = 0.38 - 0.55 * (1 - (y - D_HEM) / (D_TOP_F - D_HEM));
    return V(Math.sin(phi), y, Math.cos(phi));
  };
  const lift = onSkirt(0.012);
  const fA = edgeAt(1.52);
  const fB = edgeAt(0.74);
  const fApex = V(-0.36, 1.02, 0.3);
  [fA, fB, fApex].forEach(lift);
  addPanel({
    bottom: [fA, fB], top: [fApex], out: V(0, 0, 1), conform: lift, step: 0.012,
    pinned: ['bottom'], stitched: ['left', 'right'], pinFade: 0.03,
    disp: fan({ apex: fApex, from: fA, to: fB, normal: V(0, 0, 1), n: 4, k: 0.05 }),
  });

  // --- capa ---
  const P = capePieces();
  const built = {};
  Object.entries(P).forEach(([name, o]) => { built[name] = addPanel(o); });

  // solapas del pecho: un triángulo por lado que cae hacia el centro, con la esquina doblada
  [1, -1].forEach((s) => {
    const front = built[`front${s}`];
    // triángulo: arriba el doblez (Ti-To), abajo el borde largo en diagonal hasta el centro
    const To = front.point(0.96, 0.76, 0.006);
    const Ti = V(s * 0.085, 1.95, 0.318);
    const Ap = V(s * 0.004, 1.57, s > 0 ? 0.392 : 0.384);
    addPanel({
      bottom: [Ap, To], top: [Ti], out: V(0, 0, 1), conform: overFront(s, 0.022),
      pinned: ['right'], stitched: ['left', 'bottom'], pinFade: 0.03, step: 0.011,
      disp: crease(Ti.clone().lerp(To, 0.55), Ap.clone().lerp(To, 0.45), 0.05, -0.007),
    });
    // esquina interior doblada hacia abajo sobre la solapa
    const P1 = Ti.clone().lerp(To, 0.36);
    const P2 = Ti.clone().lerp(Ap, 0.48);
    const nf = new THREE.Vector3().subVectors(To, Ti).cross(new THREE.Vector3().subVectors(Ap, Ti)).normalize();
    if (nf.z < 0) nf.negate();
    const d = new THREE.Vector3().subVectors(P1, P2).normalize();
    const proj = P2.clone().addScaledVector(d, new THREE.Vector3().subVectors(Ti, P2).dot(d));
    const tip = proj.multiplyScalar(2).sub(Ti).addScaledVector(nf, 0.012);
    addPanel({
      bottom: [P2.clone().addScaledVector(nf, 0.005), P1.clone().addScaledVector(nf, 0.005)],
      top: [tip], out: nf, conform: overFront(s, 0.03), stitched: ['left', 'right'], step: 0.01,
    });
  });

  // --- tira naranja al cuello y corchetes ---
  const white = solidMap();
  const strapMat = new THREE.MeshStandardMaterial({ map: white, color: ORANGE, roughness: 0.7, side: THREE.DoubleSide });
  const metal = new THREE.MeshStandardMaterial({ map: white, color: 0xe6e4de, metalness: 0.5, roughness: 0.32 });
  applyDissolve(strapMat, uniforms);
  applyDissolve(metal, uniforms);

  const a = bib.point(0.1, 0.95, 0.004);
  const b = bib.point(0.9, 0.95, 0.004);
  const half = [
    V(0, 0, 0), // se sustituye por la esquina del peto
    V(0.15, 2.26, 0.215),
    V(0.156, 2.33, 0.137),
    V(0.159, 2.367, 0.05),
    V(0.158, 2.378, -0.012),
    V(0.112, 2.382, -0.086),
  ];
  const strapPts = [
    a,
    ...half.slice(1).map((q) => V(-q.x, q.y, q.z)),
    V(0, 2.385, -0.118),
    ...half.slice(1).reverse().map((q) => q.clone()),
    b,
  ];
  strapPts.forEach((q) => clearBody(q, 0.008));
  const strap = new THREE.Mesh(ribbon(strapPts, 0.034), strapMat);
  strap.castShadow = true;
  group.add(strap);

  const snapGeo = snapGeometry();
  const snapAt = (p, n) => {
    const m = new THREE.Mesh(snapGeo, metal);
    m.position.copy(p);
    m.quaternion.setFromUnitVectors(UP, n);
    group.add(m);
  };
  snapAt(a, bib.normal(0.1, 0.95));
  snapAt(b, bib.normal(0.9, 0.95));
  [1, -1].forEach((s) => {
    const f = built[`front${s}`];
    snapAt(f.point(0.1, 0.955, 0.003), f.normal(0.1, 0.955));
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
