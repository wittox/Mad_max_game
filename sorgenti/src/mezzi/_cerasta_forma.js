// La forma di Cerasta, la vipera cornuta: due gusci di lamiera descritti da sezioni (la testa e il tronco) e il modo di coprirli di scaglie vere, una per una.
import { TIPO, V, lim, mix, sm, curvaPunti as T } from '../attrezzi.js';

export const ZA = 1.75, ZP = -1.55, XA = .78, XP = .82;

/** Superficie fatta di sezioni: prof(z) dà mezza sezione [[x, y], ...] dal centro in alto fino al bordo in basso.
 *  S(z, q): q = 0 al centro, +1 bordo sinistro, -1 bordo destro, a passi uguali lungo la lamiera. Le sezioni si calcolano una volta sola, ogni 2 cm. */
function guscio(prof) {
  const C = new Map(), N = 48, D = 50;
  const sez = k => { let s = C.get(k); if (s) return s; const p = prof(k / D), L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    s = []; let j = 1; for (let i = 0; i <= N; i++) { const a = i / N * L[L.length - 1]; while (j < p.length - 1 && L[j] < a) j++; const f = (a - L[j - 1]) / (L[j] - L[j - 1] || 1); s.push([mix(p[j - 1][0], p[j][0], f), mix(p[j - 1][1], p[j][1], f)]); } s.l = L[L.length - 1]; C.set(k, s); return s; };
  const S = (z, q) => { const u = z * D, k = Math.floor(u), t = u - k, A = sez(k), B = sez(k + 1), a = Math.abs(q) * N, i = Math.min(N - 1, a | 0), f = a - i, g = c => mix(mix(A[i][c], A[i + 1][c], f), mix(B[i][c], B[i + 1][c], f), t); return [q < 0 ? -g(0) : g(0), g(1), z]; };
  S.l = z => sez(Math.round(z * D)).l;
  S.n = (z, q) => { const s = q < 0 ? -1 : 1, a = Math.abs(q), l = V.sub(S(z, a + .02), S(z, Math.max(0, a - .02))), n = V.n(V.x(V.sub(S(z + .02, a), S(z - .02, a)), l)); return [n[0] * s, n[1], n[2]]; };
  S.qx = (z, x) => { const s = sez(Math.round(z * D)); let i = 0; while (i < N - 1 && s[i + 1][0] < x) i++; return lim((i + (x - s[i][0]) / (s[i + 1][0] - s[i][0] || 1)) / N, 0, 1); };
  return S;
}

// ------------------------------------------------------------------ la testa: muso largo e piatto, guance sopra le ruote davanti
const tX = [[1.0, .80], [1.12, .90], [1.25, .985], [1.4, 1.045], [1.6, 1.085], [1.8, 1.094], [2.0, 1.078], [2.15, 1.03], [2.3, .945], [2.45, .845], [2.6, .735], [2.75, .615], [2.88, .495], [2.98, .365], [3.03, .25], [3.055, .135], [3.07, .03]];
const tC = [[.55, .872], [.8, .848], [1.1, .815], [1.4, .782], [1.75, .742], [2.1, .698], [2.4, .652], [2.65, .602], [2.85, .550], [2.98, .503], [3.07, .458]];
const tF = [[1.0, .815], [1.12, .846], [1.3, .874], [1.5, .892], [1.7, .899], [1.9, .893], [2.1, .862], [2.25, .815], [2.4, .745], [2.55, .660], [2.7, .575], [2.85, .505], [3.07, .440]];
const tW = [[1.0, .58], [1.75, .56], [2.3, .52], [2.7, .468], [3.07, .432]];
/** Quota della lamiera sopra: cofano al centro, gobbe sulle ruote, sopracciglio rialzato e, sotto, l'orbita dell'occhio. */
export const cima = (x, z) => { x = Math.abs(x); const c = T(tC, z) - .020 * (x / .4) ** 2, a = sm(2.2, 2.9, z), w = sm(mix(.38, .20, a), mix(.72, .50, a), x), xs = mix(.62, .475, sm(2.2, 2.68, z));
  return mix(c, T(tF, z), w) + .046 * Math.exp(-(((x - xs) / .075) ** 2)) * sm(2.74, 2.56, z) * sm(1.95, 2.25, z) - .075 * Math.exp(-(((x - .725) / .085) ** 2) - ((z - 2.535) / .105) ** 2); };
