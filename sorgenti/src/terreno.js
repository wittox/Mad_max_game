// Il mondo: 2 x 2 km di deserto, sempre uguale. Al centro il vecchio anello con le quattro superfici, attorno i posti da scoprire.
// genera() fa solo conti e restituisce dati semplici: gira anche in un Web Worker. La classe Terreno serve a interrogarli.
import { rum, fbm, liscia, caso } from './rumore.js';

export const SOLE = (() => { const a = [0.72, 0.30, 0.66], l = Math.hypot(...a); return a.map(x => x / l); })();
const N = 2048, M = (N - 1) / 2, mix = (a, b, t) => a + (b - a) * t, lim = (x, a, b) => Math.max(a, Math.min(b, x));

// ------------------------------------------------------------------ posti
export const MONTE = { x: -640, z: 690, alto: 118, r0: 27, r1: 250, esp: 1.35 }, CAVA = { x: 820, z: -820, fondo: -36 }, LAGO = { x: -700, z: -700, r: 215 }, NAVE = { x: 650, z: 700 }, GOLA = { x: 800, z: 40 };
/** Dove stanno i mezzi. rot: direzione da cui arriva la strada (il mezzo guarda da quella parte). */
export const POSTI = [
  { id: 'distributore', mezzo: 'toro', x: -286, z: -96, rot: -Math.PI / 2, raggio: 28 },
  { id: 'vetta', mezzo: 'stambecco', x: MONTE.x, z: MONTE.z, rot: -.82, raggio: 16 },
  { id: 'cava', mezzo: 'mammut', x: CAVA.x, z: CAVA.z, rot: 2.45, raggio: 38 },
  { id: 'nave', mezzo: 'scorpione', x: NAVE.x, z: NAVE.z, rot: -2.5, raggio: 45 },
  { id: 'aereo', mezzo: 'cerasta', x: -745, z: -735, rot: .95, raggio: 45 },
  { id: 'portale', mezzo: 'ariete', x: GOLA.x, z: GOLA.z, rot: -1.9, raggio: 20 },
];

// ------------------------------------------------------------------ strade
// punti [x, z, superficie, quota]; superficie: 0 asfalto, 1 terra, 2 sabbia, 3 roccia (vale dal punto in poi)
const PERCORSO = [
  [-330, -390, 0], [-330, -230, 0], [-330, -60, 0], [-330, 110, 0], [-328, 250, 0],
  [-300, 345, 1], [-215, 388, 1], [-130, 340, 1], [-95, 250, 1], [-30, 205, 1], [40, 250, 1],
  [110, 330, 2], [220, 352, 2], [318, 290, 2], [330, 180, 2], [265, 95, 2],
  [285, 0, 3], [352, -90, 3], [345, -205, 3], [262, -270, 3], [215, -355, 3],
  [110, -395, 1], [10, -335, 1], [-70, -300, 1], [-160, -345, 1], [-215, -430, 1], [-290, -455, 0],
];
/** Spirale su un cono: da (r, quota) iniziali a finali, con pendenza costante. */
function spirale(cx, cz, ang, verso, h0, h1, pend, raggio, sup) {
  const o = [], d = 14, dh = Math.sign(h1 - h0) * d * pend; let a = ang, h = h0, r = raggio(h);
  for (;;) { o.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r, sup, h]); if ((h1 - h) * Math.sign(dh) <= 0) break; const g = Math.sign(dh) > 0 ? Math.min(h1, h + dh) : Math.max(h1, h + dh), q = raggio(g); a += verso * Math.sqrt(Math.max(9, d * d - (q - r) ** 2 - dh * dh)) / ((q + r) / 2); h = g; r = q; }
  return o;
}
const quotaMonte = r => MONTE.alto * Math.pow(1 - lim((r - MONTE.r0) / MONTE.r1, 0, 1), MONTE.esp), raggioMonte = h => MONTE.r0 + MONTE.r1 * (1 - Math.pow(lim(h / MONTE.alto, 0, 1), 1 / MONTE.esp));
const SALITA = spirale(MONTE.x, MONTE.z, -.26, 1, 3, MONTE.alto, .135, raggioMonte, 1), DISCESA = spirale(CAVA.x, CAVA.z, 2.52, 1, 0, CAVA.fondo, .13, h => mix(146, 60, h / CAVA.fondo), 1);
/** In cima la spirale lascia il posto a una curva larga, che entra dritta fra i due pali con i catarifrangenti: misure nel riferimento della vetta */
const ARRIVO = [[18.3, 22.7, 2.1], [9.3, 21.5, .7], [2.6, 15.6, 0], [0, 7, 0]].map(([x, z, giu]) => { const g = POSTI[1].rot, c = Math.cos(g), q = Math.sin(g); return [MONTE.x + x * c + z * q, MONTE.z - x * q + z * c, 1, MONTE.alto - giu]; });
/** Le altre strade: da e a dicono su quale strada già fatta si innestano (la quota lì combacia); stretta: gola con le pareti addosso. quote: true = quella scritta nei punti. */
const STRADE = [
  { nome: 'cava', da: true, punti: [[186, -372, 1], [250, -425, 1], [340, -515, 1], [470, -590, 1], [600, -655, 1], [672, -715, 1], ...DISCESA, [CAVA.x + 22, CAVA.z - 26, 1, CAVA.fondo], [CAVA.x + 11, CAVA.z - 12.5, 1, CAVA.fondo]], quote: true },
  { nome: 'gola', da: true, punti: [[352, -92, 3], [425, -72, 1], [520, -18, 1], [600, 22, 1], [672, -4, 1], [738, 18, 1], [784, 34, 1]], stretta: true },
  { nome: 'dune', da: true, punti: [[316, 292, 2], [372, 335, 2], [418, 425, 2], [500, 505, 2], [560, 570, 2], [604, 622, 2], [628, 668, 2]] },
  { nome: 'monte', da: true, punti: [[-317, 302, 1], [-332, 400, 1], [-362, 510, 1], [-380, 580, 1], ...SALITA.slice(0, 60), ...ARRIVO], quote: true },
  { nome: 'sale', da: true, punti: [[-300, -450, 1], [-372, -500, 1], [-450, -565, 1], [-520, -612, 1], [-560, -632, 1]] },
  { nome: 'est', da: true, a: true, punti: [[585, -648, 1], [690, -585, 1], [835, -500, 1], [905, -350, 1], [890, -180, 3], [908, -20, 3], [902, 150, 3], [880, 300, 1], [872, 440, 1], [900, 580, 2], [880, 740, 2], [790, 870, 2], [620, 912, 2], [440, 885, 0], [230, 905, 0], [20, 880, 0], [-160, 840, 0], [-290, 760, 1], [-335, 640, 1], [-364, 520, 1]] },
  { nome: 'ovest', da: true, punti: [[-350, 470, 1], [-450, 392, 1], [-600, 352, 1], [-745, 330, 0], [-862, 235, 0], [-900, 70, 0], [-898, -110, 0], [-880, -290, 0], [-820, -410, 1], [-745, -478, 1], [-715, -508, 1]] },
  { nome: 'sosta', segno: true, punti: [[-330, -110, 1], [-319, -99.5, 1], [-306, -97, 1], [-288, -96, 1], [-306, -95, 1], [-319, -92.5, 1], [-330, -82, 1]] },
  { nome: 'sud', da: false, a: true, punti: [[-505, -770, 1], [-400, -835, 2], [-250, -880, 2], [-90, -862, 2], [60, -890, 2], [220, -858, 1], [370, -872, 1], [490, -800, 1], [545, -710, 1], [600, -655, 1]] },
];

