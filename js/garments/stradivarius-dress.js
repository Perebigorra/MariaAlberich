import * as THREE from 'three';
import { radiusAt, bustOffset, surfacePoint, phiForX, DEPTH } from '../form.js';
import { smoothSeam, solidMap, applyDissolve, createDissolveUniforms } from './shared.js';

/* =========================================================
   Proyecto 01 · Stradivarius x RGB, Look 10
   Referencias: fotos del look (frente, espalda, detalle) y render CLO 3D.
   - Dos copas fruncidas en el centro, abertura en gota entre ellas
   - Un tirante fino que se cruza delante, pasa junto al cuello,
     se cruza en la espalda y se ata con un lazo en la banda trasera
   - Panel evasé fruncido en la punta de la gota, con pliegues que se abren
     hacia el bajo, tapeta central con 30 botones forrados
   - Aberturas laterales, espalda en V hasta la cintura y bajo curvo
   Todo es geometría real (pliegues, frunces, ribetes); sin texturas pintadas.
   ========================================================= */

const GREEN = 0x0c7239;
const GREEN_DEEP = 0x095c2e;

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;
// máximo suave: evita aristas donde la tela deja de apoyarse en el cuerpo
const softMax = (a, b, k) => (a + b + Math.sqrt((a - b) * (a - b) + k * k)) / 2;

/* Radio del torso suavizado: el perfil del maniquí es lineal a tramos y el satén
   delata cada arista con una banda de luz. Debajo de la cadera se prolonga. */
const SR_Y0 = 0.9;
const SR_STEP = 0.0025;
const SR = (() => {
  const raw = [];
  for (let y = SR_Y0; y <= 2.5; y += SR_STEP) {
    raw.push(y >= 1.24 ? radiusAt(y) : radiusAt(1.24) - 0.35 * (1.24 - y));
  }
  const out = new Float32Array(raw.length);
  const R = 14; // ±0.035 de ventana gaussiana
  for (let i = 0; i < raw.length; i++) {
    let acc = 0;
    let wsum = 0;
    for (let k = -R; k <= R; k++) {
      const w = Math.exp(-(k * k) / (R * R * 0.35));
      acc += raw[clamp(i + k, 0, raw.length - 1)] * w;
      wsum += w;
    }
    out[i] = acc / wsum;
  }
  return out;
})();
function smoothRadius(y) {
  const f = clamp((y - SR_Y0) / SR_STEP, 0, SR.length - 1.001);
  const i = Math.floor(f);
  return SR[i] + (SR[i + 1] - SR[i]) * (f - i);
}

function torsoPoint(phi, y, r, depth, out) {
  const x = Math.sin(phi) * r;
  let z = Math.cos(phi) * r * depth;
  if (z > 0) z += bustOffset(x, y);
  return out.set(x, y, z);
}

/* Malla regular (u, v) a partir de una función de posición.
   Guarda como tangente la dirección de las columnas (el hilo de la tela, en vertical):
   el brillo anisotrópico del satén sigue la caída sin depender de cómo se doblan las filas. */
function gridGeometry(nu, nv, point, { wrap = false } = {}) {
  const count = (nu + 1) * (nv + 1);
  const pos = new Float32Array(count * 3);
  const uv = new Float32Array(count * 2);
  const p = new THREE.Vector3();
  let k = 0;
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      point(i / nu, j / nv, p);
      pos[k * 3] = p.x;
      pos[k * 3 + 1] = p.y;
      pos[k * 3 + 2] = p.z;
      uv[k * 2] = i / nu;
      uv[k * 2 + 1] = j / nv;
      k++;
    }
  }
  const idx = new (count > 65535 ? Uint32Array : Uint16Array)(nu * nv * 6);
  let n = 0;
  const row = nu + 1;
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const a = j * row + i;
      idx[n++] = a; idx[n++] = a + 1; idx[n++] = a + row;
      idx[n++] = a + 1; idx[n++] = a + row + 1; idx[n++] = a + row;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  if (wrap) smoothSeam(geo); else geo.computeVertexNormals();

  const nor = geo.attributes.normal.array;
  const tan = new Float32Array(count * 4);
  const t = new THREE.Vector3();
  const nn = new THREE.Vector3();
  for (let j = 0; j <= nv; j++) {
    const j0 = Math.max(0, j - 1);
    const j1 = Math.min(nv, j + 1);
    for (let i = 0; i <= nu; i++) {
      const a = (j0 * row + i) * 3;
      const b = (j1 * row + i) * 3;
      const c = (j * row + i);
      t.set(pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]);
      nn.set(nor[c * 3], nor[c * 3 + 1], nor[c * 3 + 2]);
      t.addScaledVector(nn, -nn.dot(t)).normalize();
      tan[c * 4] = t.x;
      tan[c * 4 + 1] = t.y;
      tan[c * 4 + 2] = t.z;
      tan[c * 4 + 3] = 1;
    }
  }
  geo.setAttribute('tangent', new THREE.BufferAttribute(tan, 4));
  return geo;
}