/** Bordo in basso della testa: labbro del muso, angolo della bocca, arco della ruota. */
export const labbro = z => { const m = mix(.262, .412, sm(2.22, 2.42, z)) + .010 * sm(2.4, 2.55, z) * sm(2.95, 2.6, z), d = Math.abs(z - ZA) / .45; return d < 1 ? Math.max(m, mix(.262, .50, Math.pow(1 - d ** 3.2, .6))) : m; };
export const testa = guscio(z => {
  const X = T(tX, z), yw = T(tW, z), yb = labbro(z), n = mix(5.2, 3.0, sm(2.5, 3.0, z)), p = []; const su = s => [X * s, mix(yw, cima(X * s, z), Math.pow(1 - Math.pow(s, n), 1 / n))];
  for (let k = 0; k <= 18; k++) p.push(su(k / 18 * .86)); for (let k = 1; k <= 10; k++) p.push(su(Math.pow(1 - Math.pow(Math.pow(1 - .86 ** n, 1 / n) * (1 - k / 10), n), 1 / n)));
  for (let k = 1; k <= 6; k++) { const u = k / 6, y = mix(yw, Math.min(yw - .004, yb), u); p.push([X - .055 * sm(.47, .26, y) * sm(2.9, 2.3, z) - .02 * u * sm(2.5, 2.9, z), y]); } return p;
});
/** Contorno del muso visto dall'alto, dall'angolo della bocca (t = 0) alla punta (t = 1): [x, z, nx, nz] con la normale verso fuori. */
const FM = [...Array(41)].map((_, i) => { const z = 2.20 + .87 * Math.sin(i / 40 * 1.5708) ** .9; return [i === 40 ? 0 : T(tX, z), z]; }), LM = FM.reduce((o, p, i) => (o.push(i ? o[i - 1] + Math.hypot(p[0] - FM[i - 1][0], p[1] - FM[i - 1][1]) : 0), o), []);
export const contorno = t => { const a = lim(t, 0, 1) * LM[40]; let i = 1; while (i < 40 && LM[i] < a) i++; const f = (a - LM[i - 1]) / (LM[i] - LM[i - 1]), p = FM[i - 1], q = FM[i], A = FM[Math.max(0, i - 2)], B = i < 40 ? FM[i + 1] : [-FM[39][0], FM[39][1]], d = V.n([mix(q[0] - A[0], B[0] - p[0], f), 0, mix(q[1] - A[1], B[1] - p[1], f)]); return [mix(p[0], q[0], f), mix(p[1], q[1], f), d[2], -d[0]]; };

// ------------------------------------------------------------------ il tronco: collo stretto, fianchi dell'abitacolo, coda attorno alla turbina
const bX = [[-2.05, .425], [-1.7, .450], [-1.3, .468], [-1.1, .490], [-.9, .535], [-.6, .580], [-.2, .600], [.3, .592], [.7, .572], [1.0, .545], [1.4, .490]];
const bT = [[-2.05, 1.085], [-1.6, 1.098], [-1.2, 1.095], [-.9, 1.045], [-.6, .975], [-.2, .945], [.3, .925], [.62, .868], [.8, .838], [1.1, .800], [1.4, .765]];
const bW = [[-2.05, .73], [-1.4, .72], [-1.0, .66], [-.6, .61], [1.4, .56]];
const bB = [[-2.05, .385], [-1.7, .350], [-1.3, .290], [-.9, .255], [1.4, .255]];
export const tronco = guscio(z => {
  const X = T(bX, z), yt = T(bT, z), yw = T(bW, z), yb = T(bB, z), nt = mix(2.15, 3.0, sm(-1.5, -.7, z)), nb = mix(2.2, 5, sm(-1.7, -.8, z)), p = [];
  for (let k = 0; k <= 22; k++) { const a = k / 22 * 1.57079; p.push([X * Math.pow(Math.sin(a), 2 / nt), yw + (yt - yw) * Math.pow(Math.cos(a), 2 / nt)]); }
  for (let k = 1; k <= 14; k++) { const a = k / 14 * mix(1.02, 1.25, sm(-1.7, -.8, z)); p.push([X * Math.pow(Math.cos(a), 2 / nb), yw - (yw - yb) * Math.pow(Math.sin(a), 2 / nb)]); } return p.map((q, i) => i ? q : [0, q[1]]);
});

