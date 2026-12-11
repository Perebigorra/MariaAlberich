import * as THREE from 'three';
import { makeCanvas, solidMap, applyDissolve, createDissolveUniforms } from './shared.js';

/* =========================================================
   Proyecto 04 · Zero Waste, Look 8
   La idea del proyecto es la construcción: cada prenda es UN rectángulo
   de tafetán, sin cortes, que se pliega como un origami.
   Por eso la prenda se modela así, de verdad:
   - Cada pieza es un rectángulo plano dividido por líneas de pliegue.
   - Cada cara gira sobre su pliegue (bisagra) respecto a la cara vecina.
   - Al aparecer, los dos rectángulos se ven extendidos (con su pespunte
     naranja en el borde) y se pliegan solos alrededor del maniquí.
   Piezas: vestido largo con peto (rectángulo 1) y capa de hombros
   cuadrados con solapas triangulares (rectángulo 2). Tira naranja y
   corchetes metálicos como en la pieza real.
   ========================================================= */

const TAFFETA = '#c7bb9f';
const ORANGE = 0xf26a1b;
const FOLD_MS = 3600;

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const DEG = Math.PI / 180;

/* ---------- Textura del rectángulo: tafetán, pespunte naranja y marcas de pliegue ---------- */
function sheetTexture(w, h, creases) {
  const ppu = Math.min(560, 2048 / w);
  const W = Math.round(w * ppu);
  const H = Math.round(h * ppu);
  const c = makeCanvas(W, H);
  const k = c.getContext('2d');
  const X = (u) => u * ppu;
  const Y = (v) => H - v * ppu;

  k.fillStyle = TAFFETA;
  k.fillRect(0, 0, W, H);
  // tafetán: manchas de brillo muy amplias y suaves (sin rayado)
  for (let i = 0; i < 60; i++) {
    const x = Math.random() * W;
    const y = Math.random() * H;
    const r = (0.15 + Math.random() * 0.35) * ppu;
    const g = k.createRadialGradient(x, y, 0, x, y, r);
    const light = Math.random() > 0.5;
    g.addColorStop(0, light ? 'rgba(255,250,236,0.10)' : 'rgba(120,104,76,0.07)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    k.fillStyle = g;
    k.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // marcas de plancha en cada pliegue
  k.lineCap = 'round';
  creases.forEach(([a, b]) => {
    k.strokeStyle = 'rgba(90,74,48,0.22)';
    k.lineWidth = 2.2;
    k.beginPath(); k.moveTo(X(a[0]), Y(a[1])); k.lineTo(X(b[0]), Y(b[1])); k.stroke();
    k.strokeStyle = 'rgba(255,252,240,0.35)';
    k.lineWidth = 1;
    k.beginPath(); k.moveTo(X(a[0]) + 1.5, Y(a[1])); k.lineTo(X(b[0]) + 1.5, Y(b[1])); k.stroke();
  });
  // dobladillo con pespunte naranja en todo el borde del rectángulo
  const inset = 0.016 * ppu;
  k.strokeStyle = 'rgba(70,56,36,0.18)';
  k.lineWidth = 1;
  k.strokeRect(inset * 1.9, inset * 1.9, W - inset * 3.8, H - inset * 3.8);
  k.strokeStyle = '#ef6a1f';
  k.lineWidth = Math.max(1.6, ppu * 0.0032);
  k.setLineDash([ppu * 0.011, ppu * 0.006]);
  k.strokeRect(inset, inset, W - inset * 2, H - inset * 2);
  k.setLineDash([]);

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
        let px = x - cx; let py = y - cy;
        px -= Math.round(px / N) * N; py -= Math.round(py / N) * N;
        const along = px * dx + py * dy;
        const across = -px * dy + py * dx;
        if (Math.abs(along) > len) continue;
        h[y * N + x] += amp * Math.exp(-(across * across) / 6) * (1 - Math.abs(along) / len);
      }
    }
  }
  const img = k.createImageData(N, N);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const gx = h[y * N + ((x + 1) % N)] - h[y * N + ((x - 1 + N) % N)];
      const gy = h[((y + 1) % N) * N + x] - h[((y - 1 + N) % N) * N + x];
      const nx = -gx * 0.9; const ny = -gy * 0.9; const nz = 1;
      const l = Math.hypot(nx, ny, nz);
      const i = (y * N + x) * 4;
      img.data[i] = (nx / l * 0.5 + 0.5) * 255;
      img.data[i + 1] = (ny / l * 0.5 + 0.5) * 255;
      img.data[i + 2] = (nz / l * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  k.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/* =========================================================
   Hoja plegable: caras planas unidas por bisagras (árbol de pliegues)
   ========================================================= */
class Sheet {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.facets = new Map();
    this.order = [];
  }

  // poly: [[u, v], ...] convexo, en el plano de la hoja (u a la derecha, v arriba)
  // fold: { parent, a, b, side: 'in' | 'out', deg, t0, t1 }
  add(id, poly, fold = null) {
    const f = { id, poly, fold, children: [] };
    if (fold) {
      const parent = this.facets.get(fold.parent);
      parent.children.push(f);
      // signo: 'out' lleva la cara hacia el derecho del tejido (+z de la hoja)
      const d = [fold.b[0] - fold.a[0], fold.b[1] - fold.a[1]];
      const cen = poly.reduce((s, p) => [s[0] + p[0] / poly.length, s[1] + p[1] / poly.length], [0, 0]);
      const c = [cen[0] - fold.a[0], cen[1] - fold.a[1]];
      const outSign = Math.sign(d[0] * c[1] - d[1] * c[0]) || 1;
      f.angle = fold.deg * DEG * outSign * (fold.side === 'out' ? 1 : -1);
      // pliegues de casi 180°: la capa queda un pelo por fuera o por dentro
      f.offset = fold.offset ?? (Math.abs(fold.deg) > 150 ? (fold.side === 'out' ? -0.0035 : 0.0035) : 0);
      f.axis = new THREE.Vector3(d[0], d[1], 0).normalize();
      f.pivot = new THREE.Vector3(fold.a[0], fold.a[1], 0);
    }
    this.facets.set(id, f);
    this.order.push(f);
    return f;
  }

  creases() {
    return this.order.filter((f) => f.fold).map((f) => [f.fold.a, f.fold.b]);
  }

  build(material, root) {
    this.root = root;
    this.group = new THREE.Group();
    this.order.forEach((f) => {
      const xs = f.poly.map((q) => q[0]);
      const ys = f.poly.map((q) => q[1]);
      const size = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
      f.mesh = new THREE.Mesh(facetGeometry(f.poly, this.w, this.h, 0.03 * Math.min(1, size / 0.5)), material);
      f.mesh.matrixAutoUpdate = false;
      f.mesh.castShadow = true;
      this.group.add(f.mesh);
    });
    this.local = new THREE.Matrix4();
    this.tmp = new THREE.Matrix4();
    this.rot = new THREE.Matrix4();
    this.relax = new THREE.Matrix4();
    return this.group;
  }

  // p: progreso global 0 (plano) → 1 (plegado)
  pose(p) {
    // la hoja extendida es plana; las ondas del tejido aparecen al plegarse
    this.relax.makeScale(1, 1, 0.08 + 0.92 * smooth(0.15, 0.7, p));
    const walk = (f, parentM) => {
      const m = new THREE.Matrix4().copy(parentM);
      if (f.fold) {
        const k = easeInOut(clamp((p - f.fold.t0) / (f.fold.t1 - f.fold.t0), 0, 1));
        this.tmp.makeTranslation(f.pivot.x, f.pivot.y, 0);
        m.multiply(this.tmp);
        this.rot.makeRotationAxis(f.axis, f.angle * k);
        m.multiply(this.rot);
        this.tmp.makeTranslation(-f.pivot.x, -f.pivot.y, f.offset * k);
        m.multiply(this.tmp);
      }
      f.matrix = m;
      f.mesh.matrix.copy(m).multiply(this.relax);
      f.mesh.matrixWorldNeedsUpdate = true;
      f.children.forEach((c) => walk(c, m));
    };
    walk(this.order[0], this.root);
  }

  // punto de la hoja (u, v) en la pose actual, en coordenadas del maniquí
  pointAt(id, u, v, lift = 0) {
    const f = this.facets.get(id);
    return new THREE.Vector3(u, v, lift).applyMatrix4(f.matrix);
  }
}

