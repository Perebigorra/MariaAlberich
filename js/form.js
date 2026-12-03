/* =========================================================
   Geometría base del maniquí (compartida por las prendas)
   Unidades: la base está en y = 0 y el pomo en y ≈ 2.8
   phi = 0 es el frente; x positivo = derecha de la pantalla
   ========================================================= */

export const DEPTH = 0.72; // el busto es más ancho que profundo

// Perfil del torso [radio, altura]
export const TORSO_PROFILE = [
  [0.000, 1.240], [0.378, 1.240], [0.390, 1.254], [0.391, 1.330],
  [0.380, 1.450], [0.352, 1.575], [0.308, 1.690], [0.276, 1.780],
  [0.280, 1.860], [0.300, 1.960], [0.315, 2.040], [0.326, 2.120],
  [0.332, 2.170], [0.326, 2.225], [0.302, 2.268], [0.255, 2.302],
  [0.198, 2.330], [0.160, 2.348], [0.148, 2.362], [0.142, 2.440],
  [0.137, 2.490], [0.130, 2.500], [0.000, 2.500],
];

export const TORSO_BOTTOM = 1.24;

// Radio del torso a una altura dada (interpolación lineal del perfil)
export function radiusAt(y) {
  const p = TORSO_PROFILE;
  if (y <= p[1][1]) return p[1][0];
  for (let i = 1; i < p.length - 2; i++) {
    const [r0, y0] = p[i];
    const [r1, y1] = p[i + 1];
    if (y >= y0 && y <= y1) return r0 + ((y - y0) / (y1 - y0)) * (r1 - r0);
  }
  return p[p.length - 2][0];
}

// Volumen del pecho en la parte delantera
export function bustOffset(x, y) {
  const vy = Math.exp(-Math.pow((y - 1.98) / 0.1, 2));
  const vx = Math.exp(-Math.pow((Math.abs(x) - 0.13) / 0.085, 2));
  return 0.04 * vy * vx;
}

// Punto sobre la superficie del torso, separado `lift` (proporcional al radio)
export function surfacePoint(phi, y, lift = 0.004, out = { x: 0, y: 0, z: 0 }) {
  const r = radiusAt(y) * (1 + lift);
  const x = Math.sin(phi) * r;
  let z = Math.cos(phi) * r * DEPTH;
  if (z > 0) z += bustOffset(x, y);
  out.x = x;
  out.y = y;
  out.z = z;
  return out;
}

// phi en el que la superficie alcanza una x concreta (frente)
export function phiForX(x, y) {
  return Math.asin(Math.max(-1, Math.min(1, x / radiusAt(y))));
}