// ------------------------------------------------------------------ la cupola: un parabrezza a fessura che gira attorno al pilota
const cB = [[0, .69], [.205, .655], [.365, .520], [.440, .290], [.462, -.10], [.462, -.55], [.415, -.95], [.29, -1.25]], cT = [[0, -.105], [.135, -.120], [.240, -.160], [.300, -.255], [.318, -.42], [.318, -.65], [.270, -.95], [.14, -1.25]];
const cat = (K, u) => { const n = K.length, i = Math.min(n - 2, Math.max(0, Math.floor(u))), t = u - i, a = i ? K[i - 1] : [-K[1][0], K[1][1]], b = K[i], c = K[i + 1], d = i < n - 2 ? K[i + 2] : [2 * c[0] - b[0], 2 * c[1] - b[1]]; return [0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)); };
export const xCupola = z => { if (z > .69 || z < -1.25) return 0; for (let i = 1; i <= 70; i++) { const b = cat(cB, i / 10); if (b[1] <= z) { const a = cat(cB, (i - 1) / 10); return mix(a[0], b[0], (z - a[1]) / (b[1] - a[1] || 1)); } } return 0; };
const tettoY = z => T([[-1.25, 1.100], [-.95, 1.130], [-.6, 1.150], [-.3, 1.146], [-.10, 1.128]], z);
const xTetto = z => { if (z > cT[3][1]) return cT[3][0]; for (let i = 31; i <= 70; i++) { const b = cat(cT, i / 10); if (b[1] <= z) { const a = cat(cT, (i - 1) / 10); return mix(a[0], b[0], (z - a[1]) / (b[1] - a[1] || 1)); } } return cT[7][0]; };
/** Il tetto: s da -1 a 1 di traverso, t da 0 (bordo sopra il parabrezza) a 1 (coda). */
export const tetto = (s, t) => { const f = cat(cT, Math.abs(s) * 3), z = mix(f[1], -1.25, t), x = Math.sign(s) * f[0] / cT[3][0] * xTetto(z); return [x, tettoY(z) - .035 * (x / .32) ** 2, z]; };
/** Bordo della cupola appoggiato sul tronco, allargato di d: u da 0 (davanti) a 7 (dietro). */
export const orlo = (u, d, h = 0) => { const b = cat(cB, u), e = .03, q = cat(cB, Math.min(7, u + e)), o = cat(cB, Math.max(0, u - e)), l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1, x = Math.max(0, b[0] - (q[1] - o[1]) / l * d), z = b[1] + (q[0] - o[0]) / l * d; return V.add(tronco(z, tronco.qx(z, x)), [0, h, 0]); };
/** u: contorno (0 davanti al centro, 3 montante, 7 dietro), v: 0 base, 1 tetto */
export const cupola = (u, v) => { const b = cat(cB, u), t = cat(cT, u), yb = tronco(b[1], tronco.qx(b[1], b[0]))[1], g = Math.sin(v * 3.14159) * .014, l = Math.hypot(b[0], b[1] + .3) || 1; return [mix(b[0], t[0], v) + g * b[0] / l, mix(yb - .004, tettoY(t[1]) - .035 * (t[0] / .32) ** 2, v) + g * .8, mix(b[1], t[1], v) + g * (b[1] + .3) / l]; };

// ------------------------------------------------------------------ rivetti e scaglie
/** Rivetto a testa tonda: pochi triangoli, se ne mettono centinaia. */
export function rivetto(M, p, n, r = .008, L = 6) { n = V.n(n); const u = V.n(Math.abs(n[1]) > .9 ? V.x(n, [1, 0, 0]) : V.x(n, [0, 1, 0])), w = V.x(n, u), o = M.vert(V.add(p, n, r * .75), n), g = []; for (let k = 0; k < L; k++) { const a = k * 6.28318 / L, d = V.add(V.per(u, Math.cos(a)), w, Math.sin(a)); g.push(M.vert(V.add(p, d, r), V.n(V.add(d, n, .7)))); } for (let k = 0; k < L; k++) M.tri(o, g[k], g[(k + 1) % L]); }