/* Cara plana subdividida en anillos: ondas suaves del tejido que se anulan
   en los bordes, para que los pliegues sigan siendo aristas nítidas */
function facetGeometry(poly, w, h, bulge = 0) {
  const cen = poly.reduce((s, p) => [s[0] + p[0] / poly.length, s[1] + p[1] / poly.length], [0, 0]);
  const B = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.03));
    for (let k = 0; k < n; k++) B.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  const R = 9;
  const cols = B.length;
  const pos = new Float32Array((R + 1) * cols * 3);
  const uv = new Float32Array((R + 1) * cols * 2);
  for (let j = 0; j <= R; j++) {
    const r = j / R;
    for (let i = 0; i < cols; i++) {
      const u = cen[0] + (B[i][0] - cen[0]) * r;
      const v = cen[1] + (B[i][1] - cen[1]) * r;
      const fall = Math.sin(Math.PI * Math.min(1, r * 1.05)) * smooth(0, 0.35, 1 - r) + (1 - r) * 0.15;
      const wave = 0.006 * (Math.sin(u * 11.3 + v * 4.1) * Math.sin(v * 9.7 - u * 2.3) + 0.4 * Math.sin(u * 23 - v * 31));
      const k = j * cols + i;
      pos[k * 3] = u; pos[k * 3 + 1] = v; pos[k * 3 + 2] = wave * fall + bulge * (1 - r * r) * (1 - r * r);
      uv[k * 2] = u / w; uv[k * 2 + 1] = v / h;
    }
  }
  const idx = [];
  for (let j = 0; j < R; j++) {
    for (let i = 0; i < cols; i++) {
      const a = j * cols + i;
      const b = j * cols + ((i + 1) % cols);
      idx.push(a, b, a + cols, b, b + cols, a + cols);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* =========================================================
   Rectángulo envuelto con pinzas plegadas (sin cortes)
   Las caras visibles son trapecios; entre cada dos, un triángulo de tela
   sobrante (más ancho arriba) se mete hacia dentro en dos mitades.
   Así la pieza se estrecha arriba y se abre abajo sin cortar nada:
   el sobrante no se tira, se pliega. Es la idea del proyecto.
   ========================================================= */
function tuckWrap(prefix, { root, sides, d, HV, turn, tuckT, wrapT }) {
  const n = sides.length;
  const width = root + 2 * sides.reduce((s, b) => s + b, 0);
  const uc = width / 2;
  const S = new Sheet(width, HV);
  const faceId = (side, k) => (k === 0 ? `${prefix}0` : `${prefix}${side > 0 ? 'R' : 'L'}${k}`);
  S.add(faceId(0, 0), [[uc - root / 2, 0], [uc + root / 2, 0], [uc + root / 2 - d, HV], [uc - root / 2 + d, HV]]);
  const faces = [{ id: faceId(0, 0), side: 0, k: 0 }];

  [1, -1].forEach((side) => {
    let P = uc + (side * root) / 2;   // vértice inferior de la pinza
    let parent = faceId(0, 0);
    for (let k = 1; k <= n; k++) {
      const b = sides[k - 1];
      const tk = tuckT[0] + tuckT[1] * (k - 1);
      const wk = wrapT[0] + wrapT[1] * (k - 1);
      const gl = `${faceId(side, k)}gl`;
      const gr = `${faceId(side, k)}gr`;
      // mitad de la pinza pegada a la cara anterior
      S.add(gl, side > 0 ? [[P, 0], [P, HV], [P - d, HV]] : [[P, 0], [P + d, HV], [P, HV]], {
        parent, a: [P, 0], b: [P - side * d, HV], side: 'in', deg: 178, offset: 0.004,
        t0: tk, t1: tk + 0.18,
      });
      // segunda mitad: vuelve sobre la primera
      S.add(gr, side > 0 ? [[P, 0], [P + d, HV], [P, HV]] : [[P, 0], [P, HV], [P - d, HV]], {
        parent: gl, a: [P, 0], b: [P, HV], side: 'out', deg: 178, offset: -0.004,
        t0: tk, t1: tk + 0.18,
      });
      // cara siguiente: gira sobre la arista inclinada
      const face = side > 0
        ? [[P, 0], [P + b, 0], [P + b - d, HV], [P + d, HV]]
        : [[P - b, 0], [P, 0], [P - d, HV], [P - b + d, HV]];
      S.add(faceId(side, k), face, {
        parent: gr, a: [P, 0], b: [P + side * d, HV], side: 'in', deg: turn[k - 1], offset: 0,
        t0: wk, t1: wk + 0.24,
      });
      faces.push({ id: faceId(side, k), side, k, poly: face, last: k === n });
      parent = faceId(side, k);
      P += side * b;
    }
  });
  return { sheet: S, uc, width, faces };
}

/* Matriz que coloca la hoja: la cara central detrás, con el borde superior en
   (0, yTop, zTop) y la cara inclinada hacia fuera abajo (ángulo tilt) */
function placeMatrix(uc, HV, yTop, zTop, tilt) {
  const m0 = new THREE.Matrix4().set(
    -1, 0, 0, uc,
    0, 1, 0, yTop - HV,
    0, 0, -1, zTop,
    0, 0, 0, 1,
  );
  const r = new THREE.Matrix4().makeRotationX(tilt);
  const t1 = new THREE.Matrix4().makeTranslation(0, yTop, zTop);
  const t0 = new THREE.Matrix4().makeTranslation(0, -yTop, -zTop);
  return t1.multiply(r).multiply(t0).multiply(m0);
}

/* ---------- Vestido: rectángulo 1 ----------
   Columna evasé: estrecha en el escote, abierta en el bajo gracias a las pinzas.
   El delantero cruza y su pico libre se dobla en diagonal. */
function buildDress() {
  const HV = 1.5;
  const wrap = tuckWrap('d', {
    root: 0.4, sides: [0.38, 0.38, 0.38, 0.5], d: 0.069, HV,
    turn: [39.7, 39.7, 39.7, 39.7],
    tuckT: [0.04, 0.05], wrapT: [0.08, 0.06],
  });
  const S = wrap.sheet;
  // cruce delantero: la cara final del lado R queda por fuera
  const front = wrap.faces.find((f) => f.side > 0 && f.last);
  const [p0, p1, p2] = front.poly;
  const DIAG = 0.3;
  front.poly.splice(1, 1, [p1[0] - DIAG, 0]);
  S.facets.get(front.id).poly = [p0, [p1[0] - DIAG, 0], p2, front.poly[3]];
  S.add('dDiag', [[p1[0] - DIAG, 0], p1, p2], {
    parent: front.id, a: [p1[0] - DIAG, 0], b: p2, side: 'in', deg: 176, t0: 0.55, t1: 0.75,
  });
  const fo = S.facets.get(front.id);
  fo.angle *= 37.5 / 39.7;
  return { sheet: S, uc: wrap.uc, HV, yTop: 2.0, zTop: -0.34, tilt: 0.127, front };
}

/* ---------- Capa: rectángulo 2 ----------
   Cuello estrecho y bajo muy abierto (pinzas grandes), con los delanteros
   doblados en triángulo sobre el pecho. */
function buildJacket() {
  const HV = 0.95;
  const wrap = tuckWrap('j', {
    root: 0.546, sides: [0.546, 0.546, 0.546, 0.546], d: 0.178, HV,
    turn: [29.3, 29.3, 29.3, 29.3],
    tuckT: [0.24, 0.05], wrapT: [0.28, 0.06],
  });
  const S = wrap.sheet;
  // solapas: la esquina superior del borde delantero, doblada hacia fuera en triángulo
  wrap.faces.filter((f) => f.last).forEach((f) => {
    const poly = S.facets.get(f.id).poly;
    // vértices: [abajo-int, abajo-ext, arriba-ext, arriba-int] según el lado
    const freeTop = f.side > 0 ? poly[2] : poly[3];
    const freeBot = f.side > 0 ? poly[1] : poly[0];
    const otherTop = f.side > 0 ? poly[3] : poly[2];
    const T = 0.42;
    const along = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const lenFree = Math.hypot(freeTop[0] - freeBot[0], freeTop[1] - freeBot[1]);
    const lenTop = Math.hypot(freeTop[0] - otherTop[0], freeTop[1] - otherTop[1]);
    const qa = along(freeTop, freeBot, T / lenFree);
    const qb = along(freeTop, otherTop, Math.min(0.9, (T * 0.75) / lenTop));
    const rest = f.side > 0 ? [poly[0], poly[1], qa, qb, poly[3]] : [poly[0], poly[1], poly[2], qb, qa];
    S.facets.get(f.id).poly = rest;
    S.add(`${f.id}t`, [freeTop, qb, qa].map((q) => q.slice()), {
      parent: f.id, a: qa, b: qb, side: 'out', deg: 158, t0: 0.78, t1: 0.96,
    });
  });
  return { sheet: S, uc: wrap.uc, HV, yTop: 2.38, zTop: -0.285, tilt: 0.611 };
}

/* ---------- Tira naranja (cinta plana) ---------- */
function ribbon(points, width, outward) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const N = 80;
  const pos = [];
  const uv = [];
  const idx = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t);
    const out = outward(p);
    const side = new THREE.Vector3().crossVectors(tan, out).normalize().multiplyScalar(width / 2);
    pos.push(p.x + side.x, p.y + side.y, p.z + side.z, p.x - side.x, p.y - side.y, p.z - side.z);
    uv.push(0, t * 8, 1, t * 8);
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

/* =========================================================
   Ensamblado
   ========================================================= */
export function createZeroWasteOrigami() {
  const group = new THREE.Group();
  const uniforms = createDissolveUniforms();
  const trimUniforms = createDissolveUniforms();
  const normalMap = crinkleNormalMap();
  normalMap.repeat.set(5, 5);

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const taffeta = (sheet) => {
    const m = new THREE.MeshPhysicalMaterial({
      map: sheetTexture(sheet.w, sheet.h, sheet.creases()),
      normalMap,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughness: 0.42,
      metalness: 0,
      sheen: 0.6,
      sheenRoughness: 0.4,
      sheenColor: new THREE.Color(0xfff2d8),
      side: THREE.DoubleSide,
      envMapIntensity: 1,
    });
    applyDissolve(m, uniforms);
    return m;
  };

  const dress = buildDress();
  const jacket = buildJacket();
  group.add(dress.sheet.build(taffeta(dress.sheet), placeMatrix(dress.uc, dress.HV, dress.yTop, dress.zTop, dress.tilt)));
  group.add(jacket.sheet.build(taffeta(jacket.sheet), placeMatrix(jacket.uc, jacket.HV, jacket.yTop, jacket.zTop, jacket.tilt)));

  // pose final para colocar tira y corchetes
  dress.sheet.pose(1);
  jacket.sheet.pose(1);

  const white = solidMap();
  const strapMat = new THREE.MeshStandardMaterial({ map: white, color: ORANGE, roughness: 0.75, side: THREE.DoubleSide });
  const metal = new THREE.MeshStandardMaterial({ map: white, color: 0xc9c9c4, metalness: 1, roughness: 0.28 });
  applyDissolve(strapMat, trimUniforms);
  applyDissolve(metal, trimUniforms);

  // tira: corchetes en el escote delantero del vestido, sube por el cuello y baja a la espalda
  const trims = new THREE.Group();
  const ends = [
    dress.sheet.pointAt('dR4', dress.front.poly[3][0] + 0.1, dress.HV - 0.04, 0.008),
    dress.sheet.pointAt('dL4', dress.sheet.facets.get('dL4').poly[2][0] - 0.1, dress.HV - 0.04, 0.008),
  ];
  ends.forEach((a) => {
    const x = Math.sign(a.x) * 0.165;
    const pts = [
      a,
      new THREE.Vector3(a.x * 0.6 + x * 0.4, 2.2, Math.max(0.2, a.z - 0.05)),
      new THREE.Vector3(x, 2.35, 0.1),
      new THREE.Vector3(x * 1.05, 2.385, -0.03),
      new THREE.Vector3(x * 1.12, 2.33, -0.15),
      new THREE.Vector3(x * 1.25, 2.18, -0.22),
    ];
    const outward = (p) => new THREE.Vector3(p.x * 0.6, 0.9, p.z).normalize();
    trims.add(new THREE.Mesh(ribbon(pts, 0.036, outward), strapMat));
    const snap = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.006, 20), metal);
    snap.position.copy(a);
    snap.rotation.x = Math.PI / 2;
    trims.add(snap);
  });
  group.add(trims);

  // empieza extendido
  dress.sheet.pose(0);
  jacket.sheet.pose(0);

  let reveal = 0;
  let start = null;
  let forced = null;
  if (window.__dbg) window.__dbg.fold = (p) => { forced = p; };
  group.visible = false;

  return {
    group,
    setReveal(v) {
      reveal = v;
      uniforms.uReveal.value = v <= 0 ? -0.05 : v * 1.06 - 0.03;
      group.visible = v > 0.001;
    },
    // cada fotograma: al mostrarse del todo, los rectángulos se pliegan
    update(now) {
      if (reveal <= 0.001) {
        if (start !== null) { start = null; dress.sheet.pose(0); jacket.sheet.pose(0); }
        trimUniforms.uReveal.value = -0.05;
        return;
      }
      if (start === null && reveal >= 0.999) start = now + 250;
      let p = reduceMotion ? 1 : start === null ? 0 : clamp((now - start) / FOLD_MS, 0, 1);
      if (forced !== null) p = forced;
      dress.sheet.pose(p);
      jacket.sheet.pose(p);
      const k = smooth(0.9, 1, p) * reveal;
      trimUniforms.uReveal.value = k <= 0 ? -0.05 : k * 1.06 - 0.03;
    },
  };
}
