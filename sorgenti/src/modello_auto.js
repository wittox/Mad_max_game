// Modella la carrozzeria (inventata) vertice per vertice: niente file 3D esterni.
// Ogni vertice porta: posizione, normale, colore, e "mat" = [ruvidità, metallo, ruggine, tipo].
import { caso } from './rumore.js';
export const TIPO = { VERNICE: 0, FERRO: 0.25, GOMMA: 0.5, FARO: 0.75, STOP: 1 };
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const V = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], x: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], n: a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };
function curvaPunti(t, x) { // interpolazione monotona dolce su tabella [[x,y],...] crescente
  if (x <= t[0][0]) return t[0][1]; const n = t.length; if (x >= t[n - 1][0]) return t[n - 1][1];
  let i = 1; while (x > t[i][0]) i++; const p0 = t[Math.max(0, i - 2)], a = t[i - 1], b = t[i], p3 = t[Math.min(n - 1, i + 1)], h = b[0] - a[0], u = (x - a[0]) / h;
  const m0 = (b[1] - p0[1]) / (b[0] - p0[0] || 1) * h, m1 = (p3[1] - a[1]) / (p3[0] - a[0] || 1) * h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * a[1] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * b[1] + (u3 - u2) * m1;
}

export class Modello {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; this.i = []; this.mx = 1; this.mat([.5, .5, .5], .5, 0, 0, 0); }
  mat(col, ruv, met, rug, tipo) { this.col = col; this.mm = [ruv, met, rug, tipo]; return this; }
  vert(p, n) { this.p.push(p[0] * this.mx, p[1], p[2]); this.n.push(n[0] * this.mx, n[1], n[2]); this.c.push(...this.col); this.m.push(...this.mm); return this.p.length / 3 - 1; }
  tri(a, b, c) { if (this.mx > 0) this.i.push(a, b, c); else this.i.push(a, c, b); }
  griglia(f, ni, nj, op = {}) { // superficie a griglia con normali morbide
    const P = []; for (let i = 0; i <= ni; i++) { P.push([]); for (let j = 0; j <= nj; j++) P[i].push(f(i, j)); }
    const s = op.gira ? -1 : 1, ch = op.chiusa, id = [];
    for (let i = 0; i <= ni; i++) { id.push([]); for (let j = 0; j <= nj; j++) {
      const a = ch ? P[(i - 1 + ni) % ni][j] : P[Math.max(0, i - 1)][j], b = ch ? P[(i + 1) % ni][j] : P[Math.min(ni, i + 1)][j];
      let n = V.x(V.sub(b, a), V.sub(P[i][Math.min(nj, j + 1)], P[i][Math.max(0, j - 1)])); n = V.n(n); if (s < 0) n = n.map(x => -x);
      if (op.normale) n = op.normale(P[i][j], n); id[i].push(this.vert(op.alza ? V.add(P[i][j], n, op.alza) : P[i][j], n)); } }
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const a = id[i][j], b = id[i + 1][j], c = id[i + 1][j + 1], d = id[i][j + 1]; if (s > 0) { this.tri(a, b, c); this.tri(a, c, d); } else { this.tri(a, c, b); this.tri(a, d, c); } }
  }
  poli(q, n) { // se la normale è data, il verso dei triangoli la segue: altrimenti la faccia prende la luce dal lato sbagliato
    const g = V.x(V.sub(q[1], q[0]), V.sub(q[2], q[0])); n = n || V.n(g); if (g[0] * n[0] + g[1] * n[1] + g[2] * n[2] < 0) q = [...q].reverse();
    const v = q.map(p => this.vert(p, n)); for (let k = 2; k < v.length; k++) this.tri(v[0], v[k - 1], v[k]);
  }
  scatola(c, h, s = .012, rot) { // scatola con spigoli smussati; h = mezze misure; rot(p) opzionale
    const R = rot || (p => p), T = p => V.add(R(p), c), N = n => R(n), S = [-1, 1];
    for (let a = 0; a < 3; a++) for (const k of S) {
      const b = (a + 1) % 3, d = (a + 2) % 3, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => { const p = [0, 0, 0]; p[a] = k * h[a]; p[b] = u * (h[b] - s); p[d] = v * (h[d] - s); return p; }); const n = [0, 0, 0]; n[a] = k; if (k < 0) q.reverse(); this.poli(q.map(T), N(n));
      for (const u of S) { // smusso verso l'asse b
        const e = [0, 0, 0], q2 = []; for (const [x, v] of [[0, -1], [0, 1], [1, 1], [1, -1]]) { const p = [0, 0, 0]; p[a] = k * (x ? h[a] - s : h[a]); p[b] = u * (x ? h[b] : h[b] - s); p[d] = v * (h[d] - s); q2.push(p); }
        e[a] = k * .707; e[b] = u * .707; if (k * u > 0) q2.reverse(); this.poli(q2.map(T), N(e));
      }
    }
  }
  tubo(pt, r, seg = 8, op = {}) {
    const n = pt.length; let su = Math.abs(V.n(V.sub(pt[1], pt[0]))[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; const A = [];
    for (let i = 0; i < n; i++) { const t = V.n(V.sub(pt[Math.min(n - 1, i + 1)], pt[Math.max(0, i - 1)])); const u = V.n(V.x(su, t)), v = V.x(t, u); su = v; const q = typeof r === 'function' ? r(i / (n - 1)) : r; A.push({ u, v, q, t }); }
    const base = this.p.length / 3;
    for (let i = 0; i < n; i++) for (let k = 0; k <= seg; k++) { const a = k / seg * 6.28318, c = Math.cos(a), s = Math.sin(a), { u, v, q } = A[i], d = [u[0] * c + v[0] * s, u[1] * c + v[1] * s, u[2] * c + v[2] * s]; this.vert(V.add(pt[i], d, q), d); }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < seg; k++) { const a = base + i * (seg + 1) + k, b = a + 1, c = a + seg + 1, d = c + 1; this.tri(a, b, c); this.tri(b, d, c); }
    if (!op.aperto) for (const e of [0, n - 1]) { const nn = A[e].t.map(x => e ? x : -x), o = this.vert(pt[e], nn), r0 = []; for (let k = 0; k <= seg; k++) { const a = k / seg * 6.28318, c = Math.cos(a), s = Math.sin(a), { u, v, q } = A[e]; r0.push(this.vert(V.add(pt[e], [u[0] * c + v[0] * s, u[1] * c + v[1] * s, u[2] * c + v[2] * s], q), nn)); } for (let k = 0; k < seg; k++) e ? this.tri(o, r0[k], r0[k + 1]) : this.tri(o, r0[k + 1], r0[k]); }
  }
  tornio(prof, seg, c, asse) { // prof: [[raggio, quota],...] attorno a "asse" (versore) con centro c
    const u = V.n(Math.abs(asse[1]) > .9 ? V.x(asse, [1, 0, 0]) : V.x([0, 1, 0], asse)), v = V.x(asse, u);
    this.griglia((i, j) => { const a = i / seg * 6.28318, [r, h] = prof[j], q = [u[0] * Math.cos(a) + v[0] * Math.sin(a), u[1] * Math.cos(a) + v[1] * Math.sin(a), u[2] * Math.cos(a) + v[2] * Math.sin(a)]; return V.add(V.add(c, q, r), asse, h); }, seg, prof.length - 1, { chiusa: true });
  }
  bullone(p, n, r = .011) { n = V.n(n); this.tornio([[r * 1.45, 0], [r * 1.45, r * .25], [r, r * .3], [r * .92, r * .9], [r * .5, r * 1.1], [0.0002, r * 1.12]], 6, p, n); }
  fine() { return { p: new Float32Array(this.p), n: new Float32Array(this.n), c: new Float32Array(this.c), m: new Float32Array(this.m), i: new Uint32Array(this.i) }; }
}