/** Corno vero: anelli in rilievo fitti alla base (scuri nel solco, consumati sulla cresta), poi liscio e lucido fino alla punta. C: punti della curva già morbida.
 *  op: anelli, fino (quota della lunghezza con gli anelli), seg, rilievo, base e punta (colori), esp (quanto si assottiglia in fretta) */
export function cornoAnelli(M, C, r0, op = {}) {
  const n = C.length - 1, L = [0], F = [], fino = op.fino ?? .6, na = op.anelli ?? 20, ril = op.rilievo ?? .09, seg = op.seg ?? 10, B = op.base || [.43, .345, .235], Q = op.punta || [.045, .032, .025]; for (let i = 1; i <= n; i++) L.push(L[i - 1] + V.l(V.sub(C[i], C[i - 1])));
  const passi = []; let q = 0, tot = 0; for (let k = 0; k < na; k++) tot += mix(1, .45, k / na); for (let k = 0; k < na; k++) { const p = mix(1, .45, k / na) / tot * fino, v = 1 - .5 * k / na; passi.push([q, -.55 * v], [q + p * .30, .15 * v], [q + p * .82, .95 * v]); q += p; } for (let k = 0; k <= 11; k++) passi.push([mix(fino, 1, Math.pow(k / 11, .92)), 0]);
  let su = Math.abs(V.n(V.sub(C[1], C[0]))[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; for (let i = 0; i <= n; i++) { const t = V.n(V.sub(C[Math.min(n, i + 1)], C[Math.max(0, i - 1)])), u = V.n(V.x(su, t)), v = V.x(t, u); su = v; F.push({ u, v }); }
  const dove = t => { const a = t * L[n]; let k = 1; while (k < n && L[k] < a) k++; const f = lim((a - L[k - 1]) / (L[k] - L[k - 1]), 0, 1); return { c: V.mix(C[k - 1], C[k], f), u: V.n(V.mix(F[k - 1].u, F[k].u, f)), v: V.n(V.mix(F[k - 1].v, F[k].v, f)) }; }, D = passi.map(([t]) => dove(t)), em = M.mm;
  M.griglia((i, j) => { const [t, e] = passi[j], a = -i / seg * 6.28318 + t * 2.2, r = r0 * (Math.pow(1 - t, op.esp ?? .72) * .985 + .015) * (1 + ril * e) * (1 + .07 * Math.cos(2 * a) + .035 * Math.cos(3 * a)), { c, u, v } = D[j]; return V.add(V.add(c, u, Math.cos(a) * r), v, Math.sin(a) * r); }, seg, passi.length - 1, { chiusa: true, gira: true, colore: (i, j) => { const [t, e] = passi[j], k = sm(fino * .62, .97, t + .05 * Math.sin(i * 1.9)); M.mm = [mix(.62, .30, k), 0, .3, TIPO.OSSO]; return V.per(V.mix(B, Q, k), (e < 0 ? mix(.42, 1, k) : .92 + .22 * e) + .06 * Math.sin(i * 3.1 + j)); } }); M.mm = em;
}
/** Dado a sei facce, per le flange che si vedono da vicino. */
export function dado(M, p, n, r = .012) { n = V.n(n); const u = V.n(Math.abs(n[1]) > .9 ? V.x(n, [1, 0, 0]) : V.x(n, [0, 1, 0])), w = V.x(n, u), P = (k, h) => V.add(V.add(V.add(p, u, Math.cos(k * 1.0472) * r), w, Math.sin(k * 1.0472) * r), n, h); M.poli([0, 1, 2, 3, 4, 5].map(k => P(k, r * .9)), n); for (let k = 0; k < 6; k++) M.poli([P(k, 0), P(k + 1, 0), P(k + 1, r * .9), P(k, r * .9)], V.add(V.per(u, Math.cos((k + .5) * 1.0472)), w, Math.sin((k + .5) * 1.0472))); }

const PROF = [[0, 1], [.52, .985], [.83, .60], [1, .07]]; // sagoma di una scaglia: [quanto indietro, quanto larga]
/** Una scaglia di lamiera piegata a metà. S(a, b): punto della carrozzeria (a: 0 davanti - 1 punta, b: -1..1 di traverso, verso +X); o: { col, rug, ruv, met, tipo, alza, sotto, costa, sp, rivetti } */
function scaglia(M, S, o) {
  const n = V.n(V.x(V.sub(S(.1, 0), S(.9, 0)), V.sub(S(.5, 1), S(.5, -1)))), P = PROF.length, sp = o.sp ?? .0065;
  const alto = (a, b) => (o.sotto ?? .003) + (o.alza ?? .021) * Math.pow(a, 1.25) + (o.costa ?? .007) * (1 - Math.abs(b)) * (1 - .55 * a) + (o.piega || 0) * a * a * a * (1 + b * (o.storta || 0));
  for (const s of [1, -1]) {
    M.mat(o.col, o.ruv ?? .45, o.met ?? 0, o.rug ?? .25, o.tipo ?? TIPO.VERNICE); const C = PROF.map(([a]) => V.add(S(a, 0), n, alto(a, 0))), E = PROF.map(([a, w]) => V.add(S(a, w * s), n, alto(a, w * s))), id = [], giro = (a, b, c) => s > 0 ? M.tri(a, c, b) : M.tri(a, b, c);
    for (let i = 0; i < P; i++) { const a = Math.max(0, i - 1), b = Math.min(P - 1, i + 1), k = Math.min(i, P - 2), t = V.per(V.sub(E[k], C[k]), s); id.push(M.vert(C[i], V.n(V.x(V.sub(C[a], C[b]), t))), M.vert(E[i], V.n(V.x(V.sub(E[a], E[b]), t)))); }
    for (let i = 0; i < P - 1; i++) { const a = id[i * 2], b = id[i * 2 + 1], c = id[i * 2 + 3], d = id[i * 2 + 2]; giro(a, d, c); giro(a, c, b); }
    // il taglio della lamiera: nudo e consumato, prende la luce
    M.mat(o.taglio || [.34, .30, .25], .42, .85, .28, TIPO.FERRO); for (let i = 1; i < P; i++) { const a = E[i], b = i < P - 1 ? E[i + 1] : C[i], f = V.n(V.add(V.per(V.n(V.x(V.sub(b, a), n)), s), n, .35)), q = [M.vert(a, f), M.vert(b, f), M.vert(V.add(b, n, -sp), f), M.vert(V.add(a, n, -sp), f)]; giro(q[0], q[1], q[2]); giro(q[0], q[2], q[3]); }
  }
  if (o.rivetti) { M.mat(o.testine || [.36, .33, .28], .38, .85, .30, TIPO.FERRO); for (const [a, b] of o.rivetti) rivetto(M, V.add(S(a, b), n, alto(a, b) - .001), n, o.rr || .0078, 5); }
}
/** File sfalsate di scaglie, dalla prima davanti all'ultima dietro: ogni fila copre il bordo di quella dopo.
 *  file: [[z del bordo davanti, passo], ...]; n: scaglie per lato; arco(q, j): quanto la fila è curva; scegli(p, q, j, k) -> opzioni della scaglia, oppure null per non metterla */
export function squame(M, S, file, n, arco, scegli) {
  const m = .5 / n; file.forEach(([z, p], j) => { for (let k = -n; k <= n; k++) { const qc = (k + (j % 2 ? 0 : .5)) / n; if (Math.abs(qc) > 1 - m * .2) continue; const L = p / .55, o = scegli(S(z + arco(qc, j) - L * .5, qc), qc, j, k); if (!o) continue; const g = (o.gira || 0) * m; scaglia(M, (a, b) => { const q = lim(qc + b * m * .975 + g * (a - .3), -1.012, 1.012); return S(z + arco(q, j) - L * a * (o.lunga || 1), q); }, o); } });
}