/** Spline chiusa o aperta, un punto al metro: { x, z, tx, tz, l, s, y? } */
function linea(K, chiusa) {
  const n = K.length, pt = [], P = i => chiusa ? K[(i + n) % n] : K[lim(i, 0, n - 1)]; let l = 0;
  for (let i = 0; i < (chiusa ? n : n - 1); i++) {
    const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2), m = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]));
    for (let k = 0; k < m; k++) { const t = k / m, t2 = t * t, t3 = t2 * t, f = q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3); const o = { x: f(0), z: f(1), s: b[2] }; if (b[3] !== undefined && c[3] !== undefined) o.q = mix(b[3], c[3], t); pt.push(o); }
  }
  const np = pt.length; for (let i = 0; i < np; i++) { const p = pt[i], q = chiusa ? pt[(i + 1) % np] : pt[Math.min(np - 1, i + 1)], o = q === p ? pt[i - 1] : p, dx = q.x - o.x, dz = q.z - o.z, h = Math.hypot(dx, dz) || 1; p.tx = dx / h; p.tz = dz / h; p.l = l; l += h; }
  for (let i = 0; i < np; i++) { const w = [0, 0, 0, 0]; for (let k = -30; k <= 30; k += 6) w[pt[chiusa ? (i + k + np) % np : lim(i + k, 0, np - 1)].s] += 1 / 11; pt[i].w = w; }
  return pt;
}
/** Media mobile ripetuta tre volte. */
function ammorbidisci(h, chiusa, R = 26) { const n = h.length, c = i => chiusa ? (i + n * 2) % n : lim(i, 0, n - 1); for (let g = 0; g < 3; g++) { const o = new Float32Array(n); let s = 0; for (let k = -R; k <= R; k++) s += h[c(k)]; for (let i = 0; i < n; i++) { o[i] = s / (2 * R + 1); s += h[c(i + R + 1)] - h[c(i - R)]; } h = o; } return h; }

// ------------------------------------------------------------------ campi lenti: calcolati ogni 4 metri e poi allargati con una cubica (il rumore costa caro)
const G4 = N / 4 + 3;
function lento(f) { // -> righe già allargate in x: G4 righe da N
  const C = new Float32Array(G4 * G4), o = new Float32Array(G4 * N); for (let j = 0; j < G4; j++) for (let i = 0; i < G4; i++) C[j * G4 + i] = f((i - 1) * 4 - M, (j - 1) * 4 - M);
  for (let j = 0; j < G4; j++) for (let i = 0; i < N; i++) { const a = i >> 2, W = PESI[i & 3], r = j * G4 + a; o[j * N + i] = C[r] * W[0] + C[r + 1] * W[1] + C[r + 2] * W[2] + C[r + 3] * W[3]; }
  return o;
}
const PESI = [0, .25, .5, .75].map(t => [(-t + 2 * t * t - t ** 3) / 2, (2 - 5 * t * t + 3 * t ** 3) / 2, (t + 4 * t * t - 3 * t ** 3) / 2, (t ** 3 - t * t) / 2]);
function riga(C, j, o) { const a = (j >> 2) * N, W = PESI[j & 3], [p, q, r, s] = W; for (let i = 0; i < N; i++) o[i] = C[a + i] * p + C[a + N + i] * q + C[a + 2 * N + i] * r + C[a + 3 * N + i] * s; return o; }

const base = (x, z) => { const f = liscia(470, 760, Math.max(Math.abs(x), Math.abs(z))); return fbm(x / 270 + 3.1, z / 270 - 1.7, 3) * 9 + fbm(x / 70, z / 70, 3) * 1.5 + (f > 0 ? f * fbm(x / 520 - 8, z / 520 + 3, 2) * 16 : 0); };