// ------------------------------------------------------------------ forma della carrozzeria
const ZA = 1.42, ZP = -1.42, RA = 0.415, YW = 0.345, MUSO = 2.36, CODA = -2.46;
const tM = [[-2.46, .845], [-2.0, .905], [-1.42, .935], [-.7, .905], [.1, .890], [.8, .905], [1.42, .925], [2.0, .900], [2.36, .845]];
const tS = [[-2.46, .770], [-2.0, .820], [-1.35, .848], [-.6, .820], [.2, .818], [.9, .832], [1.5, .835], [2.36, .790]];
const tY = [[-2.46, .945], [-2.0, .972], [-1.35, .985], [-.75, .945], [-.2, .905], [.5, .893], [1.0, .893], [1.6, .888], [2.1, .872], [2.36, .845]];
const inset = z => { const q = z > 2.27 ? (z - 2.27) / .09 : z < -2.36 ? (-2.36 - z) / .10 : 0; return .055 * (1 - Math.sqrt(Math.max(0, 1 - Math.min(1, q) ** 2))); };
const xM = z => curvaPunti(tM, z) - inset(z), xS = z => curvaPunti(tS, z) - inset(z), yS = z => curvaPunti(tY, z) - inset(z) * .8;
const soglia = z => z > 1.9 ? mix(.31, .37, (z - 1.9) / .46) : z < -1.85 ? mix(.31, .44, (-1.85 - z) / .61) : .305;
const arco = z => { let y = soglia(z); for (const w of [ZA, ZP]) { const d = Math.abs(z - w); if (d < RA) y = Math.max(y, YW + Math.sqrt(RA * RA - d * d)); } return y; };
function lato(z, y) { // x del fianco a quota y
  const m = xM(z), s = xS(z), ys = yS(z) - .03, cr = .715; let x = m;
  x -= .075 * Math.pow(sm(.46, .27, y), 1.4);
  if (y > cr) x -= (m - s) * Math.pow(lim((y - cr) / (ys - cr), 0, 1.2), 1.15) * .92; else x -= .012 * sm(cr - .16, cr - .02, y) * sm(cr + .001, cr - .02, y) + .010 * sm(cr - .03, cr - .11, y);
  for (const w of [ZA, ZP]) { const d = Math.hypot(z - w, y - YW); if (y > YW - .1) x += .034 * (1 - sm(RA + .015, RA + .15, d)) * (w === ZP ? 1.15 : 1); }
  return x;
}
// contorno dei vetri: alla cintura (B) e al tetto (T)
const B = [[0, .83], [.42, .795], [.695, .66], [.772, .50], [.776, -.86], [.735, -1.42], [.44, -1.66], [0, -1.72]];
const T = [[0, .13], [.33, .11], [.515, .035], [.578, -.06], [.580, -.58], [.530, -.74], [.33, -.83], [0, -.86]];
const cat = (K, u) => { const n = K.length, i = Math.min(n - 2, Math.floor(u)), t = u - i, a = i ? K[i - 1] : [-K[1][0], K[1][1]], b = K[i], c = K[i + 1], d = i < n - 2 ? K[i + 2] : [-K[n - 2][0], K[n - 2][1]]; return [0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)); };
const CB = [...Array(141)].map((_, i) => cat(B, i / 20));
const xCint = z => { if (z >= .83 || z <= -1.72) return 0; for (let i = 1; i < CB.length; i++) if (CB[i][1] <= z) { const a = CB[i - 1], b = CB[i]; return mix(a[0], b[0], (z - a[1]) / (b[1] - a[1] || 1)); } return 0; };
const yTop = (z, x) => { // cofano e baule
  const s = xS(z) - .04, q = Math.min(1, x / s), cof = sm(.78, .95, z) * sm(2.33, 2.05, z);
  return yS(z) + .004 + .030 * (1 - q * q) * (z > 0 ? 1 : .7) + cof * (.030 * sm(.37, .31, x) - .010 * Math.exp(-(((x - .345) / .02) ** 2))) - .010 * Math.exp(-(((x - s * .93) / .03) ** 2)) + (z < -2.2 ? .035 * sm(-2.2, -2.40, z) * sm(1.0, .8, q) : 0);
};
const yCint = z => yS(z) + .022;
function serra(u, v) { // superficie dei finestrini: u contorno, v 0 cintura - 1 tetto
  const b = cat(B, u), t = cat(T, u), g = Math.sin(v * Math.PI) * .022, yb = u < 2.6 ? mix(.935, yCint(b[1]), sm(1.2, 2.6, u)) : u > 4.6 ? mix(yCint(b[1]), .995, sm(4.6, 6, u)) : yCint(b[1]);
  const x = mix(b[0], t[0], v), z = mix(b[1], t[1], v), l = Math.hypot(b[0], b[1] + .4) || 1;
  return [x + g * b[0] / l * .9, mix(yb, 1.305 + .012 * (1 - (t[0] / .58) ** 2), v), z + g * (b[1] + .4) / l];
}