/* =========================================================
   Copas
   s: 0 = borde de la gota → 1 = extremo trasero (lazada)
   t: 0 = borde inferior → 1 = borde superior
   ========================================================= */
const KEY_Y0 = 1.884;          // punta inferior de la gota (frunce del panel)
const KEY_Y1 = 2.08;
const CUP_END = Math.PI - 0.055; // los extremos se atan en el centro de la espalda

const keyX = (y) => {
  const t = clamp((y - KEY_Y0) / (KEY_Y1 - KEY_Y0), 0, 1);
  return 0.004 + 0.078 * Math.pow(Math.sin(t * Math.PI / 2), 0.72);
};

const cupRef = (s) => mix(0.24, CUP_END, s);
const cupTop = (s) => {
  const a = cupRef(s);
  return 2.028 + 0.072 * Math.exp(-Math.pow((a - 0.5) / 0.62, 2))
    - 0.014 * (1 - smooth(0, 0.07, s))
    - 0.012 * smooth(0.7, 1, s);
};
const cupBottom = (s) => KEY_Y0 + 0.042 * smooth(0.2, 2.7, cupRef(s)) + 0.014 * smooth(0.7, 1, s);

function cupPoint(side, s, t, lift, out) {
  const yb = cupBottom(s);
  const yt = cupTop(s);
  const y = mix(yb, yt, t);
  const phiIn = phiForX(keyX(y), y);
  const phi = mix(phiIn, CUP_END, s);
  const a = cupRef(s);

  const front = 1 - smooth(1.0, 1.9, a);
  const bell = Math.pow(Math.sin(Math.PI * t), 0.7);
  const puff = (0.005 + 0.017 * front) * bell;
  // frunce junto a la gota: crestas horizontales que se abren hacia el costado
  const ruche = 0.007 * Math.exp(-s / 0.12) * Math.pow(Math.sin(Math.PI * t), 0.35)
    * Math.sin(t * 11 * Math.PI + 0.7 * Math.sin(s * 13 + t * 2));
  // la lazada recoge un poco la banda en el centro de la espalda
  const tie = 0.0035 * smooth(0.86, 1, s) * Math.sin(t * 5 * Math.PI);

  const r = smoothRadius(y) + 0.012 + puff + ruche + tie + lift;
  return torsoPoint(side * phi, y, r, DEPTH, out);
}

/* =========================================================
   Panel evasé + espalda (una sola pieza alrededor del cuerpo)
   v: 0 = bajo → 1 = borde superior (gota delante, V detrás)
   ========================================================= */
const PANEL_TOP = KEY_Y0;
const GATHER = 0.075;     // semiancho angular del frunce en la punta de la gota
const SIDE_Y = 1.7;       // altura de la abertura en el costado
const BACK_Y = 1.585;     // punta de la V de la espalda

const softBack = (a) => Math.PI - (Math.sqrt((Math.PI - a) ** 2 + 0.07 ** 2) - 0.07);
const SB0 = softBack(Math.PI / 2);

function topEdge(phi) {
  const a = Math.abs(phi);
  if (a <= GATHER) return PANEL_TOP;
  if (a <= Math.PI / 2) {
    const t = (a - GATHER) / (Math.PI / 2 - GATHER);
    return SIDE_Y + (PANEL_TOP - SIDE_Y) * Math.pow(1 - t, 1.7);
  }
  // V de la espalda con la punta apenas redondeada (sin arista vertical en la tela)
  const t = (softBack(a) - SB0) / (Math.PI - SB0);
  return SIDE_Y - (SIDE_Y - BACK_Y) * Math.pow(t, 1.5);
}

// bajo curvo: costados más altos y espalda algo más larga
const hemY = (phi) => 1.005
  + 0.04 * Math.pow(Math.sin(phi), 2)
  - 0.04 * Math.pow(Math.max(0, -Math.cos(phi)), 2)
  + 0.005 * Math.sin(phi * 5 + 0.6);

const depthAt = (y) => DEPTH + 0.1 * smooth(1.5, 1.05, y);

function baseRadius(y) {
  const torso = smoothRadius(y) + 0.014;
  const line = 0.292 + 0.17 * (PANEL_TOP - y) + 0.03 * smooth(1.35, 1.0, y);
  return softMax(torso, line, 0.035);
}

// los pliegues del panel nacen en el frunce y se abren hacia el bajo
const spread = (k) => GATHER + (1.75 - GATHER) * Math.pow(k, 0.7);