export function genera(avanza = () => {}) {
  const NN = N * N, H = new Float32Array(NN), dist = new Float32Array(NN).fill(1e4), quale = new Uint16Array(NN), sup = new Uint8Array(NN * 4), RG = 44;
  // ---- strade: punti e distanza di ogni cella dalla più vicina
  const strade = [{ nome: 'anello', chiusa: true, pt: linea(PERCORSO, true) }, ...STRADE.map(s => ({ ...s, punti: undefined, pt: linea(s.punti, false) }))], tutti = [], celle = [];
  // un punto ogni 8 metri dà il vicino approssimato, poi la proiezione sulla tangente lo rende esatto
  const D = new Float32Array(NN), Q = new Uint16Array(NN), A = new Uint8Array(NN), idx = new Int32Array(400000), PASSO = 8; // A: celle già toccate da questa strada
  for (const s of strade) {
    const pt = s.pt, p0 = tutti.length, np = pt.length; for (const p of pt) tutti.push(p); s.p0 = p0; let ni = 0; const X = Float64Array.from(pt, p => p.x + M), Z = Float64Array.from(pt, p => p.z + M), TX = Float64Array.from(pt, p => p.tx), TZ = Float64Array.from(pt, p => p.tz), R2 = (RG + 2) * (RG + 2);
    for (let i = 0; i < np + PASSO - 1; i += PASSO) {
      const e = Math.min(i, np - 1), px = X[e], pz = Z[e], j0 = Math.max(0, Math.ceil(pz - RG - 2)), j1 = Math.min(N - 1, Math.floor(pz + RG + 2));
      for (let j = j0; j <= j1; j++) { const dz = j - pz, w = Math.sqrt(R2 - dz * dz), k0 = Math.max(0, Math.ceil(px - w)), k1 = Math.min(N - 1, Math.floor(px + w)); for (let id = j * N + k0, dx = k0 - px, f = j * N + k1; id <= f; id++, dx++) { const d = dx * dx + dz * dz; if (A[id] === 0) { A[id] = 1; idx[ni++] = id; D[id] = d; Q[id] = e; } else if (d < D[id]) { D[id] = d; Q[id] = e; } } }
    }
    const I = idx.slice(0, ni).sort(), d = new Float32Array(ni), q = new Uint16Array(ni); let m = 0;
    for (let c = 0; c < ni; c++) { const id = I[c], x = id % N, z = (id / N) | 0; A[id] = 0; let i = Q[id]; for (let g = 0; g < 3; g++) { let k = Math.round((x - X[i]) * TX[i] + (z - Z[i]) * TZ[i]); if (k === 0) break; k += i; i = s.chiusa ? (k + np) % np : k < 0 ? 0 : k >= np ? np - 1 : k; } const e = Math.hypot(x - X[i], z - Z[i]); if (e > RG) continue; I[m] = id; d[m] = e; q[m++] = i; if (e < dist[id]) { dist[id] = e; quale[id] = p0 + i; } }
    celle.push({ I: I.subarray(0, m), d: d.subarray(0, m), q: q.subarray(0, m) });
  }
  avanza(.2);
  const stretta = new Uint8Array(tutti.length); for (const s of strade) if (s.stretta) stretta.fill(1, s.p0, s.p0 + s.pt.length);

  // ---- forme grandi
  const B = lento(base), WX = lento((x, z) => rum(x / 130, z / 130) * 60), WZ = lento((x, z) => rum(x / 130 + 9, z / 130 + 4) * 60), SA = lento((x, z) => fbm(x / 60 + 3, z / 60 + 12, 3)), BT = lento((x, z) => fbm(x / 150 + 20, z / 150 - 7, 3)); avanza(.35);
  const rB = new Float32Array(N), rX = new Float32Array(N), rZ = new Float32Array(N), rS = new Float32Array(N), rT = new Float32Array(N);
  const yLago = base(LAGO.x, LAGO.z) - 3.2, yCava = base(CAVA.x, CAVA.z) * .5, yMonte = base(MONTE.x, MONTE.z) * .3, sale = new Uint8Array(512 * 512), zona = new Uint8Array(512 * 512 * 4), TI = lento((x, z) => fbm(x / 210 - 4, z / 210 + 9, 3)), rI = new Float32Array(N);
  for (let j = 0; j < N; j++) {
    const z = j - M; riga(B, j, rB); riga(WX, j, rX); riga(WZ, j, rZ); riga(SA, j, rS); riga(BT, j, rT); riga(TI, j, rI);
    for (let k = 0; k < N; k++) {
      const id = j * N + k, x = k - M, wx = rX[k], wz = rZ[k], dd = dist[id], fuori = Math.max(Math.abs(x), Math.abs(z)); let y = rB[k], duna = 0, mesa = 0, roc = 0, bt = fuori > 500 ? liscia(500, 640, fuori) : 0;
      // dune: quelle dell'anello e quelle alte della nave
      if (x > -60 && x < 540 && z > -60 && z < 540) { duna = 1 - liscia(150, 255, Math.hypot(x + wx * 0.8 - 235, z + wz * 0.8 - 235)); if (duna > 0.001) { const u = (x * 0.8 + z * 0.6 + wx * 0.9) / 62, t = u - Math.floor(u), am = 3.2 + 4.8 * (rum(x / 95 + 40, z / 95) + 0.5), pr = t < 0.68 ? liscia(0, 0.68, t) : liscia(0, 0.32, 1 - t); y += duna * (pr * am + 1.2 + rum(x / 17, z / 17) * 0.35); } }
      if (x > 340 && z > 390) { const r = Math.hypot(x + wx * .6 - NAVE.x, z + wz * .6 - NAVE.z), d = 1 - liscia(190, 290, r); if (d > .001) { const u = (x * .55 + z * .84 + wz * 1.1) / 104, t = u - Math.floor(u), am = 8 + 9 * (rum(x / 140 + 11, z / 140) + .5), pr = t < .70 ? liscia(0, .70, t) : liscia(0, .30, 1 - t); y += d * (pr * am + 1.5 + rum(x / 19, z / 19) * .5); duna = Math.max(duna, d); bt *= 1 - d; } }
      // montagna: cono a gradoni con costoni di roccia, la strada le gira attorno
      if (x < -300 && z > 350) { const r = Math.hypot(x - MONTE.x, z - MONTE.z); if (r < 330) { const dentro = liscia(20, 60, r), a = quotaMonte(r + (wx * .22 + rum(x / 34, z / 34) * 15) * dentro), k0 = 1 - liscia(225, 325, r), libera = liscia(7, 26, dd); let h = a; if (h > 2) { const g = 11, q = h / g + rum(x / 31, z / 31) * .5, f = Math.floor(q), e = q - f, gr = (f + liscia(.35, .95, e) - rum(x / 31, z / 31) * .5) * g; h = mix(h, gr, .75 * dentro * (.25 + .75 * libera)) + (fbm(x / 13, z / 13, 3) * 3.4 + Math.abs(rum(x / 22 + 5, z / 22)) * 5) * libera * dentro * Math.min(1, h / 12); } y = mix(y, yMonte, k0) + h; roc = Math.max(roc, liscia(3, 9, a) * (.35 + .65 * libera)); bt *= 1 - k0; } }
      // cava a gradoni
      if (x > 560 && z < -560) { const dx = x - CAVA.x, dz = z - CAVA.z, r = Math.hypot(dx, dz) + rum(x / 26, z / 26) * 7 * liscia(40, 60, Math.hypot(dx, dz)) + rum(x / 7, z / 7) * 1.2; const k0 = 1 - liscia(150, 235, r); if (k0 > 0) { const g = liscia(45, 50, r) + liscia(80, 86, r) + liscia(114, 121, r); y = mix(y, yCava, k0) + CAVA.fondo * (1 - g / 3) + (5.5 + rum(x / 15, z / 15) * 5) * Math.exp(-(((r - 146) / 13) ** 2)) * liscia(9, 24, dd); roc = Math.max(roc, (1 - liscia(120, 134, r)) * .75); bt *= 1 - k0; } }
      // lago salato
      if (x < -390 && z < -390) { const r = Math.hypot(x + wx * .45 - LAGO.x, z + wz * .45 - LAGO.z), k0 = 1 - liscia(LAGO.r - 5, LAGO.r + 75, r); if (k0 > 0) { y = mix(y, yLago, k0); bt *= 1 - k0; if ((j & 3) === 1 && (k & 3) === 1) sale[(j >> 2) * 512 + (k >> 2)] = 255 * (1 - liscia(LAGO.r - 16, LAGO.r + 10, r + fbm(x / 22, z / 22, 2) * 22)); } }
      // altopiani: canyon dell'anello, gola, bordo del mondo, torri di roccia sparse
      const bordo = fuori > 850 ? Math.max(Math.abs(x + wx * 0.35), Math.abs(z + wz * 0.35)) : 0, cany = x > 40 && x < 640 && z > -500 && z < 170 ? 1 - liscia(150, 260, Math.hypot(x + wx * 0.5 - 330, (z + wz * 0.5 + 170) * 0.85)) : 0, gol = x > 440 && z > -210 && z < 290 ? 1 - liscia(.60, 1, Math.hypot((x + wx * .35 - 735) / 262, (z + wz * .35 - 34) / 172)) : 0, tor = bt > 0 ? liscia(.30, .40, rT[k]) * bt : 0;
      if (bordo > 920 || cany > 0 || gol > 0 || tor > .001) {
        const st = stretta[quale[id]] && dd < 44, lib = st ? liscia(6.5, 17, dd) : liscia(13, 31, dd), nn = fbm(x / 62 + 8, z / 62 + 2, 4) * 0.5, pad = gol > 0 ? liscia(23, 36, Math.hypot(x - GOLA.x, z - GOLA.z) + nn * 14) : 1;
        mesa = Math.max(cany > 0 ? liscia(0.42, 0.78, cany * 0.95 + nn * 0.55) * lib * 27 : 0, bordo > 900 ? liscia(956, 992, bordo + nn * 60) * liscia(11, 28, dd) * (40 + nn * 46) : 0, gol > 0 ? liscia(.18, .52, gol * .95 + nn * .5) * lib * pad * (40 + nn * 22) : 0, tor * lib * (21 + nn * 30));
        if (mesa > 0.2) { const g = 7.5, w = rum(x / 23, z / 23) * 0.35, q = mesa / g + w, f = Math.floor(q), r = q - f; mesa = Math.max(0, (f + liscia(0.55, 0.98, r) * 0.86 + r * 0.14 - w) * g) + fbm(x / 9, z / 9, 3) * 1.1 * Math.min(1, mesa / 5); }
      }
      if ((j & 3) === 1 && (k & 3) === 1) { // tinta: rossa nella gola, dorata sulle dune, scura sul monte, grigia nella cava, chiara attorno al sale
        const c = rI[k], dM = x < -300 && z > 350 ? 1 - liscia(200, 330, Math.hypot(x - MONTE.x, z - MONTE.z)) : 0, dC = x > 560 && z < -560 ? 1 - liscia(120, 200, Math.hypot(x - CAVA.x, z - CAVA.z)) : 0, dL = x < -350 && z < -350 ? 1 - liscia(LAGO.r, LAGO.r + 150, Math.hypot(x - LAGO.x, z - LAGO.z)) : 0, q = ((j >> 2) * 512 + (k >> 2)) * 4;
        let r = 1 + c * .20, g = 1 + c * .10, b = 1 - c * .06; const m = (u, v, w, t) => { r *= mix(1, u, t); g *= mix(1, v, t); b *= mix(1, w, t); }; m(1.10, 1.05, .90, duna); m(1.16, .88, .74, gol); m(1.05, .95, .88, cany); m(.80, .76, .78, dM); m(.86, .87, .86, dC); m(1.13, 1.16, 1.20, dL); m(.94, .92, .95, bordo > 0 ? liscia(930, 990, bordo) : 0);
        zona[q] = Math.min(255, r * 128); zona[q + 1] = Math.min(255, g * 128); zona[q + 2] = Math.min(255, b * 128); zona[q + 3] = sale[q >> 2];
      }
      H[id] = y + mesa; if (mesa > 0.6) roc = Math.max(roc, liscia(0.6, 2.2, mesa));
      let wS = dd < 40 ? duna : Math.max(duna, liscia(0.26, 0.42, rS[k]) * 0.85); wS = Math.min(1 - roc, wS); const q = id * 4; sup[q + 2] = wS * 255; sup[q + 3] = roc * 255;
    }
  }
  avanza(.6);
  const leggi = (x, z) => { const u = lim(x + M, 0, N - 1.001), v = lim(z + M, 0, N - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, r = j * N + i; return (H[r] * (1 - a) + H[r + 1] * a) * (1 - b) + (H[r + N] * (1 - a) + H[r + N + 1] * a) * b; };

  // ---- piazzole piatte dei posti e poi le strade, una dopo l'altra: ognuna parte dalla quota di ciò che c'è già
  const piazza = (p, y, d0) => { const R = p.raggio, R1 = R + (p.sfuma || 15), x0 = Math.round(p.x + M), z0 = Math.round(p.z + M); for (let j = z0 - R1 - 1; j <= z0 + R1 + 1; j++) for (let k = x0 - R1 - 1; k <= x0 + R1 + 1; k++) { if (j < 0 || k < 0 || j >= N || k >= N) continue; const id = j * N + k, r = Math.hypot(k - M - p.x, j - M - p.z), m = (1 - liscia(R, R1, r)) * (d0 ? liscia(d0[0], d0[1], dist[id]) : 1); if (m <= 0) continue; H[id] = mix(H[id], y, m); if (p.terra !== false) { const q = id * 4; sup[q + 2] *= 1 - m; sup[q + 3] *= 1 - m; } } p.y = y; };
  const posti = POSTI.map(p => ({ ...p }));
  strade.forEach((s, n) => {
    if (s.segno) { for (const p of s.pt) p.y = H[Math.round(p.z + M) * N + Math.round(p.x + M)]; return; }
    const pt = s.pt, np = pt.length, { I, d, q: Q } = celle[n], L = pt[np - 1].l;
    if (n === 1) { const [st, ve, ca, na, ae, po] = posti; let v = pt[0], m = 1e9; for (const p of strade[0].pt) { const e = Math.hypot(p.x - st.x, p.z - st.z); if (e < m) { m = e; v = p; } } piazza(st, v.y, [6.5, 12]); piazza(ve, MONTE.alto + yMonte); piazza(ca, CAVA.fondo + yCava); na.sfuma = 34; na.terra = false; piazza(na, leggi(na.x, na.z) * .4 + base(na.x, na.z) * .6); ae.terra = false; piazza(ae, yLago); piazza(po, base(po.x, po.z)); }
    // quota della strada
    const grezza = Float32Array.from(pt, p => n ? leggi(p.x, p.z) : base(p.x, p.z)); let h = ammorbidisci(grezza, s.chiusa);
    if (s.quote) { const y0 = s.nome === 'monte' ? yMonte : yCava, i0 = pt.findIndex(p => p.q !== undefined), salto = pt[i0].q + y0 - h[i0]; for (let i = 0; i < np; i++) { const p = pt[i]; if (p.q !== undefined) h[i] = p.q + y0; else if (i < i0) h[i] += salto * liscia(p.l > pt[i0].l - 150 ? 0 : -1, 1, (p.l - (pt[i0].l - 150)) / 150) * (p.l > pt[i0].l - 150 ? 1 : 0); else h[i] = h[i - 1]; } h = ammorbidisci(h, false, 7); }
    for (let i = 0; i < np; i++) {
      const p = pt[i], l = p.l; let y = h[i];
      if (!s.quote) y += p.w[1] * (Math.pow(Math.max(0, rum(l / 34, 5.5 + n * 3.1)), 1.3) * 2.3) + p.w[2] * rum(l / 38, 9.5 + n * 1.7) * (n ? 1.6 : 2.6) + p.w[3] * rum(l / 13, 2.5 + n) * 0.45;
      p.forte = 1; if (s.da !== undefined) { if (s.da) { const k = liscia(12, 75, l); y = mix(grezza[i], y, k); p.forte = liscia(5, 34, l); } else p.forte = liscia(0, 25, l); const m = L - l; if (s.a) { y = mix(grezza[i], y, liscia(12, 75, m)); p.forte *= liscia(5, 34, m); } else p.forte *= liscia(0, 18, m); }
      p.y = y;
    }
    const largo = 5.2, montana = s.quote ? 1 : 0;
    for (let c = 0; c < I.length; c++) {
      const dd = d[c]; if (dd >= 40) continue; const id = I[c], p = pt[Q[c]], W = p.w, fo = p.forte; if (fo <= 0) continue; const x = id % N - M, z = (id / N | 0) - M, q4 = id * 4, ripida = montana && p.q !== undefined;
      const k0 = W[2] * (n ? 0.22 : 0.62), vic = (1 - liscia(largo + (ripida ? 2.6 : 1.5), (ripida ? 19 : s.stretta ? 14 : 24) - W[3] * 7, dd)) * fo; let y = H[id]; const burrone = ripida ? liscia(.8, 3, p.y - y) : 0;
      y = y * (1 - vic * (1 - k0 * 0.8)) + p.y * vic * (1 - k0 * 0.8);
      if (W[1] > 0) y -= fo * W[1] * 0.10 * Math.exp(-Math.pow((dd - 1.0) / 0.5, 2));             // solchi delle ruote
      if (dd < 13) y += ripida ? fo * mix(.3, 1.35, burrone) * Math.exp(-Math.pow((dd - 8.3) / 1.15, 2)) * (.85 + .45 * rum(x / 9, z / 9)) : fo * (W[1] + W[0] * 0.5) * 0.28 * Math.exp(-Math.pow((dd - 7.2) / 1.5, 2)) * (0.6 + rum(x / 11, z / 11)); // cordolo di terra; sulle strade scavate nel fianco è un argine, alto dalla parte del burrone
      let wA = sup[q4] / 255, wS = sup[q4 + 2] / 255, wR = sup[q4 + 3] / 255; const rosic = dd < 26 && (W[0] > 0 || W[3] > .1) ? fbm(x / 6.5, z / 6.5, 3) * 2.6 + rum(x / 1.9, z / 1.9) * 0.5 : 0;
      if (n) { const g = (1 - liscia(4.2, 7.5, dd)) * fo; wR *= 1 - g * (1 - W[3]); wS *= 1 - g * (1 - W[2]); if (W[2] > 0) wS = Math.max(wS, W[2] * (1 - liscia(9, 22, dd)) * fo); wA *= 1 - g * (1 - fo) * 0; }
      let a = W[0] > 0.5 && dd < 14 ? 1 - liscia(4.1, 5.0, dd + rosic * 0.75 + (1 - W[0]) * 8) : 0;
      if (a > 0) { const buco = fbm(x / 8 + 50, z / 8, 2); if (buco > 0.40) { const b = liscia(0.40, 0.50, buco); a *= 1 - b; y -= b * 0.055 * fo; } a *= fo; if (a > 0) y += a * 0.045; }
      wA = Math.max(wA, a); wR = Math.max(wR, Math.max(0, W[3] * 1.35 - 0.2) * (1 - liscia(9, 17, dd + rosic * 2)) * fo); wS *= 1 - W[3] * 0.9 * fo;
      if (W[0] > 0.6) wS = Math.max(wS, liscia(0.33, 0.48, fbm(x / 34 + 3, z / 34 + 12, 3)) * 0.8 * (1 - wA * 0.5));
      H[id] = y; wA = Math.min(1, wA); wR = Math.min(1 - wA, wR); wS = Math.min(1 - wA - wR, wS); sup[q4] = wA * 255; sup[q4 + 2] = wS * 255; sup[q4 + 3] = wR * 255;
    }
  });
  for (let i = 0; i < NN; i++) { const q = i * 4; sup[q + 1] = 255 - Math.min(255, sup[q] + sup[q + 2] + sup[q + 3]); }
  avanza(.75);

  // ---- filtro 1-6-1: la stessa superficie morbida per ruote, cassa e grafica
  const T = new Float32Array(NN), S = new Float32Array(NN);
  for (let j = 0; j < N; j++) { const r = j * N; for (let k = 1; k < N - 1; k++) T[r + k] = (H[r + k - 1] + 6 * H[r + k] + H[r + k + 1]) / 8; T[r] = H[r]; T[r + N - 1] = H[r + N - 1]; }
  for (let j = 0; j < N; j++) { const r = j * N, a = Math.max(0, j - 1) * N, b = Math.min(N - 1, j + 1) * N; for (let k = 0; k < N; k++) S[r + k] = (T[a + k] + 6 * T[r + k] + T[b + k]) / 8; }
  const ombra = ombre(S, T); avanza(.88); // T adesso dice fin dove sale l'ombra del terreno, colonna per colonna: serve alle cose alte
  for (const p of posti) { const n = (p.raggio + 14) * 2, i0 = Math.round(p.x + M) - n / 2, j0 = Math.round(p.z + M) - n / 2, A = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) A[j * n + i] = T[lim(j0 + j, 0, N - 1) * N + lim(i0 + i, 0, N - 1)]; p.buio = { n, x: i0 - M, z: j0 - M, A }; }
  const pista = new Uint8Array(NN); for (let i = 0; i < NN; i++) pista[i] = Math.min(255, dist[i] * 5);
  const t = new Terreno({ N, grezzo: H, liscio: S, sup, sale, zona, ombra, dist: pista, strade: strade.map(s => ({ nome: s.nome, pt: s.pt.map(p => ({ x: p.x, z: p.z, tx: p.tx, tz: p.tz, l: p.l, y: p.y, w: p.w })) })), posti });
  spargi(t); for (const o of t.d.oggetti) o.buio = T[Math.round(o.z + M) * N + Math.round(o.x + M)]; avanza(.95); Object.assign(t.d, perGrafica(S, T, ombra, t, dist)); return t.d;
}