export const VERNICE = [.085, .175, .172], CREMA = [.52, .44, .31], PRIMER = [.20, .085, .055];

export function creaAuto() {
  const M = new Modello(), r = caso(99), PB = [VERNICE, .42, .0, .34, TIPO.VERNICE];
  const vern = (rug = .34, col = VERNICE) => M.mat(col, .42, 0, rug, TIPO.VERNICE), ferro = (rug = .7, col = [.20, .19, .18]) => M.mat(col, .5, .85, rug, TIPO.FERRO), nero = (k = .03, ru = .8) => M.mat([k, k * .97, k * .93], ru, 0, 0, TIPO.GOMMA), cromo = (rug = .32) => M.mat([.62, .60, .56], .24, 1, rug, TIPO.FERRO);
  const due = f => { for (const s of [1, -1]) { M.mx = s; f(s); } M.mx = 1; };
  // stazioni lungo l'auto: più fitte sui passaruota
  const Z = new Set([MUSO, 2.358, 2.35, 2.335, 2.31, 2.27, 2.2, 2.1, 1.98, 1.9, .95, .9, .83, .80, .76, .70, .62, .5, .3, .05, -.2, -.45, -.7, -.88, -1.9, -2.0, -2.1, -2.2, -2.28, -2.36, -2.41, -2.44, -2.455, CODA]);
  for (const w of [ZA, ZP]) for (let k = 0; k <= 16; k++) Z.add(+(w + RA * Math.cos(k / 16 * Math.PI)).toFixed(5));
  for (const w of [ZA + RA, ZA - RA, ZP + RA, ZP - RA]) { Z.add(+(w + .0004).toFixed(5)); Z.add(+(w - .0004).toFixed(5)); Z.add(+(w + .06).toFixed(5)); Z.add(+(w - .06).toFixed(5)); }
  const zz = [...Z].filter(z => z <= MUSO && z >= CODA).sort((a, b) => b - a), NR = 15, col = [0, .05, .10, .17, .26, .36, .46, .54, .57, .60, .64, .72, .82, .92, 1];
  const sez = z => { // mezza sezione: dal sottoscocca, su per il fianco, fino al centro del cofano
    const q = [], yb = arco(z), rs = .050, ys = yS(z); q.push([lato(z, yb) - .055, yb + .004, z], [lato(z, yb) - .006, yb, z]);
    for (let k = 0; k <= NR; k++) { const y = mix(yb + .004, ys - rs, Math.pow(k / NR, .85)); q.push([lato(z, y), y, z]); }
    const a = q[q.length - 1], x1 = xS(z) - .045, xi = Math.max(0, xCint(z) - .02);
    for (let k = 1; k <= 5; k++) { const t = k / 5; q.push([mix(mix(a[0], a[0] - .012, t), mix(a[0] - .012, x1, t), t), mix(mix(a[1], ys, t), mix(ys, yTop(z, x1), t), t), z]); }
    for (let k = 1; k < col.length; k++) { const x = mix(x1, xi, col[k]); q.push([x, yTop(z, x), z]); }
    return q;
  };
  const S = zz.map(sez), ns = S[0].length - 1;
  vern(); due(() => M.griglia((i, j) => S[i][j], zz.length - 1, ns, { normale: (p, n) => p[0] < 1e-4 ? V.n([0, n[1], n[2]]) : n }));

  // muso e coda: cornice + bocca incassata
  const bocca = (S0, z, dz, cx, cy, hw, hh, rr, prof, esp) => {
    const est = []; const s0 = S0; for (const p of s0) est.push([p[0], p[1]]); const yb = s0[1][1]; est.unshift([0, yb], [.3, yb], [.6, yb]); // mezzo giro, dal basso al centro in alto
    const int = est.map(([x, y], k) => { const a = Math.atan2(y - cy, x), c = Math.cos(a), s = Math.sin(a), e = esp; const t = 1 / Math.pow(Math.pow(Math.abs(c) / hw, e) + Math.pow(Math.abs(s) / hh, e), 1 / e); return [Math.max(0, c * t), cy + s * t]; });
    int[0] = [0, cy - hh]; int[int.length - 1] = [0, cy + hh];
    vern(.4); due(() => M.griglia((i, j) => { const t = [0, .5, .93, 1][j], a = est[i], b = int[i]; return [mix(a[0], b[0], t), mix(a[1], b[1], t), z + dz * [0, .010, .012, .004][j]]; }, est.length - 1, 3, { gira: dz < 0 }));
    nero(.02, .7); due(() => M.griglia((i, j) => { const b = int[i]; return [b[0] * (1 - .02 * j), cy + (b[1] - cy) * (1 - .02 * j), z + dz * .004 - dz * prof * j / 2]; }, int.length - 1, 2, { gira: dz < 0 }));
    due(() => M.griglia((i, j) => { const b = int[i]; return [b[0] * .96 * (1 - j), cy + (b[1] - cy) * .96 * (1 - j), z - dz * prof]; }, int.length - 1, 1, { gira: dz < 0 }));
  };
  bocca(S[0], MUSO, 1, 0, .675, .715, .115, .05, .13, 9); bocca(S[S.length - 1], CODA, -1, 0, .725, .70, .085, .03, .05, 10);
  // griglia: lamelle, montante, fari doppi
  ferro(.55, [.30, .29, .27]); for (let k = 0; k < 7; k++) M.scatola([0, .585 + k * .030, 2.325], [.40, .0045, .016], .002); M.scatola([0, .675, 2.335], [.012, .108, .012], .003);
  due(() => { for (const [x, rr] of [[.488, .078], [.632, .072]]) { const c = [x, .675, 2.262]; cromo(.35); M.tornio([[rr * .72, .0], [rr * .98, .072], [rr * 1.08, .083], [rr * 1.12, .075], [rr * 1.12, 0]].reverse(), 22, c, [0, 0, 1]); M.mat([.34, .33, .29], .10, .55, 0, TIPO.FARO); M.tornio([[rr * .98, .066], [rr * .8, .078], [rr * .5, .088], [rr * .2, .093], [.0003, .094]], 22, c, [0, 0, 1]); } });
  // stop: tre lamelle per lato
  due(() => { for (let k = 0; k < 3; k++) { M.mat([.20, .008, .006], .20, .1, 0, TIPO.STOP); M.scatola([.63 - k * .135, .725, CODA + .022], [.057, .058, .016], .006); ferro(.4); M.scatola([.63 - k * .135, .725, CODA + .034], [.064, .066, .012], .004); } });
  nero(.05); M.scatola([0, .725, CODA + .02], [.17, .055, .008], .004); M.mat([.45, .40, .28], .6, .2, .5, TIPO.FERRO); M.scatola([0, .60, CODA - .004], [.15, .05, .006], .003);

  // tetto e montanti
    const TETTO = [0, 1, 2, 3, 4, 5, 6].reduce((a, u) => a + serra(u, 1)[1], 0) / 7; // quota unica al centro del tetto
  const uv = (u0, u1, v0, v1, ni, nj, op) => M.griglia((i, j) => serra(mix(u0, u1, i / ni), mix(v0, v1, j / nj)), ni, nj, { ...op });
  const CON = .035; // spessore delle cornici
  vern(.30); due(() => {
    uv(1.90, 3.10, -.10, 1, 8, 8); uv(3.96, 5.22, -.10, 1, 9, 8);           // montante A, montante C
    uv(0, 1.9, .93, 1, 14, 2); uv(3.1, 3.96, .925, 1, 6, 2); uv(5.22, 7, .92, 1, 12, 2); // sopra i vetri
    uv(0, 1.9, -.10, .035, 14, 2); uv(3.1, 3.96, -.10, .03, 6, 2); uv(5.22, 7, -.10, .04, 12, 2); // sotto i vetri
    uv(3.505, 3.535, .03, .93, 1, 6, { alza: .004 });
    M.griglia((i, j) => { const u = i / 34 * 7, t = cat(T, u), k = [0, .04, .10, .2, .4, .65, 1][j], c = [0, -.36], p = serra(u, 1), x = mix(p[0], 0, k), z = mix(p[2], c[1], k); return [x, mix(p[1], TETTO, k * k * (3 - 2 * k)) + .034 * Math.sqrt(1 - (1 - k) ** 2), z]; }, 34, 6, { normale: (p, n) => Math.hypot(p[0], p[2] + .36) < .01 ? [0, 1, 0] : n[1] < 0 ? n.map(x => -x) : n });
  });
  nero(.018, .6); due(() => { for (const [a, b, c, d, n] of [[0, 1.9, .035, .055, 14], [0, 1.9, .905, .93, 14], [3.1, 3.96, .03, .05, 6], [3.1, 3.96, .90, .925, 6], [5.22, 7, .04, .06, 12], [5.22, 7, .895, .92, 12]]) uv(a, b, c, d, n, 1, { alza: .003 }); for (const [a, b] of [[1.86, 1.91], [3.09, 3.115], [3.945, 3.97], [5.20, 5.25]]) uv(a, b, .03, .93, 1, 6, { alza: .003 }); });

  // linee di giunzione: porte, cofano, baule
  nero(.012, .9); const nast = (f, a, b, n, w) => { M.griglia((i, j) => { const t = mix(a, b, i / n), p = f(t), q = f(t + .002), d = V.n(V.sub(q, p)), nn = f.nor(t), l = V.x(nn, d); return V.add(V.add(p, l, (j - .5) * w), nn, .0016); }, n, 1, { normale: (p, m) => m }); };
  const fz = (z0) => { const f = y => [lato(z0, y), y, z0]; f.nor = y => { const e = .006, a = [lato(z0, y + e) - lato(z0, y - e), 2 * e, 0], b = [lato(z0 + e, y) - lato(z0 - e, y), 0, 2 * e]; return V.n(V.x(a, b).map(x => x)); }; return f; };
  const fy = (y0) => { const f = z => [lato(z, y0), y0, z]; f.nor = z => fz(z).nor(y0); return f; }, ft = x0 => { const f = z => [x0, yTop(z, x0), z]; f.nor = () => [0, 1, 0]; return f; }, fx = z0 => { const f = x => [x, yTop(z0, x), z0]; f.nor = () => [0, 1, 0]; return f; };
  due(() => { nast(fz(.60), .36, yS(.6) - .06, 14, .009); nast(fz(-.66), .37, yS(-.66) - .06, 14, .009); nast(fy(.362), -.66, .60, 16, .008); nast(ft(.735), .93, 2.27, 16, .009); nast(fx(.93), 0, .735, 8, .009); nast(fx(2.27), 0, .735, 8, .009); nast(ft(.66), -2.38, -1.80, 8, .008); nast(fx(-1.80), 0, .66, 8, .008); });

  // toppe saldate con bulloni, porta di un'altra auto
  const toppa = (z0, z1, y0, y1, col, rug) => { M.mat(col, .55, .1, rug, TIPO.VERNICE); const n = 14, m = Math.max(7, Math.ceil((y1 - y0) / .012)); M.griglia((i, j) => { const z = mix(z0, z1, i / n), y = mix(y0, y1, j / m); return [lato(z, y), y, z]; }, n, m, { gira: true, alza: .006 }); for (const [z, y] of [[z0, y0], [z0, y1], [z1, y0], [z1, y1], [(z0 + z1) / 2, y0], [(z0 + z1) / 2, y1]]) { const zc = mix(z, (z0 + z1) / 2, .10), yc = mix(y, (y0 + y1) / 2, .12); ferro(.6); M.bullone(V.add([lato(zc, yc), yc, zc], fz(zc).nor(yc), .004), fz(zc).nor(yc), .009); } };
  M.mx = 1; toppa(-.62, .565, .385, .82, CREMA, .42); toppa(1.92, 2.17, .46, .68, [.20, .19, .18], .8);
  M.mx = -1; toppa(-1.06, -.74, .44, .66, [.22, .20, .18], .85); toppa(.70, .93, .52, .78, PRIMER, .55); M.mx = 1;
  // parafanghi imbullonati
  ferro(.5); due(() => { for (const w of [ZA, ZP]) for (let k = 1; k < 12; k++) { const a = k / 12 * Math.PI, z = w + (RA + .040) * Math.cos(a), y = YW + (RA + .040) * Math.sin(a); if (y > .80) continue; M.bullone([lato(z, y), y, z], fz(z).nor(y), .0075); } });
  // maniglie, specchietti, tappo benzina
  due(s => { cromo(.4); M.scatola([lato(-.50, .80) + .012, .80, -.50], [.012, .011, .062], .005); nero(.03, .5); M.tubo([[.78, .94, .46], [.86, .965, .47], [.90, .985, .47]], .009, 6); if (s > 0) vern(.4); else ferro(.7); M.scatola([.945, 1.005, .475], [.062, .043, .028], .014); M.mat([.45, .47, .50], .08, 1, 0, TIPO.GOMMA); M.scatola([.945, 1.005, .449], [.052, .034, .004], .003); });
  // presa d'aria sul cofano, con ganci
  vern(.5, PRIMER); M.griglia((i, j) => { const t = i / 10, a = j / 14 * Math.PI, w = mix(.215, .16, t), h = .085 * Math.pow(1 - t, .7) + .012, z = mix(1.74, 1.02, t), c = Math.cos(a), s = Math.sin(a), e = .45; return [Math.sign(c) * Math.pow(Math.abs(c), e) * w, yTop(z, .15) - .012 + Math.pow(s, e) * h, z]; }, 10, 14, {});
  nero(.008, 1); M.griglia((i, j) => { const a = j / 14 * Math.PI, c = Math.cos(a), s = Math.sin(a), e = .45, k = [1, .86, .86, 0][i], z = [1.74, 1.742, 1.62, 1.62][i]; return [Math.sign(c) * Math.pow(Math.abs(c), e) * .215 * k, yTop(1.74, .15) - .012 + (Math.pow(s, e) * .097 - .045) * k + .045, z]; }, 3, 14, { gira: true });
  due(() => { ferro(.4); for (const z of [1.12, 2.12]) { M.tubo([[.60, yTop(z, .6), z], [.60, yTop(z, .6) + .022, z]], .012, 8); M.tubo([[.575, yTop(z, .6) + .018, z], [.625, yTop(z, .6) + .018, z]], .0035, 5); } });

  // paraurti in tubo saldato davanti, lama dietro
  const T3 = (pt, n = 6) => { const o = []; for (let i = 0; i < pt.length - 1; i++) for (let k = 0; k < n; k++) { const g = j => pt[lim(j, 0, pt.length - 1)], t = k / n, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; o.push([0, 1, 2].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3))); } o.push(pt[pt.length - 1]); return o; };
  ferro(.62, [.16, .15, .145]);
  M.tubo(T3([[-.93, .49, 2.06], [-.86, .49, 2.38], [-.60, .49, 2.52], [0, .49, 2.55], [.60, .49, 2.52], [.86, .49, 2.38], [.93, .49, 2.06]]), .036, 10); M.tubo(T3([[-.66, .36, 2.36], [-.3, .355, 2.47], [.3, .355, 2.47], [.66, .36, 2.36]]), .028, 8);
  M.tubo(T3([[-.34, .37, 2.46], [-.34, .52, 2.55], [-.33, .80, 2.50], [-.26, .885, 2.46], [.26, .885, 2.46], [.33, .80, 2.50], [.34, .52, 2.55], [.34, .37, 2.46]]), .024, 8);
  due(() => { M.tubo([[.40, .45, 2.2], [.40, .49, 2.53]], .024, 8); M.tubo([[.58, .37, 2.38], [.60, .49, 2.52]], .020, 7); M.mat([.10, .09, .085], .65, .7, .75, TIPO.FERRO); M.tornio([[.040, -.002], [.052, .004], [.052, .012], [.030, .014], [.0003, .014]], 12, [.19, .49, 2.578], [0, 0, 1]); });
  M.mat([.17, .16, .15], .6, .8, .8, TIPO.FERRO); M.griglia((i, j) => { const x = mix(-.62, .62, i / 8); return [x, mix(.33, .47, j), mix(2.40, 2.545, j) - .05 * (x / .62) ** 2]; }, 8, 1, { gira: false });
  due(() => { for (let k = 0; k < 4; k++) { ferro(.5); M.bullone([.12 + k * .14, .455, 2.532 - .05 * ((.12 + k * .14) / .62) ** 2], [0, -.6, .8], .010); } });
  cromo(.55); M.griglia((i, j) => { const x = mix(-.93, .93, i / 22), a = [[.0, .0], [.045, .012], [.055, .035], [.058, .075], [.05, .112], [.03, .125], [.0, .127]][j]; return [x, .485 + a[1], -2.44 - a[0] - .055 * (1 - (x / .93) ** 2) + .16 * sm(.72, .93, Math.abs(x))]; }, 22, 6, { gira: true });

  // scarichi laterali
  due(() => { M.mat([.33, .27, .22], .42, .9, .5, TIPO.FERRO); M.tubo(T3([[.70, .30, .98], [.86, .285, .84], [.915, .285, .62], [.915, .285, -.30], [.925, .285, -.62], [.985, .280, -.80]], 7), .036, 12, { aperto: true }); nero(.01, 1); M.tubo([[.93, .285, -.66], [.980, .281, -.79]], .031, 10); ferro(.45, [.28, .26, .24]); M.scatola([.915, .285, .16], [.050, .045, .30], .02); for (const z of [.52, -.22]) M.scatola([.86, .315, z], [.055, .012, .018], .004); });

  // passaruota, sottoscocca
  nero(.025, .95); due(() => { for (const w of [ZA, ZP]) { M.griglia((i, j) => { const a = i / 14 * Math.PI, R = RA + .012; return [mix(.52, .885, j), YW + R * Math.sin(a), w + R * Math.cos(a)]; }, 14, 1, { gira: false }); M.griglia((i, j) => { const a = i / 14 * Math.PI, R = (RA + .012) * j; return [.52, YW + R * Math.sin(a), w + R * Math.cos(a)]; }, 14, 1, {}); } });
  const piano = (x0, x1, z0, z1, y) => M.poli([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, -1, 0]);
  piano(-.53, .53, -1.85, 1.95, .335); M.poli([[-.8, .447, -2.40], [.8, .447, -2.40], [.53, .335, -1.85], [-.53, .335, -1.85]], [0, -1, 0]); M.poli([[-.53, .335, 1.95], [.53, .335, 1.95], [.78, .378, 2.33], [-.78, .378, 2.33]], [0, -1, 0]); piano(.5, .85, -1.0, 1.0, .33); piano(-.85, -.5, -1.0, 1.0, .33); 
  ferro(.8, [.12, .11, .10]); M.tubo([[-.72, .345, ZP], [.72, .345, ZP]], .042, 8); M.tornio([[.0003, -.14], [.09, -.12], [.135, -.03], [.135, .03], [.09, .12], [.0003, .14]].reverse(), 12, [0, .345, ZP], [0, 0, 1]); M.tubo([[0, .36, -1.3], [0, .37, .7]], .035, 8); M.tubo([[-.66, .32, ZA], [.66, .32, ZA]], .028, 6);

  // interni
  const scuro = (k = .035, ru = .9) => M.mat([k * 1.15, k, k * .85], ru, 0, .12, TIPO.GOMMA);
  scuro(.03); M.poli([[-.78, .40, .78], [-.78, .40, -1.0], [.78, .40, -1.0], [.78, .40, .78]], [0, 1, 0]); M.poli([[-.84, .38, .76], [.84, .38, .76], [.80, .935, .76], [-.80, .935, .76]], [0, 0, -1]); M.poli([[.80, .38, -1.0], [-.80, .38, -1.0], [-.72, 1.02, -1.12], [.72, 1.02, -1.12]], [0, .2, 1]); M.poli([[.72, 1.02, -1.12], [-.72, 1.02, -1.12], [-.6, 1.005, -1.68], [.6, 1.005, -1.68]], [0, 1, 0]);
  due(() => M.griglia((i, j) => { const z = mix(-1.05, .74, i / 6), y = mix(.40, yS(z) + .015, j / 4); return [lato(z, y) - .085 - (j === 4 ? 0 : .015), y, z]; }, 6, 4, { gira: false }));
  scuro(.05); due(() => M.griglia((i, j) => { const u = i / 30 * 7, p = serra(u, .955), k = [0, .06, .2, .5, 1][j]; return [mix(p[0] * .975, 0, k), mix(p[1], TETTO, k * k * (3 - 2 * k)) - .014 + .022 * Math.sqrt(1 - (1 - k) ** 2), mix(p[2] * .975 - .009, -.36, k)]; }, 30, 4, { gira: true, normale: (p, n) => Math.hypot(p[0], p[2] + .36) < .01 ? [0, -1, 0] : n }));
  scuro(.042, .75); M.griglia((i, j) => { const x = mix(-.74, .74, i / 14), q = [[.62, .70], [.46, .70], [.435, .74], [.44, .86], [.47, .905], [.55, .925], [.80, .930]][j]; return [x, q[1] + (x > .1 && x < .64 && j > 2 ? .018 * Math.sin((x - .1) / .54 * Math.PI) : 0), q[0]]; }, 14, 6, { gira: true });
  scuro(.03); M.scatola([0, .50, .05], [.10, .11, .55], .02); ferro(.4); M.tubo([[0, .60, .16], [.01, .74, .10]], .007, 6); nero(.02, .4); M.tornio([[.0003, -.02], [.018, -.012], [.022, 0], [.016, .016], [.0003, .02]].reverse(), 10, [.01, .76, .095], [0, 1, 0]);
  due(() => { M.mat([.105, .062, .038], .78, 0, .05, TIPO.GOMMA); const sed = (zc, yc, l, h, inc) => M.griglia((i, j) => { const a = i / 20 * 6.28318, c = Math.cos(a), s = Math.sin(a), e = .5, k = [0.0, .55, .88, 1, 1, .88, .55, 0][j], d = [-1, -1, -.82, -.45, .45, .82, 1, 1][j]; const u = Math.sign(c) * Math.abs(c) ** e * .235 * k, v = Math.sign(s) * Math.abs(s) ** e * l * k, w = d * h + (j > 3 ? .030 * (Math.abs(u) / .235) ** 3 - .006 * Math.cos(v * 60) : 0); const ci = Math.cos(inc), si = Math.sin(inc); return [.37 + u, yc + v * si + w * ci, zc + v * ci - w * si]; }, 20, 7, { gira: true, chiusa: true }); sed(-.16, .52, .25, .075, .12); sed(-.47, .84, .34, .065, 1.82); M.scatola([.37, 1.155, -.575], [.115, .062, .036], .022); });
  ferro(.45, [.13, .12, .115]); due(() => { M.tubo(T3([[.68, .40, -.72], [.655, .95, -.68], [.56, 1.235, -.60], [.50, 1.262, -.55]]), .019, 8); M.tubo(T3([[.56, 1.235, -.60], [.555, 1.25, -.1], [.60, 1.12, .28], [.695, .90, .62]]), .017, 8); M.tubo([[.62, .96, -.70], [.55, .62, -1.02]], .017, 7); }); M.tubo([[-.5, 1.262, -.55], [.5, 1.262, -.55]], .019, 8); M.tubo([[-.655, .92, -.685], [.655, .92, -.685]], .017, 8);

  // sul baule: ruota di scorta legata, tanica; antenna
  M.mat([.26, .055, .030], .55, .2, .55, TIPO.VERNICE); M.scatola([-.50, 1.115, -2.03], [.080, .125, .175], .025); M.scatola([-.50, 1.255, -2.03], [.018, .016, .09], .006); nero(.04); M.tornio([[.0003, .03], [.022, .03], [.024, 0]].reverse(), 10, [-.50, 1.238, -1.90], [0, 1, 0]);
  nero(.045, .95); M.scatola([-.50, 1.06, -2.03], [.084, .012, .179], .004);
  M.scorta = [.18, 1.075, -2.02];
  nero(.02, .5); M.tubo([[-.72, .93, .88], [-.74, 1.30, .80], [-.77, 1.72, .66]], t => .0045 * (1 - t * .6), 5);
  // tergicristalli
  for (const x of [-.12, .42]) { const a = serra(.6, 0), f = k => { const u = lim((x - k * .34), -1, 1), p = serra(Math.abs(u) / .42, .07 + k * .06); return [u, p[1] + .012, p[2] + .012]; }; M.tubo([f(0), f(.5), f(1)], .005, 5); }
  return M.fine();
}

