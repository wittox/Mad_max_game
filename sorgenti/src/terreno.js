// Pista di prova: 1 x 1 km di deserto con un anello che attraversa le quattro superfici.
import { rum, fbm, liscia, caso } from './rumore.js';

// percorso chiuso; s: 0 asfalto, 1 terra, 2 sabbia, 3 roccia (vale dal punto in poi)
const PERCORSO = [
  [-330, -390, 0], [-330, -230, 0], [-330, -60, 0], [-330, 110, 0], [-328, 250, 0],
  [-300, 345, 1], [-215, 388, 1], [-130, 340, 1], [-95, 250, 1], [-30, 205, 1], [40, 250, 1],
  [110, 330, 2], [220, 352, 2], [318, 290, 2], [330, 180, 2], [265, 95, 2],
  [285, 0, 3], [352, -90, 3], [345, -205, 3], [262, -270, 3], [215, -355, 3],
  [110, -395, 1], [10, -335, 1], [-70, -300, 1], [-160, -345, 1], [-215, -430, 1], [-290, -455, 0],
];
export const SOLE = (() => { const a = [0.72, 0.30, 0.66], l = Math.hypot(...a); return a.map(x => x / l); })();

export class Terreno {
  constructor() {
    const N = this.N = 1024; this.passo = 1; this.meta = (N - 1) / 2; this.dati = true;
    this.creaPercorso();
    this.liscio = new Float32Array(N * N); this.sup = new Uint8Array(N * N * 4);
    this.genera(); this.ombre(); this.spargi();
    this._n = [0, 1, 0];
  }