/** Ombra del sole precalcolata: si cammina verso il sole portandosi dietro l'altezza dell'ombra. */
function ombre(L, sh) {
  const out = new Uint8Array(N * N), [sx, sy, sz] = SOLE, perX = Math.abs(sx) >= Math.abs(sz), k = perX ? sz / sx : sx / sz, dir = perX ? Math.sign(sx) : Math.sign(sz), cal = sy / Math.max(Math.abs(sx), Math.abs(sz)), P = perX ? 1 : N, Qx = perX ? N : 1;
  for (let a = 0; a < N; a++) {
    const p = dir > 0 ? N - 1 - a : a, pp = p + dir, ok = pp >= 0 && pp < N;
    for (let q = 0; q < N; q++) {
      const id = q * Qx + p * P; let s = -1e9;
      if (ok) { const f = q + k * dir, f0 = Math.floor(f), t = f - f0; if (f0 >= 0 && f0 < N - 1) { const g = f0 * Qx + pp * P, a0 = Math.max(sh[g], L[g]), a1 = Math.max(sh[g + Qx], L[g + Qx]); s = a0 + (a1 - a0) * t - cal; } }
      sh[id] = s; out[id] = 255 * (1 - liscia(-0.05, 0.75, s - L[id]));
    }
  }
  return out;
}