export function creaVetri() {
  const M = new Modello(); M.mat([.03, .035, .035], .12, 0, 0, 0);
  for (const s of [1, -1]) { M.mx = s; for (const [a, b, n] of [[0, 1.9, 14], [3.1, 3.96, 6], [5.22, 7, 12]]) M.griglia((i, j) => serra(mix(a, b, i / n), mix(.03, .935, j / 6)), n, 6, { alza: -.006 }); }
  return M.fine();
}

export function creaVolante() { // centrato sull'origine, asse Z
  const M = new Modello(); M.mat([.03, .027, .024], .6, 0, 0, TIPO.GOMMA); const c = []; for (let k = 0; k <= 36; k++) c.push([.172 * Math.cos(k / 36 * 6.28318), .172 * Math.sin(k / 36 * 6.28318), 0]); M.tubo(c, .0135, 8, { aperto: true });
  M.mat([.32, .30, .28], .4, .9, .4, TIPO.FERRO); for (const a of [.12, Math.PI - .12, -Math.PI / 2]) M.tubo([[.03 * Math.cos(a), .03 * Math.sin(a), -.012], [.168 * Math.cos(a), .168 * Math.sin(a), 0]], .009, 6); M.mat([.05, .045, .04], .5, .1, .1, TIPO.GOMMA); M.tornio([[.045, .03], [.045, .0], [.03, -.012], [.0003, -.014]].map(q => [q[0], -q[1]]), 18, [0, 0, 0], [0, 0, 1]);
  return M.fine();
}