  creaPercorso() {
    const K = PERCORSO, n = K.length, pt = []; let l = 0;
    for (let i = 0; i < n; i++) {
      const a = K[(i + n - 1) % n], b = K[i], c = K[(i + 1) % n], d = K[(i + 2) % n], m = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 1.0);
      for (let k = 0; k < m; k++) {
        const t = k / m, t2 = t * t, t3 = t2 * t, f = (p, q, r, s) => 0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t2 + (3 * q - p - 3 * r + s) * t3);
        pt.push({ x: f(a[0], b[0], c[0], d[0]), z: f(a[1], b[1], c[1], d[1]), s: b[2] });
      }
    }
    for (let i = 0; i < pt.length; i++) { const p = pt[i], q = pt[(i + 1) % pt.length]; const dx = q.x - p.x, dz = q.z - p.z, h = Math.hypot(dx, dz); p.tx = dx / h; p.tz = dz / h; p.l = l; l += h; }
    this.percorso = pt; this.lunghezza = l;
  }

  base(x, z) { return fbm(x / 270 + 3.1, z / 270 - 1.7, 3) * 9 + fbm(x / 70, z / 70, 3) * 1.5; }

  genera() {
    const N = this.N, M = this.meta, H = new Float32Array(N * N), dist = new Float32Array(N * N).fill(1e3), quale = new Uint16Array(N * N), pt = this.percorso, np = pt.length;
    // distanza dal percorso
    const RG = 44;
    for (let i = 0; i < np; i += 2) {
      const p = pt[i], cx = Math.round(p.x + M), cz = Math.round(p.z + M);
      for (let j = Math.max(0, cz - RG); j <= Math.min(N - 1, cz + RG); j++) for (let k = Math.max(0, cx - RG); k <= Math.min(N - 1, cx + RG); k++) {
        const dx = k - M - p.x, dz = j - M - p.z, d = dx * dx + dz * dz, id = j * N + k; if (d < dist[id]) { dist[id] = d; quale[id] = i; }
      }
    }
    // quota della strada: terreno di base ammorbidito, più dossi e cunette
    let h = new Float32Array(np); for (let i = 0; i < np; i++) h[i] = this.base(pt[i].x, pt[i].z);
    for (let g = 0; g < 3; g++) { const o = new Float32Array(np), R = 26; let s = 0; for (let k = -R; k <= R; k++) s += h[(k + np) % np]; for (let i = 0; i < np; i++) { o[i] = s / (2 * R + 1); s += h[(i + R + 1) % np] - h[(i - R + np) % np]; } h = o; }
    for (let i = 0; i < np; i++) {
      const p = pt[i], l = p.l;
      const w = s => { let c = 0; for (let k = -30; k <= 30; k += 6) c += pt[(i + k + np) % np].s === s ? 1 : 0; return c / 11; };
      p.w = [w(0), w(1), w(2), w(3)];
      h[i] += p.w[1] * (Math.pow(Math.max(0, rum(l / 34, 5.5)), 1.3) * 2.3) + p.w[2] * rum(l / 38, 9.5) * 2.6 + p.w[3] * rum(l / 13, 2.5) * 0.45;
      p.y = h[i];
    }
    const s4 = this.sup;
    for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) {
      const id = j * N + k, x = k - M, z = j - M; let y = this.base(x, z);
      const wx = rum(x / 130, z / 130) * 60, wz = rum(x / 130 + 9, z / 130 + 4) * 60;
      const dune = 1 - liscia(150, 255, Math.hypot((x + wx * 0.8 - 235), (z + wz * 0.8 - 235)));
      const d = Math.sqrt(dist[id]) * (dist[id] < 1e3 || true ? 1 : 1), dd = dist[id] >= 999 && d > 31 ? 99 : d, p = pt[quale[id]];
      if (dune > 0.001) {
        const u = (x * 0.8 + z * 0.6 + wx * 0.9) / 62, t = u - Math.floor(u), am = 3.2 + 4.8 * (rum(x / 95 + 40, z / 95) + 0.5);
        const pr = t < 0.68 ? liscia(0, 0.68, t) : liscia(0, 0.32, 1 - t);
        y += dune * (pr * am + 1.2 + rum(x / 17, z / 17) * 0.35);
      }
      // canyon e bordi: altopiani di roccia a gradoni
      const bordo = Math.max(Math.abs(x + wx * 0.35), Math.abs(z + wz * 0.35));
      const cany = (1 - liscia(150, 260, Math.hypot(x + wx * 0.5 - 330, (z + wz * 0.5 + 170) * 0.85)));
      let mesa = 0;
      if (bordo > 415 || cany > 0) {
        const lib = liscia(13, 31, dd === 99 ? 60 : dd), nn = fbm(x / 62 + 8, z / 62 + 2, 4) * 0.5;
        mesa = Math.max(liscia(0.42, 0.78, cany * 0.95 + nn * 0.55) * lib * 27, liscia(446, 484, bordo + nn * 60) * liscia(11, 28, dd === 99 ? 60 : dd) * (34 + nn * 40));
        if (mesa > 0.2) { const g = 7.5, q = mesa / g + rum(x / 23, z / 23) * 0.35, f = Math.floor(q), r = q - f; mesa = Math.max(0, (f + liscia(0.55, 0.98, r) * 0.86 + r * 0.14 - rum(x / 23, z / 23) * 0.35) * g) + fbm(x / 9, z / 9, 3) * 1.1 * Math.min(1, mesa / 5); }
      }
      y += mesa;
      // la strada scava il suo posto
      let wA = 0, wR = 0, wS = dune, largo = 5.2;
      if (dd < 40) {
        const W = p.w, k0 = W[2] * 0.62, vic = 1 - liscia(largo + 1.5, 24 - W[3] * 7, dd);
        y = y * (1 - vic * (1 - k0 * 0.8)) + p.y * vic * (1 - k0 * 0.8);
        if (W[1] > 0) y -= W[1] * 0.10 * Math.exp(-Math.pow((dd - 1.0) / 0.5, 2));            // solchi delle ruote
        y += (W[1] + W[0] * 0.5) * 0.28 * Math.exp(-Math.pow((dd - 7.2) / 1.5, 2)) * (0.6 + rum(x / 11, z / 11));  // cordolo di terra
        const rosic = fbm(x / 6.5, z / 6.5, 3) * 2.6 + rum(x / 1.9, z / 1.9) * 0.5;
        wA = W[0] > 0.5 ? 1 - liscia(4.1, 5.0, dd + rosic * 0.75 + (1 - W[0]) * 8) : 0;
        const buco = fbm(x / 8 + 50, z / 8, 2); if (buco > 0.40 && wA > 0) { const b = liscia(0.40, 0.50, buco); wA *= 1 - b; y -= b * 0.055; }
        if (wA > 0) y += wA * 0.045;
        wR = Math.max(0, W[3] * 1.35 - 0.2) * (1 - liscia(9, 17, dd + rosic * 2));
        wS *= 1 - (W[3]) * 0.9;
        if (W[0] > 0.6) wS = Math.max(wS, liscia(0.33, 0.48, fbm(x / 34 + 3, z / 34 + 12, 3)) * 0.8 * (1 - wA * 0.5));
      } else wS = Math.max(wS, liscia(0.26, 0.42, fbm(x / 60 + 3, z / 60 + 12, 3)) * 0.85);
      if (mesa > 0.6) wR = Math.max(wR, liscia(0.6, 2.2, mesa));
      H[id] = y;
      wA = Math.min(1, wA); wR = Math.min(1 - wA, wR); wS = Math.min(1 - wA - wR, wS); const q = id * 4;
      s4[q] = wA * 255; s4[q + 2] = wS * 255; s4[q + 3] = wR * 255; s4[q + 1] = 255 - s4[q] - s4[q + 2] - s4[q + 3];
    }
    // filtro 1-6-1: la stessa superficie morbida per ruote, cassa e grafica
    const T = new Float32Array(N * N), L = this.liscio; this.grezzo = H;
    for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) T[j * N + k] = (H[j * N + Math.max(0, k - 1)] + 6 * H[j * N + k] + H[j * N + Math.min(N - 1, k + 1)]) / 8;
    for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) L[j * N + k] = (T[Math.max(0, j - 1) * N + k] + 6 * T[j * N + k] + T[Math.min(N - 1, j + 1) * N + k]) / 8;
    this.dist = dist;
  }

  // ombra del sole precalcolata: si cammina verso il sole portandosi dietro l'altezza dell'ombra
  ombre() {
    const N = this.N, L = this.liscio, sh = new Float32Array(N * N), out = this.ombra = new Float32Array(N * N), [sx, sy, sz] = SOLE;
    const perX = Math.abs(sx) >= Math.abs(sz), k = perX ? sz / sx : sx / sz, dir = perX ? Math.sign(sx) : Math.sign(sz), cal = sy / Math.max(Math.abs(sx), Math.abs(sz));
    for (let a = 0; a < N; a++) {
      const p = dir > 0 ? N - 1 - a : a, pp = p + dir;
      for (let q = 0; q < N; q++) {
        const id = perX ? q * N + p : p * N + q; let s = -1e9;
        if (pp >= 0 && pp < N) { const f = q + k * dir, f0 = Math.floor(f), t = f - f0; if (f0 >= 0 && f0 < N - 1) { const g = i => perX ? i * N + pp : pp * N + i; const a0 = Math.max(sh[g(f0)], L[g(f0)]), a1 = Math.max(sh[g(f0 + 1)], L[g(f0 + 1)]); s = a0 + (a1 - a0) * t - cal; } }
        sh[id] = s; out[id] = 1 - liscia(-0.05, 0.75, s - L[id]);
      }
    }
  }

  // sassi (solidi), cespugli, bidoni e pali: posizioni sempre uguali
  spargi() {
    const r = caso(4242), rocce = this.rocce = [], cesp = this.cespugli = [], M = this.meta;
    const dd = (x, z) => { const d = this.dist[Math.round(z + M) * this.N + Math.round(x + M)]; return d >= 999 ? 99 : Math.sqrt(d); };
    for (let i = 0; i < 9000 && rocce.length < 230; i++) {
      const x = (r() - 0.5) * 960, z = (r() - 0.5) * 960, d = dd(x, z), o = [0, 0, 0, 0]; this.superficie(x, z, o);
      if (d < 8.5 || r() > 0.10 + o[3] * 0.9 - o[2] * 0.09) continue;
      // niente massi incollati alle pareti
      if (Math.hypot(this.altezza(x + 1.5, z) - this.altezza(x - 1.5, z), this.altezza(x, z + 1.5) - this.altezza(x, z - 1.5)) > 1.8) continue;
      let g = 0.35 + Math.pow(r(), 3.2) * 2.7; if (d < 14) g = Math.min(g, 0.9);
      rocce.push({ x, z, g, tipo: (r() * 5) | 0, rot: r() * 6.28, schiaccia: 0.62 + r() * 0.4, incl: (r() - 0.5) * 0.5, y: this.altezza(x, z) - g * (0.18 + r() * 0.2) });
    }
    for (let i = 0; i < 30000 && cesp.length < 1500; i++) {
      const x = (r() - 0.5) * 980, z = (r() - 0.5) * 980, o = [0, 0, 0, 0]; this.superficie(x, z, o);
      if (dd(x, z) < 6.3 || o[2] > 0.5 || o[3] > 0.45 || rum(x / 45, z / 45) < r() * 0.7 - 0.25) continue;
      cesp.push({ x, z, y: this.altezza(x, z) - 0.03, g: 0.35 + r() * 0.75, rot: r() * 6.28, tipo: (r() * 3) | 0 });
    }
    const pt = this.percorso, np = pt.length, bid = this.bidoni = [], pali = this.pali = [];
    for (let i = 0; i < np; i++) {
      const p = pt[i];
      if (p.w[0] > 0.9 && i % 46 === 20) pali.push({ x: p.x + 11.5, z: p.z + (r() - 0.5) * 3, incl: (r() - 0.5) * 0.18, incl2: (r() - 0.5) * 0.14, rot: Math.atan2(p.tx, p.tz) });
      if (p.w[2] > 0.9 && i % 58 === 12) { const s = i % 116 < 58 ? 1 : -1; bid.push([p.x + p.tz * 6.6 * s, p.z - p.tx * 6.6 * s]); }
    }
    const gr = (i, lato, n) => { const p = pt[i]; for (let a = 0; a < n; a++) for (let b = 0; b <= a; b++) bid.push([p.x + p.tz * lato + p.tx * a * 0.72 + p.tz * (b - a / 2) * 0.7, p.z - p.tx * lato + p.tz * a * 0.72 - p.tx * (b - a / 2) * 0.7]); };
    gr(330, 1.5, 4); gr(1010, -3, 3); gr(1980, 2, 3);
    this.bidoni = bid;
  }

  campo(A, x, z) { // B-spline quadratica: superficie continua, senza spigoli
    const N = this.N, u = x + this.meta, v = z + this.meta, i = Math.min(N - 2, Math.max(1, Math.round(u))), j = Math.min(N - 2, Math.max(1, Math.round(v)));
    const a = Math.max(-0.5, Math.min(0.5, u - i)), b = Math.max(-0.5, Math.min(0.5, v - j));
    const a0 = 0.5 * (0.5 - a) * (0.5 - a), a1 = 0.75 - a * a, a2 = 0.5 * (0.5 + a) * (0.5 + a), b0 = 0.5 * (0.5 - b) * (0.5 - b), b1 = 0.75 - b * b, b2 = 0.5 * (0.5 + b) * (0.5 + b);
    const r = j * N + i; return b0 * (a0 * A[r - N - 1] + a1 * A[r - N] + a2 * A[r - N + 1]) + b1 * (a0 * A[r - 1] + a1 * A[r] + a2 * A[r + 1]) + b2 * (a0 * A[r + N - 1] + a1 * A[r + N] + a2 * A[r + N + 1]);
  }
  altezza(x, z) { return this.campo(this.grezzo, x, z); }
  normale(x, z) { const e = 0.35, dx = (this.altezza(x + e, z) - this.altezza(x - e, z)) / (2 * e), dz = (this.altezza(x, z + e) - this.altezza(x, z - e)) / (2 * e), l = Math.hypot(dx, 1, dz); return [-dx / l, 1 / l, -dz / l]; }
  superficie(x, z, o) {
    const N = this.N, S = this.sup, u = Math.min(N - 2, Math.max(0, x + this.meta)), v = Math.min(N - 2, Math.max(0, z + this.meta)), i = u | 0, j = v | 0, a = u - i, b = v - j, r = (j * N + i) * 4, d = N * 4;
    for (let k = 0; k < 4; k++) o[k] = ((S[r + k] * (1 - a) + S[r + 4 + k] * a) * (1 - b) + (S[r + d + k] * (1 - a) + S[r + d + 4 + k] * a) * b) / 255;
  }
  suolo(x, z) { // altezza + ruvidità fine che si sente nelle sospensioni
    const o = this._s || (this._s = [0, 0, 0, 0]); this.superficie(x, z, o); let m = 0;
    if (o[0] > 0.02) { const c = rum(x / 2.3, z / 2.3); m += o[0] * (rum(x * 0.9, z * 0.9) * 0.007 - (c > 0.42 ? (c - 0.42) * 0.22 : 0)); }
    if (o[1] > 0.02) m += o[1] * (rum(x * 0.62, z * 0.62) * 0.030 + rum(x * 1.7, z * 1.7) * 0.012);
    if (o[2] > 0.02) m += o[2] * rum(x * 0.5, z * 0.5) * 0.034;
    if (o[3] > 0.02) m += o[3] * (rum(x * 0.8, z * 0.8) * 0.062 + rum(x * 1.9 + 7, z * 1.9) * 0.022);
    return this.altezza(x, z) + m;
  }
}