/** Tutto ciò che serve alla scheda grafica, già impacchettato: altezze a 16 bit, normali + ombra + cavità a 8 bit, altezze grossolane per la polvere. */
function perGrafica(L, tmp, ombra, t, dist) {
  const NN = N * N, n2 = N / 2; let min = 1e9, max = -1e9; for (let i = 0; i < NN; i++) { const h = L[i]; if (h < min) min = h; if (h > max) max = h; } min -= .01; const k = 65535 / (max - min + .02), alt = new Uint16Array(NN); for (let i = 0; i < NN; i++) alt[i] = (L[i] - min) * k + .5;
  const m2 = new Float32Array(n2 * n2); for (let j = 0; j < n2; j++) for (let i = 0; i < n2; i++) { const r = j * 2 * N + i * 2; m2[j * n2 + i] = (L[r] + L[r + 1] + L[r + N] + L[r + N + 1]) / 4; }
  const sf = sfoca(m2, n2, 3, tmp), sf2 = sfoca(m2, n2, 9, tmp), d = new Uint8Array(NN * 4); let r = 12345; const b8 = x => { r = Math.imul(r, 1664525) + 1013904223 | 0; const v = x * 255 + (r >>> 16) / 65536; return v < 0 ? 0 : v > 255 ? 255 : v; }; // il grano nasconde i gradini degli 8 bit
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const id = j * N + i, x = (L[j * N + Math.min(N - 1, i + 1)] - L[j * N + Math.max(0, i - 1)]) / 2, z = (L[Math.min(N - 1, j + 1) * N + i] - L[Math.max(0, j - 1) * N + i]) / 2, l = 1 / Math.sqrt(x * x + 1 + z * z), q = id * 4;
    const u = lim(i / 2 - .25, 0, n2 - 1.01), v = lim(j / 2 - .25, 0, n2 - 1.01), a = u | 0, b = v | 0, fa = u - a, fb = v - b, g = b * n2 + a, bl = A => (A[g] * (1 - fa) + A[g + 1] * fa) * (1 - fb) + (A[g + n2] * (1 - fa) + A[g + n2 + 1] * fa) * fb;
    d[q] = b8(-x * l * .5 + .5); d[q + 1] = b8(-z * l * .5 + .5); d[q + 2] = ombra[id]; d[q + 3] = 255 / 1.1 * lim(1 - (bl(sf) - L[id]) * .16 - (bl(sf2) - L[id]) * .035, .35, 1.08);
  }
  // superfici per il disegno: il canale verde diventa la distanza dal centro della strada, 255 in mezzo e 0 a otto metri (la terra è ciò che resta)
  const s = new Uint8Array(t.d.sup); for (let i = 0; i < NN; i++) s[i * 4 + 1] = 255 * Math.max(0, 1 - dist[i] / 8);
  for (const p of t.posti) if (p.terra !== false) { const R = p.raggio, x0 = Math.round(p.x + M), z0 = Math.round(p.z + M); for (let j = z0 - R; j <= z0 + R; j++) for (let i = x0 - R; i <= x0 + R; i++) { const q = (j * N + i) * 4 + 1, r = Math.hypot(i - x0, j - z0) + fbm(i / 9, j / 9, 2) * 9; s[q] = Math.max(s[q], 200 * (1 - liscia(R * .45, R * .92, r))); } }
  const mezze = new Uint16Array(n2 * n2); for (let i = 0; i < mezze.length; i++) mezze[i] = mezzo(m2[i]);
  const pezzi = new Float32Array(1024 * 2); for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { let a = 1e9, b = -1e9; for (let y = j * 64; y <= Math.min(N - 1, j * 64 + 64); y += 2) for (let x = i * 64; x <= Math.min(N - 1, i * 64 + 64); x += 2) { const h = L[y * N + x]; if (h < a) a = h; if (h > b) b = h; } pezzi[(j * 32 + i) * 2] = a; pezzi[(j * 32 + i) * 2 + 1] = b; }
  return { alt, altMin: min, altPasso: 1 / k, media: mezze, normali: d, supG: s, pezzi, mappa: mappa(t, d) };
}
/** Numero a mezza precisione (16 bit), come lo vuole la scheda grafica. */
const F32 = new Float32Array(1), I32 = new Int32Array(F32.buffer);
function mezzo(x) { F32[0] = x; const b = I32[0], s = b >>> 16 & 0x8000, e = (b >>> 23 & 255) - 112; return e <= 0 ? s : s | e << 10 | b >>> 13 & 1023; }
/** La mappa vista dall'alto per il garage: +Z in alto, +X a sinistra. */
export const LATO_MAPPA = 384;
function mappa(t, nor) {
  const W = LATO_MAPPA, o = new Uint8ClampedArray(W * W * 4), S = t.d.sup, Z = t.d.zona, C = [[92, 88, 88], [172, 118, 80], [224, 176, 116], [128, 80, 60]], k = N / W, V = Math.max(1, k / 2 | 0);
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
    const x = Math.min(N - 1, ((W - 1 - i + .5) * k) | 0), z = Math.min(N - 1, ((W - 1 - j + .5) * k) | 0), id = z * N + x, q = id * 4, p = (j * W + i) * 4, g = ((z >> 2) * 512 + (x >> 2)) * 4, nx = nor[q] / 127.5 - 1, nz = nor[q + 1] / 127.5 - 1, ny = Math.sqrt(Math.max(0, 1 - nx * nx - nz * nz)), l = .34 + ny * .16 + Math.max(0, nx * SOLE[0] + ny * SOLE[1] + nz * SOLE[2]) * 1.35 * (nor[q + 2] / 255), a = Z[g + 3] / 255; let d = 255; for (const v of [-V, 0, V]) d = Math.min(d, t.d.dist[lim(z + v, 0, N - 1) * N + x], t.d.dist[z * N + lim(x + v, 0, N - 1)]);
    for (let c = 0; c < 3; c++) { let y = 0; for (let s = 0; s < 4; s++) y += S[q + s] / 255 * C[s][c]; y = y * Z[g + c] / 128 * (1 - a) + [232, 226, 218][c] * a; if (d < 20) y = mix(y, [58, 40, 30][c], .72); o[p + c] = y * l; } o[p + 3] = 255;
  }
  return o;
}
function sfoca(A, n, R, tmp) { const o = new Float32Array(n * n), t = tmp.subarray(0, n * n), k = 1 / (2 * R + 1), c = i => i < 0 ? 0 : i >= n ? n - 1 : i; for (let j = 0; j < n; j++) { let s = 0; const r = j * n; for (let i = -R; i <= R; i++) s += A[r + c(i)]; for (let i = 0; i < n; i++) { t[r + i] = s * k; s += A[r + c(i + R + 1)] - A[r + c(i - R)]; } } for (let i = 0; i < n; i++) { let s = 0; for (let j = -R; j <= R; j++) s += t[c(j) * n + i]; for (let j = 0; j < n; j++) { o[j * n + i] = s * k; s += t[c(j + R + 1) * n + i] - t[c(j - R) * n + i]; } } return o; }