export function creaRuota(larga) { // asse X, lato esterno +X
  const M = new Modello(), w = larga ? .148 : .122, R = .345, rc = .195, seg = 72, A = [1, 0, 0];
  // battistrada a tasselli: il raggio scende nelle scanalature
  const pr = []; const nb = 14; for (let k = 0; k <= nb; k++) { const t = k / nb * 2 - 1; pr.push([R - .010 * Math.abs(t) ** 4, t * (w - .016), k]); }
  M.mat([.026, .024, .022], .93, 0, 0, TIPO.GOMMA);
  M.griglia((i, j) => { const q = pr[j], sf = j > nb / 2 ? 1 : 0, inc = (i + sf * 2) % 4 === 0 ? 1 : 0, lon = (j === 4 || j === 10 || j === 7) ? 1 : 0, r = q[0] - .010 * Math.max(inc * (j !== 7 ? 1 : 0), lon), a = (i + (Math.abs(q[1]) / w) * 1.4) / seg * 6.28318; return [q[1], Math.sin(a) * r, Math.cos(a) * r]; }, seg, nb, { chiusa: true, gira: true });
  for (const s of [1, -1]) { const f = [[R - .010, w - .016], [R - .019, w - .004], [R - .045, w + .004], [R - .075, w + .005], [R - .105, w], [R - .135, w - .010], [rc + .004, w - .018], [rc - .004, w - .034]]; const g = f.map(([r, x], k) => [r - (k === 1 ? .0 : 0), x * s]); M.griglia((i, j) => { const a = i / seg * 6.28318, [r, x] = g[j], t = (j === 1 || j === 2) && i % 4 === 0 ? .008 : (j === 4 ? .0015 * Math.sin(i * 1.3) : 0); return [x - t * s * .6, Math.sin(a) * (r - t), Math.cos(a) * (r - t)]; }, seg, g.length - 1, { chiusa: true, gira: s > 0 }); }
  // cerchio in acciaio a cinque razze
  M.mat([.30, .285, .265], .42, .9, .45, TIPO.FERRO); const xo = w - .030, dentro = larga ? .085 : .035;
  M.tornio([[rc - .004, xo], [rc - .006, xo + .012], [rc - .016, xo + .010], [rc - .022, xo - .006], [rc - .030, xo - dentro * .5], [rc - .034, xo - dentro - .02], [rc - .034, -w + .04]], 40, [0, 0, 0], A);
  M.griglia((i, j) => { const a = i / 80 * 6.28318, r = [.166, .158, .145, .128, .108, .090, .076, .066][j], c = Math.cos(a * 5), fin = sm(.05, .42, c) * sm(.066, .082, r) * sm(.164, .152, r), raz = .010 * Math.cos(a * 5) ** 2; return [xo - dentro - .012 + .020 * (1 - r / .166) + raz * .3 - fin * .055, Math.sin(a) * r, Math.cos(a) * r]; }, 80, 7, { chiusa: true, gira: true });
  M.tornio([[.070, xo - dentro + .002], [.058, xo - dentro + .010], [.034, xo - dentro + .014], [.032, xo - dentro + .038], [.026, xo - dentro + .043], [.0003, xo - dentro + .044]], 20, [0, 0, 0], A);
  for (let k = 0; k < 5; k++) { const a = (k + .5) / 5 * 6.28318; M.bullone([xo - dentro + .008, Math.sin(a) * .049, Math.cos(a) * .049], A, .0085); }
  M.mat([.02, .02, .02], .9, .3, .5, TIPO.FERRO); M.tornio([[.0003, xo - dentro - .075], [.166, xo - dentro - .075]].reverse(), 24, [0, 0, 0], A);
  M.mat([.06, .05, .045], .9, .3, .5, TIPO.FERRO); M.tornio([[.0003, -w + .05], [rc - .02, -w + .05]], 20, [0, 0, 0], A);
  return M.fine();
}