function bodyFolds(phi, y, vt) {
  const k = clamp((PANEL_TOP - y) / (PANEL_TOP - 1.0), 0, 1); // 0 arriba, 1 bajo
  const psi = phi / spread(k);
  const front = 0.6 * Math.sin(psi * 5 * Math.PI + 0.5 * Math.sin(psi * 3.1 + k * 5) + 0.3)
    + 0.4 * Math.sin(psi * 8.2 * Math.PI + 1.9 + 0.6 * k);
  // tapeta central: plana por debajo del frunce
  const placket = 1 - 0.85 * (1 - smooth(0.018, 0.07, Math.abs(phi))) * smooth(1.84, 1.76, y);
  const ampF = (0.0024 + 0.02 * Math.pow(k, 1.15)) * placket;

  // frecuencias enteras: el campo es continuo en la costura del centro trasero
  const back = 0.65 * Math.sin(phi * 6 + 0.9 * Math.sin(y * 3.3 + phi) + 1.2)
    + 0.35 * Math.sin(phi * 11 + 2.4 + y * 2.6);
  const ampB = 0.023 * Math.pow(vt, 0.85);

  const w = smooth(1.0, 1.35, Math.abs(psi));
  // caída suave bajo la V de la espalda (cuello vuelto)
  const below = topEdge(phi) - y;
  const cowl = 0.007 * smooth(2.0, 2.7, Math.abs(phi)) * Math.sin(below * 34 - 0.4) * Math.exp(-below / 0.12);
  return mix(front * ampF, back * ampB, w) + cowl;
}

function bodyPoint(phi, v, lift, out) {
  const top = topEdge(phi);
  const hem = hemY(phi);
  const y = mix(hem, top, v);
  let r = baseRadius(y) + bodyFolds(phi, y, 1 - v) + lift;
  r = softMax(r, smoothRadius(y) + 0.007, 0.012);
  return torsoPoint(phi, y, r, depthAt(y), out);
}

// columnas más densas en el centro delantero, donde está el frunce
const panelPhi = (u) => {
  const w = 2 * u - 1;
  return Math.PI * (0.25 * w + 0.75 * w * w * w);
};

/* =========================================================
   Tirante cruzado y lazo
   ========================================================= */
function strapCurve(side, start) {
  const s = side;
  const at = (phi, y, lift) => {
    const p = surfacePoint(phi, y, lift);
    return new THREE.Vector3(p.x, p.y, p.z);
  };
  return new THREE.CatmullRomCurve3([
    start,
    at(s * 0.16, 2.13, 0.06),
    at(s * 0.03, 2.2, 0.05 + (s > 0 ? 0 : 0.025)),
    at(-s * 0.18, 2.255, 0.055),
    at(-s * 0.55, 2.315, 0.07),
    at(-s * 1.05, 2.352, 0.085),
    at(-s * 1.6, 2.37, 0.095),
    at(-s * 2.15, 2.335, 0.075),
    at(-s * 2.6, 2.25, 0.058),
    at(-s * 2.92, 2.165, 0.052),
    at(s * (Math.PI - 0.004), 2.112, 0.05 + (s > 0 ? 0.024 : 0)),
    at(s * (Math.PI - 0.07), 2.05, 0.052),
    at(s * (Math.PI - 0.035), 2.012, 0.052),
  ], false, 'centripetal');
}

function bowCurves() {
  const Y0 = 2.0;
  // coordenadas locales en la espalda: lx hacia la derecha de la pantalla, ly arriba, lz despegue
  const at = (lx, ly, lz) => {
    const y = Y0 + ly;
    const phi = Math.PI - lx / radiusAt(y);
    const p = surfacePoint(phi, y, 0.05 + lz);
    return new THREE.Vector3(p.x, p.y, p.z);
  };
  const loop = (s) => new THREE.CatmullRomCurve3([
    at(s * 0.005, 0.003, 0.022),
    at(s * 0.025, 0.019, 0.034),
    at(s * 0.052, 0.026, 0.04),
    at(s * 0.072, 0.011, 0.038),
    at(s * 0.066, -0.011, 0.034),
    at(s * 0.038, -0.014, 0.03),
    at(s * 0.008, -0.003, 0.024),
  ], false, 'centripetal');
  const tail = (s, len) => new THREE.CatmullRomCurve3([
    at(s * 0.004, -0.005, 0.024),
    at(s * 0.016, -0.05, 0.022),
    at(s * 0.011, -0.11, 0.014),
    at(s * 0.02, -0.17, 0.01),
    at(s * 0.015, -len, 0.008),
  ], false, 'centripetal');
  return {
    curves: [loop(1), loop(-1), tail(1, 0.21), tail(-1, 0.235)],
    knot: at(0, 0, 0.028),
  };
}