/** Sassi (solidi), cespugli, bidoni, pali, relitti: posizioni sempre uguali. */
function spargi(t) {
  const d = t.d, r = caso(4242), rocce = d.rocce = [], cesp = d.cespugli = [], bid = d.bidoni = [], pali = d.pali = [], ogg = d.oggetti = [], o = [0, 0, 0, 0, 0], dd = (x, z) => t.distanza(x, z);
  const libero = (x, z, m = 4) => d.posti.every(p => Math.hypot(x - p.x, z - p.z) > p.raggio + m), piano = (x, z, e) => Math.hypot(t.altezza(x + e, z) - t.altezza(x - e, z), t.altezza(x, z + e) - t.altezza(x, z - e));
  for (let i = 0; i < 40000 && rocce.length < 820; i++) {
    const x = (r() - 0.5) * 1940, z = (r() - 0.5) * 1940, q = dd(x, z); t.superficie(x, z, o);
    if (q < 8.5 || r() > 0.10 + o[3] * 0.9 - o[2] * 0.09 - o[4] || !libero(x, z)) continue;
    if (piano(x, z, 1.5) > 1.8) continue; // niente massi incollati alle pareti
    let g = 0.35 + Math.pow(r(), 3.2) * 2.7; if (q < 14) g = Math.min(g, 0.9); else if (r() < .06) g *= 1.7;
    rocce.push({ x, z, g, tipo: (r() * 5) | 0, rot: r() * 6.28, schiaccia: 0.62 + r() * 0.4, incl: (r() - 0.5) * 0.5, y: t.altezza(x, z) - g * (0.18 + r() * 0.2) });
  }
  for (let i = 0; i < 90000 && cesp.length < 5200; i++) {
    const x = (r() - 0.5) * 1960, z = (r() - 0.5) * 1960; t.superficie(x, z, o);
    if (dd(x, z) < 6.3 || o[2] > 0.5 || o[3] > 0.45 || o[4] > .05 || rum(x / 45, z / 45) < r() * 0.7 - 0.25 || !libero(x, z, 0)) continue;
    cesp.push({ x, z, y: t.altezza(x, z) - 0.03, g: 0.35 + r() * 0.75, rot: r() * 6.28, tipo: (r() * 3) | 0 });
  }
  const fila = (pt, i, lato, n) => { const p = pt[i % pt.length]; for (let a = 0; a < n; a++) for (let b = 0; b <= a; b++) bid.push([p.x + p.tz * lato + p.tx * a * 0.72 + p.tz * (b - a / 2) * 0.7, p.z - p.tx * lato + p.tz * a * 0.72 - p.tx * (b - a / 2) * 0.7]); };
  d.strade.forEach((s, n) => { const pt = s.pt; for (let i = 0; i < pt.length; i++) { const p = pt[i];
    if (p.w[0] > 0.9 && i % 46 === 20) { const x = p.x + p.tz * 11.5, z = p.z - p.tx * 11.5; if (libero(x, z, -4) && dd(x, z) > 8) pali.push({ x, z: z + (r() - 0.5) * 3, incl: (r() - 0.5) * 0.18, incl2: (r() - 0.5) * 0.14, rot: Math.atan2(p.tx, p.tz) }); }
    if (p.w[2] > 0.9 && i % 58 === 12) { const l = i % 116 < 58 ? 1 : -1; bid.push([p.x + p.tz * 6.6 * l, p.z - p.tx * 6.6 * l]); } }
    if (!n) { fila(pt, 330, 1.5, 4); fila(pt, 1010, -3, 3); fila(pt, 1980, 2, 3); } else if (pt.length > 1000) for (let i = 420; i < pt.length - 200; i += 610) fila(pt, i, (i / 610 | 0) % 2 ? 1.5 : -2, 4); });
  // ---- relitti e cartelli lungo le strade: tipo, posto, direzione. Lato positivo = a sinistra di chi percorre la strada
  const S = Object.fromEntries(d.strade.map(s => [s.nome, s.pt])), metti = (tipo, pt, i, lato, rot = 0, scala = 1) => { const p = pt[lim(i, 0, pt.length - 1)], x = p.x + p.tz * lato, z = p.z - p.tx * lato; ogg.push({ tipo, x, z, rot: Math.atan2(p.tx, p.tz) + rot, scala }); return p; }, vicino = (pt, x, z) => { let m = 1e9, k = 0; pt.forEach((p, i) => { const e = Math.hypot(p.x - x, p.z - z); if (e < m) { m = e; k = i; } }); return k; };
  const A = S.anello, bivio = (nome, prima, lato) => { const b = S[nome][0], i = vicino(A, b.x, b.z), p = A[(i - prima + A.length) % A.length]; ogg.push({ tipo: 'cartello', x: p.x + p.tz * lato, z: p.z - p.tx * lato, rot: Math.atan2(-p.tx, -p.tz) }); }; // tutte le strade lasciano l'anello a destra: la freccia del cartello guarda sempre di là
  bivio('monte', 26, 7.5); bivio('dune', 26, -7.5); bivio('gola', 26, 7.5); bivio('cava', 26, 7.5); bivio('sale', 26, -7.5);
  // quanto posto occupa ogni cosa; la corsia di una rampa è la rincorsa più l'atterraggio
  const R = { rampa: 9, autobus: 8, relitto: 4.5, furgone: 5, utilitaria: 4, pattuglia: 4.5, campagna: 4.5, coupe: 4.5, serbatoio: 6, container: 6, officina: 6, cartellone: 5, guardrail: 4, barriera: 4.5, copertoni: 3.5, traliccio: 5, totem: 2.5, cartello: 2.5, pompa: 2.5, bibite: 2.5, falo: 3, lampione: 1.6, lampione_rotto: 3.5, soccorso: 1.6, semaforo: 1.6 };
  const corsia = (q, x, z, m) => { const c = Math.cos(q.rot), s = Math.sin(q.rot), dx = x - q.x, dz = z - q.z, b = dx * s + dz * c; return q.tipo === 'rampa' && Math.abs(dx * c - dz * s) < 3.8 + m && b > -45 && b < 168; };
  // prova(): come metti(), ma solo se il posto è libero; se è occupato si sposta un po' avanti o indietro, altrimenti rinuncia
  // Le cose grosse non stanno mai all'esterno di una curva: è lì che finisce chi arriva troppo forte
  const GROSSI = new Set(['officina', 'barriera', 'pompa', 'bibite']), esterno = (pt, i, lato) => { const a = pt[Math.max(0, i - 80)], b = pt[lim(i, 0, pt.length - 1)], c = a.tx * b.tz - a.tz * b.tx; return Math.abs(c) > .2 && c * lato > 0; };
  const prova = (tipo, pt, i, lato, rot, passi = GROSSI.has(tipo) ? [0, 15, -15, 30, -30, 50, -50, 75, -75, 100, -100, 130, -130] : [0, 9, -9, 18, -18, 27]) => passi.some(k => { if (GROSSI.has(tipo) && (esterno(pt, i + k, lato) || esterno(pt, i + k + 40, lato))) return false; const p = pt[lim(i + k, 0, pt.length - 1)], x = p.x + p.tz * lato, z = p.z - p.tx * lato; if (dd(x, z) < Math.min(Math.abs(lato), 9) - .9 || !libero(x, z, 3) || ogg.some(q => Math.hypot(x - q.x, z - q.z) < R[q.tipo] + R[tipo] || corsia(q, x, z, R[tipo] * .5))) return false; metti(tipo, pt, i + k, lato, rot); return true; });
  const verso = lato => lato > 0 ? -Math.PI / 2 : Math.PI / 2, muso = (lato, a = .3) => Math.PI + (lato > 0 ? a : -a); // girato verso la strada; girato verso chi arriva
  // rampe da salto: sempre di fianco alla strada, così chi non vuole saltare passa; le altre sul lago di sale
  for (const [pt, i, lato] of [[A, 460, 8], [S.cava, 380, 8], [S.est, 510, 8], [S.est, 1030, -8], [S.est, 2140, -8], [S.ovest, 680, -8], [S.ovest, 870, -8], [S.sud, 470, -8], [S.dune, 80, -8]]) metti('rampa', pt, i, lato);
  for (const [x, z, a] of [[-640, -640, .8], [-870, -655, 1.25], [-660, -820, -1.9]]) ogg.push({ tipo: 'rampa', x, z, rot: a, scala: 1 });
  metti('autobus', S.sud, 330, 15, .7); metti('autobus', S.est, 1890, -16, 2.3);
  for (const [tipo, pt, i, lato, rot] of [['relitto', A, 210, -9.5, .5], ['furgone', A, 890, 10, 2.2], ['pattuglia', S.cava, 260, -10, 1.1], ['furgone', S.dune, 330, 10, -.6], ['coupe', S.est, 470, -9.5, 2.9], ['campagna', S.ovest, 420, -10, .4], ['utilitaria', S.sud, 900, 10, -1.4], ['campagna', S.monte, 190, 9.5, 1.9], ['furgone', S.est, 2480, 10, 1.2],
    ['coupe', A, 505, -10, 1.3], ['utilitaria', A, 1210, 9.5, 2.6], ['pattuglia', S.ovest, 905, 10, 2.2], ['coupe', S.ovest, 1240, -10, .8], ['relitto', S.est, 1660, 10, -.9], ['campagna', S.est, 860, 10, 1.7], ['pattuglia', S.est, 2230, -10, 2.7], ['utilitaria', S.gola, 215, -8.5, .6], ['pattuglia', S.sale, 150, -10, 2.4], ['relitto', S.sud, 610, -10, .3], ['campagna', S.sud, 1230, 10, 2.0], ['coupe', S.dune, 215, -10, 1.2]]) prova(tipo, pt, i, lato, rot);
  for (const [pt, i, lato] of [[S.gola, 95, 8.5], [S.gola, 95, -8.5], [S.monte, 270, 8.5], [S.monte, 270, -8.5], [S.cava, 520, -8.5], [S.dune, 420, -9], [S.sale, 240, 8.5], [S.sale, 240, -8.5], [S.est, 1000, 8], [S.sud, 60, 8]]) metti('totem', pt, i, lato, muso(lato));
  metti('serbatoio', S.est, 1420, 24, .3); metti('serbatoio', S.ovest, 560, 22, 1.2); metti('container', S.est, 240, 13, .3); metti('container', S.est, 252, 14, 1.4); metti('container', S.sud, 1080, -13, 2); metti('container', S.ovest, 1100, 14, .2); metti('copertoni', A, 640, 8.5); metti('copertoni', S.cava, 470, -8.5); metti('copertoni', S.monte, 120, -8.5); metti('copertoni', S.ovest, 900, 9);
  for (let i = 0; i < 9; i++) { const p = metti('traliccio', S.est, 2000 + i * 105, 42 + (i % 3) * 3, i % 2 ? .1 : -.06); void p; } for (let i = 0; i < 7; i++) metti('traliccio', S.ovest, 430 + i * 115, -40, i % 3 * .1);
  // quello che resta dell'autostrada: cartelloni, semafori morti, distributori, posti di blocco, officine; poi lampioni, guardrail e colonnine del soccorso
  for (const [pt, i, lato] of [[A, 118, -21], [S.ovest, 600, -20], [S.est, 2070, 20], [S.cava, 130, 20]]) prova('cartellone', pt, i, lato, muso(lato, .25));
  for (const [pt, i, lato] of [[S.ovest, 26, 9.5], [S.est, 40, 9.5], [S.sud, 40, -9.5], [A, 612, 9.5]]) prova('semaforo', pt, i, lato, verso(lato));
  for (const [tipo, pt, i, lato] of [['officina', S.dune, 455, 13], ['officina', S.est, 1945, 14], ['bibite', S.dune, 265, 8.5], ['bibite', S.ovest, 1010, -9], ['bibite', S.sud, 745, 9], ['bibite', S.est, 1235, -9], ['pompa', A, 395, 9.5], ['pompa', S.ovest, 760, 9.5], ['pompa', S.est, 2310, -9.5], ['barriera', S.gola, 330, 7.8], ['barriera', S.cava, 90, -8.5], ['barriera', A, 655, -8.5]]) prova(tipo, pt, i, lato, verso(lato) + (tipo === 'barriera' ? .3 : tipo === 'officina' ? -.25 : 0));
  // i bidoni accesi di chi ci vive: di notte segnano la via
  for (const s of d.strade) for (let i = s.nome === 'anello' ? 175 : 130, k = 0; i < s.pt.length - 40; i += 330, k++) prova('falo', s.pt, i, k % 2 ? 9.2 : -9.2, verso(k % 2 ? 1 : -1));
  const asfalto = (pt, da, passo, f) => { for (let i = da, k = 0; i < pt.length; i += passo) if (pt[i].w[0] > .95) f(i, k++); };
  for (const pt of [A, S.ovest, S.est]) { asfalto(pt, 150, 310, i => prova('soccorso', pt, i, 8.4, verso(1))); asfalto(pt, 70, 118, (i, k) => prova('guardrail', pt, i, k % 2 ? 7.6 : -7.6, verso(k % 2 ? 1 : -1))); asfalto(pt, 22, 52, (i, k) => prova(k % 4 === 2 ? 'lampione_rotto' : 'lampione', pt, i, -8.4, verso(-1), [0, 6, -6])); } // i lampioni stanno dalla parte opposta ai pali della luce
  d.oggetti = ogg.filter(q => { q.y = t.altezza(q.x, q.z); return Math.max(Math.abs(q.x), Math.abs(q.z)) < 990 && (q.tipo === 'rampa' || q.tipo === 'cartello' || piano(q.x, q.z, 3) < 3.2) && libero(q.x, q.z, 2); });
  const lontano = (x, z, m) => d.oggetti.every(q => Math.hypot(x - q.x, z - q.z) > (R[q.tipo] || 3) + m && !corsia(q, x, z, m)); // libere anche la rincorsa e l'atterraggio delle rampe
  // paletti lungo gli sterrati, un po' di qua e un po' di là; sul monte sempre dalla parte del burrone, sopra l'argine
  const pal = d.paletti = []; d.strade.forEach(s => { const pt = s.pt; for (let i = 14; i < pt.length - 8; i += 17) { const p = pt[i], k = i / 17 | 0; if (p.w[0] > .4 || (s.nome === 'anello' && p.w[2] > .8)) continue; const alt = l => t.altezza(p.x + p.tz * l, p.z - p.tx * l), giu = s.nome === 'monte' ? p.y - Math.min(alt(15), alt(-15)) : 0, ripida = giu > 4; if (!ripida && k % 2) continue;
    const lato = ripida ? (alt(15) < alt(-15) ? 8.3 : -8.3) : (k % 4 ? -1 : 1) * (6 + r() * .8), x = p.x + p.tz * lato, z = p.z - p.tx * lato; if (dd(x, z) < 5.2 || !libero(x, z, 1) || !lontano(x, z, .8) || piano(x, z, 1) > 1.6) continue;
    pal.push({ x, z, y: t.altezza(x, z) - .05, tipo: k % 6 === 2 || r() < .22 ? 1 : 0, rot: Math.atan2(p.tx, p.tz) + (lato > 0 ? Math.PI : 0) + (r() - .5) * .7, incl: (r() - .5) * .28, incl2: (r() - .5) * .28, g: .9 + r() * .35 }); } });
  d.rocce = rocce.filter(q => lontano(q.x, q.z, q.g + 1)); d.cespugli = cesp.filter(q => lontano(q.x, q.z, 0)); d.bidoni = bid.filter(q => lontano(q[0], q[1], 1) && libero(q[0], q[1], 0)); d.pali = pali.filter(q => lontano(q.x, q.z, 1));
}