/* =========================================================
   Ensamblado
   ========================================================= */
export function createStradivariusDress() {
  const group = new THREE.Group();
  const uniforms = createDissolveUniforms();
  const white = solidMap();

  // satén: brillo alargado en la dirección de la caída (anisotropía vertical)
  const satin = (color, extra = {}) => {
    const m = new THREE.MeshPhysicalMaterial({
      map: white,
      color,
      roughness: 0.36,
      metalness: 0,
      sheen: 0.8,
      sheenRoughness: 0.32,
      sheenColor: new THREE.Color(0x7be0a8),
      envMapIntensity: 1.1,
      ...extra,
    });
    applyDissolve(m, uniforms);
    return m;
  };
  const fabric = satin(GREEN, { anisotropy: 0.45, side: THREE.DoubleSide });
  const cupFabric = satin(GREEN, { anisotropy: 0.25, side: THREE.DoubleSide });
  const trim = satin(GREEN);
  const buttonMat = satin(GREEN_DEEP, { roughness: 0.3 });

  const add = (geo, mat, shadow = false) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = shadow;
    group.add(mesh);
    return mesh;
  };

  /* ---- Copas y ribetes ---- */
  const tmp = new THREE.Vector3();
  const cupS = (u) => Math.pow(u, 1.25);
  [1, -1].forEach((side) => {
    add(gridGeometry(128, 46, (u, v, out) => cupPoint(side, cupS(u), v, 0, out)), cupFabric, true);

    const edge = [];
    const P = (s, t) => cupPoint(side, s, t, 0.003, new THREE.Vector3());
    for (let i = 0; i <= 24; i++) edge.push(P(0, i / 24));            // borde de la gota
    for (let i = 1; i <= 80; i++) edge.push(P(cupS(i / 80), 1));       // borde superior
    for (let i = 1; i <= 10; i++) edge.push(P(1, 1 - i / 10));         // extremo trasero
    for (let i = 79; i >= 1; i--) edge.push(P(cupS(i / 80), 0));       // borde inferior
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge, true, 'centripetal'), 300, 0.0032, 6, true), trim);
  });

  /* ---- Panel evasé y espalda ---- */
  const NU = 260;
  const NV = 110;
  add(gridGeometry(NU, NV, (u, v, out) => bodyPoint(panelPhi(u), v, 0, out), { wrap: true }), fabric, true);

  const ring = (v, lift) => {
    const pts = [];
    for (let i = 0; i < 360; i++) pts.push(bodyPoint(panelPhi(i / 360), v, lift, new THREE.Vector3()));
    return new THREE.CatmullRomCurve3(pts, true, 'centripetal');
  };
  add(new THREE.TubeGeometry(ring(1, 0.002), 480, 0.0028, 6, true), trim); // ribete de aberturas y espalda
  add(new THREE.TubeGeometry(ring(0, 0.0), 480, 0.0024, 5, true), trim);   // bajo enrollado

  /* ---- Tirantes y lazo ---- */
  [1, -1].forEach((side) => {
    const start = cupPoint(side, 0.015, 0.985, 0.006, new THREE.Vector3());
    add(new THREE.TubeGeometry(strapCurve(side, start), 260, 0.0052, 10, false), trim);
  });
  const bow = bowCurves();
  bow.curves.forEach((c) => add(new THREE.TubeGeometry(c, 70, 0.005, 8, false), trim));
  const knot = add(new THREE.SphereGeometry(0.0105, 14, 10), trim);
  knot.position.copy(bow.knot);
  knot.scale.set(1.2, 1, 0.7);

  /* ---- 30 botones forrados sobre la tapeta ---- */
  const count = 30;
  const buttons = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0078, 12, 8), buttonMat, count);
  const mtx = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const scale = new THREE.Vector3(1, 1, 0.62);
  const zAxis = new THREE.Vector3(0, 0, 1);
  const n = new THREE.Vector3();
  const hem0 = hemY(0);
  const vFor = (y) => (y - hem0) / (PANEL_TOP - hem0);
  const yTop = PANEL_TOP - 0.03;
  const yBot = hem0 + 0.032;
  for (let i = 0; i < count; i++) {
    const y = yTop - (i * (yTop - yBot)) / (count - 1);
    const p = bodyPoint(0, vFor(y), 0.005, new THREE.Vector3());
    const a = bodyPoint(0, vFor(y + 0.006), 0.005, tmp.clone());
    const b = bodyPoint(0, vFor(y - 0.006), 0.005, tmp.clone());
    const slope = (a.z - b.z) / (a.y - b.y); // dz/dy
    n.set(0, -slope, 1).normalize();
    q.setFromUnitVectors(zAxis, n);
    mtx.compose(p, q, scale);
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