// ------------------------------------------------------------------ interrogazioni
export class Terreno {
  constructor(dati = genera()) {
    this.d = dati; this.N = dati.N; this.passo = 1; this.meta = (this.N - 1) / 2; this.dati = true; this.grezzo = dati.grezzo; this.liscio = dati.liscio; this.sup = dati.sup;
    this.strade = dati.strade; this.percorso = dati.strade[0].pt; this.lunghezza = this.percorso[this.percorso.length - 1].l + 1; this.posti = dati.posti; for (const k of ['paletti', 'rocce', 'cespugli', 'bidoni', 'pali', 'oggetti']) this[k] = dati[k];
    this.punti = dati.strade.flatMap(s => s.pt.filter((_, i) => i % 4 === 0));
  }
  distanza(x, z) { const N = this.N, i = Math.round(x + this.meta), j = Math.round(z + this.meta); if (i < 0 || j < 0 || i >= N || j >= N) return 99; const d = this.d.dist[j * N + i]; return d >= 255 ? 99 : d / 5; } // metri dalla strada più vicina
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
    const s = this.sale(x, z); o[4] = s; if (s > 0) for (let k = 0; k < 4; k++) o[k] *= 1 - s;
  }
  sale(x, z) { if (x > -390 || z > -390) return 0; const S = this.d.sale, u = lim((x + this.meta) / 4 - .25, 0, 510.9), v = lim((z + this.meta) / 4 - .25, 0, 510.9), i = u | 0, j = v | 0, a = u - i, b = v - j, r = j * 512 + i; return ((S[r] * (1 - a) + S[r + 1] * a) * (1 - b) + (S[r + 512] * (1 - a) + S[r + 513] * a) * b) / 255; }
  suolo(x, z) { // altezza + ruvidità fine che si sente nelle sospensioni
    const o = this._s || (this._s = [0, 0, 0, 0, 0]); this.superficie(x, z, o); let m = 0;
    if (o[0] > 0.02) { const c = rum(x / 2.3, z / 2.3); m += o[0] * (rum(x * 0.9, z * 0.9) * 0.007 - (c > 0.42 ? (c - 0.42) * 0.22 : 0)); }
    if (o[1] > 0.02) m += o[1] * (rum(x * 0.62, z * 0.62) * 0.030 + rum(x * 1.7, z * 1.7) * 0.012);
    if (o[2] > 0.02) m += o[2] * rum(x * 0.5, z * 0.5) * 0.034;
    if (o[3] > 0.02) m += o[3] * (rum(x * 0.8, z * 0.8) * 0.062 + rum(x * 1.9 + 7, z * 1.9) * 0.022);
    if (o[4] > 0.02) m += o[4] * rum(x * 0.7, z * 0.7) * 0.007;
    return this.altezza(x, z) + m;
  }
}
