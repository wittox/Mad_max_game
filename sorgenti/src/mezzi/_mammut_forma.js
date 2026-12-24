// Attrezzi in più per il Mammut: lamiere con lo spessore, travi, zanne, pelliccia, lettere.
// Il mezzo è enorme: con i pezzi comuni (bulloni da 60 triangoli, maglie di catena da 100) i 45.000 triangoli finirebbero subito, questi costano un terzo.
import { TIPO, V, lim, mix, curvaPunti, morbida, versoY } from '../attrezzi.js';
import { rum } from '../rumore.js';

export const piu = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
/** Ammaccature larghe più piccole, da -1 a 1 circa. x e y in metri, k cambia il disegno. */
export const botte = (x, y, k = 0) => rum(x * .9 + k * 7.3, y * .9 - k * 3.1) * .75 + rum(x * 2.7 - k, y * 2.7 + k * 5.7) * .35;
/** Gobba morbida: 1 in c, 0 oltre la distanza l */
export const gobba = (x, c, l) => { const q = (x - c) / l; return Math.abs(q) >= 1 ? 0 : (1 - q * q) ** 2; };

/** Nastro fra due file di punti, una normale per passo: il verso dei triangoli lo decide la normale. */
export function nastro(M, A, B, N) {
  const a = [], b = []; for (let k = 0; k < A.length; k++) { a.push(M.vert(A[k], N[k])); b.push(M.vert(B[k], N[k])); }
  for (let k = 0; k < A.length - 1; k++) { const g = V.x(V.sub(A[k + 1], A[k]), V.add(V.sub(B[k], A[k]), V.sub(B[k + 1], A[k + 1]))); if (V.p(g, N[k]) >= 0) { M.tri(a[k], a[k + 1], b[k + 1]); M.tri(a[k], b[k + 1], b[k]); } else { M.tri(a[k], b[k + 1], a[k + 1]); M.tri(a[k], b[k], b[k + 1]); } }
}

/** Lamiera vera: f(s, t), con s e t da 0 a 1, è la faccia in vista e guarda dalla parte di op.via.
 *  op: sp spessore (0 = foglio), retro false = da dietro non si vede, bordi = quali lati chiudere ('s0 s1 t0 t1' = '0123'), colore(s, t), dietro() = materiale della faccia nascosta */
export function lastra(M, f, nu, nv, op = {}) {
  const e = .004, sp = op.sp || 0, nor = (s, t) => { const n = V.x(V.sub(f(s + e, t), f(s - e, t)), V.sub(f(s, t + e), f(s, t - e))); return V.l(n) < 1e-12 ? V.n(op.via || [0, 1, 0]) : V.n(n); };
  const g = op.via && V.p(nor(.5, .5), op.via) < 0 ? -1 : 1, P = [], N = []; for (let i = 0; i <= nu; i++) { P.push([]); N.push([]); for (let j = 0; j <= nv; j++) { P[i].push(f(i / nu, j / nv)); N[i].push(V.per(nor(i / nu, j / nv), g)); } }
  const em = M.mm, ec = M.col, pelle = (h, v) => { const id = P.map((r, i) => r.map((p, j) => { if (op.colore) M.col = op.colore(i / nu, j / nv); return M.vert(h ? piu(p, N[i][j], -h) : p, v > 0 ? N[i][j] : V.per(N[i][j], -1)); })); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = id[i][j], b = id[i + 1][j], c = id[i + 1][j + 1], d = id[i][j + 1]; if (g * v > 0) { M.tri(a, b, c); M.tri(a, c, d); } else { M.tri(a, c, b); M.tri(a, d, c); } } M.col = ec; };
  pelle(0, 1); if (!sp) return;
  const lati = [[...Array(nv + 1)].map((_, j) => [0, j, 1, j]), [...Array(nv + 1)].map((_, j) => [nu, j, nu - 1, j]), [...Array(nu + 1)].map((_, i) => [i, 0, i, 1]), [...Array(nu + 1)].map((_, i) => [i, nv, i, nv - 1])];
  lati.forEach((l, k) => { if (op.bordi && !op.bordi.includes(k)) return; const A = l.map(([i, j]) => P[i][j]); nastro(M, A, l.map(([i, j]) => piu(P[i][j], N[i][j], -sp)), l.map(([i, j, a, b]) => { const o = V.sub(P[i][j], P[a][b]); return V.n(piu(o, N[i][j], -V.p(o, N[i][j]))); })); });
  if (op.retro !== false) { if (op.dietro) op.dietro(); pelle(sp, -1); M.mm = em; M.col = ec; }
}

/** La stessa lamiera a facce piane, come la disegna lastra(f, nu, nv): per appoggiarci sopra scritte e strisce senza che affondino. */
export const faccette = (f, nu, nv, gia = []) => { return (s, t) => { const u = s * nu, v = t * nv, i = lim(Math.floor(u), 0, nu - 1), j = lim(Math.floor(v), 0, nv - 1), a = u - i, b = v - j, P = (x, y) => gia[(i + x) * (nv + 1) + j + y] ??= f((i + x) / nu, (j + y) / nv), o = P(0, 0), c = P(1, 1), g = a >= b, d = g ? P(1, 0) : P(0, 1); return piu(piu(o, V.sub(d, o), g ? a : b), V.sub(c, d), g ? b : a); }; };

/** Trave a cassetta con gli spigoli smussati lungo i punti pt: w misura lungo "lato", h l'altra (numeri o funzioni del punto i). 28 triangoli se è dritta. op.dietro: direzione appoggiata a qualcosa, da quella parte niente facce. */
export function trave(M, pt, lato, w, h, s = .012, op = {}) {
  const n = pt.length, f = q => typeof q === 'function' ? q : () => q, W = f(w), H = f(h), F = pt.map((p, i) => { const t = V.n(V.sub(pt[Math.min(n - 1, i + 1)], pt[Math.max(0, i - 1)])), a = V.n(piu(lato, t, -V.p(lato, t))), b = V.x(t, a), x = W(i) / 2, y = H(i) / 2; return { t, a, b, p: [[x, y - s], [x - s, y], [s - x, y], [-x, y - s], [-x, s - y], [s - x, -y], [x - s, -y], [x, s - y]].map(([u, v]) => piu(piu(p, a, u), b, v)) }; });
  [[.707, .707], [0, 1], [-.707, .707], [-1, 0], [-.707, -.707], [0, -1], [.707, -.707], [1, 0]].forEach(([u, v], k) => op.dietro && V.p(V.n(piu(V.per(F[0].a, u), F[0].b, v)), op.dietro) > .5 || nastro(M, F.map(q => q.p[k]), F.map(q => q.p[(k + 1) % 8]), F.map(q => piu(V.per(q.a, u), q.b, v))));
  if (op.tappi !== false) for (const e of [0, n - 1]) M.poli(F[e].p, V.per(F[e].t, e ? 1 : -1));
}

/** Testa esagonale di un bullone grosso (16 triangoli), e fila di m bulloni da a a b */
export function dado(M, p, n, r = .02, h = r * .75) { n = V.n(n); const R = versoY(n), q = [...Array(6)].map((_, k) => { const a = k * 1.0472 + p[0] * 9 + p[1] * 5; return R([Math.cos(a) * r, 0, Math.sin(a) * r]); }), su = q.map(v => piu(V.add(p, v), n, h)); M.poli(su, n); for (let k = 0; k < 6; k++) { const j = (k + 1) % 6; M.poli([V.add(p, q[k]), V.add(p, q[j]), su[j], su[k]], V.add(q[k], q[j])); } }
export const dadi = (M, a, b, m, n, r, h) => { for (let k = 0; k < m; k++) dado(M, V.mix(a, b, m > 1 ? k / (m - 1) : .5), n, r, h); };

/** Cordone di saldatura grosso e irregolare: n è la normale della lamiera (o una funzione del punto) */
export function cordone(M, pt, n, r = .014) {
  const L = pt.slice(1).reduce((s, p, i) => s + V.l(V.sub(p, pt[i])), 0), m = morbida(pt, Math.max(2, Math.ceil(L / (pt.length - 1) / (r * 3)))), em = M.mm, ec = M.col, A = [], T = [], B = [], NA = [], NB = []; M.mat([.21, .19, .175], .5, .8, .5, TIPO.FERRO);
  m.forEach((p, i) => { const d = V.n(V.sub(m[Math.min(m.length - 1, i + 1)], m[Math.max(0, i - 1)])), z = V.n(typeof n === 'function' ? n(p) : n), s = V.n(V.x(d, z)), q = r * (i % 2 ? 1.15 : .75); A.push(piu(p, s, q)); T.push(piu(p, z, q * .85)); B.push(piu(p, s, -q)); NA.push(V.n(V.add(s, z))); NB.push(V.n(piu(z, s, -1))); });
  nastro(M, A, T, NA); nastro(M, T, B, NB); M.mm = em; M.col = ec;
}

/** Binario: curva morbida per i punti dati, percorsa a lunghezza costante. b(t) -> { c punto, d direzione, u e v i due lati }; b.l = lunghezza */
export function binario(punti, n = 8) {
  const C = morbida(punti, n), L = [0], A = []; let su = null, k0 = 1;
  C.forEach((p, i) => { if (i) L.push(L[i - 1] + V.l(V.sub(p, C[i - 1]))); const d = V.n(V.sub(C[Math.min(C.length - 1, i + 1)], C[Math.max(0, i - 1)])); if (!su) su = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; const u = V.n(V.x(su, d)), v = V.x(d, u); su = v; A.push({ d, u, v }); });
  const tot = L[L.length - 1], gia = new Map(), f = t => gia.get(t) || calcola(t), calcola = t => { const s = lim(t, 0, 1) * tot; let k = L[k0 - 1] > s ? 1 : k0; while (k < C.length - 1 && L[k] < s) k++; k0 = k; const q = lim((s - L[k - 1]) / (L[k] - L[k - 1] || 1), 0, 1), a = A[k - 1], b = A[k]; const o = { c: V.mix(C[k - 1], C[k], q), d: V.n(V.mix(a.d, b.d, q)), u: V.n(V.mix(a.u, b.u, q)), v: V.n(V.mix(a.v, b.v, q)) }; gia.set(t, o); return o; };
  f.l = tot; return f;
}

/** Catena leggera: maglie a sei lati di tondino triangolare (36 triangoli l'una). r tondino, passo lunghezza della maglia. op.piatta: anelli di lamiera (12 triangoli), per la pelliccia */
const GIRO = [[0, 1], [-1, .5], [-1, -.5], [0, -1], [1, -.5], [1, .5]];
export function catenella(M, pt, r = .014, passo = r * 8, op = {}) {
  const b = binario(pt, op.n ?? 5), n = Math.max(1, Math.round(b.l / (passo * .74))), lt = op.lati || 3, w = passo * .29, h = passo * .5;
  for (let k = 0; k < n; k++) {
    const { c, d, u, v } = b((k + .5) / n), an = (k % 2) * 1.5708 + (op.giro || 0) + .35 * Math.sin(k * 2.7), e = V.add(V.per(u, Math.cos(an)), v, Math.sin(an)), z = V.x(e, d), o = M.p.length / 3;
    if (op.piatta) { for (const [x, y] of GIRO) { const q = piu(piu(c, e, x * w), d, y * h), ro = V.n(piu(V.per(e, x), d, y * .8)); for (const g of [1, -1]) M.vert(piu(q, ro, g * r), V.n(piu(z, ro, g * .8))); } for (let g = 0; g < 6; g++) { const g1 = (g + 1) % 6 * 2 + o, g0 = g * 2 + o; M.tri(g0, g1, g1 + 1); M.tri(g0, g1 + 1, g0 + 1); } continue; }
    for (const [x, y] of GIRO) { const q = piu(piu(c, e, x * w), d, y * h), ro = V.n(piu(V.per(e, x), d, y * .8)); for (let l = 0; l < lt; l++) { const a = l / lt * 6.28318, m = piu(V.per(ro, Math.cos(a)), z, Math.sin(a)); M.vert(piu(q, m, r), m); } }
    for (let g = 0; g < 6; g++) for (let l = 0; l < lt; l++) { const g1 = (g + 1) % 6, l1 = (l + 1) % lt; M.tri(o + g * lt + l, o + g1 * lt + l, o + g1 * lt + l1); M.tri(o + g * lt + l, o + g1 * lt + l1, o + g * lt + l1); }
  }
}

/** Fune ritorta: i trefoli sono macchie chiare e scure che girano */
export function fune(M, pt, r = .018, col = [.27, .19, .11], op = {}) {
  const b = binario(pt, op.n ?? 4), n = op.passi || Math.max(2, Math.round(b.l / (r * 6))), em = M.mm, ec = M.col, lt = op.lati || 5; M.stoffa(col, .95);
  M.griglia((i, j) => { const q = b(j / n), a = i / lt * 6.28318 + j * .8, s = r * (1 + .10 * Math.sin(j * 2.3)) * (op.sfila && j === n ? 1.7 : 1); return piu(piu(q.c, q.u, Math.cos(a) * s), q.v, Math.sin(a) * s); }, lt, n, { chiusa: true, colore: (i, j) => V.per(col, (i + j) % 2 ? .6 : 1.2) }); M.mm = em; M.col = ec;
}

/** Striscia di copertone o di tela che pende da p: giu direzione, nor verso cui guarda, l lunga, w larga. op: col, n tratti, curva in fuori, vento di lato, torce, punta (quanto si stringe) */
export function striscia(M, p, giu, nor, l, w, op = {}) {
  const n = op.n || 4, lat = V.n(V.x(giu, nor)), c = op.col || [.05, .045, .04], em = M.mm, ec = M.col; M.gomma(.05, .9);
  M.griglia((i, j) => { const s = j / n, a = (op.torce || 0) * s, e = piu(V.per(lat, Math.cos(a)), nor, Math.sin(a)), x = (i - .5) * w * (1 - s * (op.punta || 0)), q = s - (j === n && i ? .07 : 0); return piu(piu(piu(piu(p, giu, l * q), nor, (op.curva || 0) * l * Math.sin(s * 2.4)), lat, (op.vento || 0) * l * s * s), e, x); }, 1, n, { colore: (i, j) => V.per(c, (j % 2 ? .78 : 1.12) * (1 + .5 * j / n) * (i ? .86 : 1.1)) }); M.mm = em; M.col = ec;
}
/** Pelliccia appesa a un bordo lungo L metri: base(t) punto, lun(t) lunghezza, nor verso cui guarda. Dietro una tenda scura di nastro trasportatore, poi ciocche lunghe e scure, sopra ciocche corte e chiare: tutte si stringono in punta. In mezzo funi sfilacciate e catene. */
const SOTTO = [[.020, .018, .016], [.026, .021, .017], [.052, .027, .014], [.066, .036, .018], [.040, .031, .024]], SOPRA = [[.090, .048, .023], [.115, .066, .034], [.070, .036, .018], [.062, .049, .037], [.15, .098, .054], [.034, .029, .025], [.105, .032, .019]];
export function pelo(M, r, base, lun, nor, L, op = {}) {
  const giu = [0, -1, 0], verso = Math.sign(V.p(V.x(giu, nor), V.sub(base(.6), base(.4)))), ciuffo = t => .84 + .42 * rum(t * L * 1.3, 3.1) + .30 * rum(t * L * 4, 8), D = op.sporge ?? 1, T = op.tinte || SOPRA;
  const nT = Math.round(L / .22); for (let k = 0; k < nT; k++) { const t = (k + .5) / nT; striscia(M, base(t), giu, nor, lun(t) * (.62 + .22 * r()), .25, { n: 2, col: V.per([.022, .018, .015], .8 + r() * .6), vento: (r() - .5) * .12, torce: (r() - .5) * .15 * D }); }
  const nC = Math.round(L / (op.passo || .075)); for (let k = 0; k < nC; k++) { const tc = (k + .5 + (r() - .5) * .7) / nC, lc = lun(tc) * ciuffo(tc), c1 = SOTTO[r() * SOTTO.length | 0], c2 = T[r() * T.length | 0];
    for (let i = 0; i < 5; i++) { const su = i > 2, dx = ((i % 3) - 1) * .036 * (su ? .8 : 1.2) + (r() - .5) * .03, t = lim(tc + dx / L, .003, .997), l = lc * (su ? .42 + .34 * r() : .72 + .46 * r()); striscia(M, piu(base(t), nor, (su ? .034 + .012 * r() : .008 + .009 * i) * D), giu, nor, l, su ? .034 + .030 * r() : .044 + .040 * r(), { n: 3, col: V.per(su ? c2 : c1, .7 + .7 * r()), curva: (su ? .06 + .10 * r() : .02 + .05 * r()) * D, vento: -dx * verso * .9 / l + (r() - .5) * .10, torce: (r() - .5) * 1.0 * D, punta: .45 + .45 * r() }); } }
  const nF = Math.round(L * (op.funi ?? 8)); for (let k = 0; k < nF; k++) { const t = (k + r()) / nF, a = piu(base(t), nor, .046 * D), l = lun(t) * ciuffo(t) * (.7 + .6 * r()), g = V.n([(r() - .5) * .12 * Math.abs(nor[2]), -1, (r() - .5) * .12 * Math.abs(nor[0])]); fune(M, [a, piu(piu(a, g, l * .5), nor, .022 * r() * D), piu(a, g, l)], .010 + r() * .010, [[.16, .11, .062], [.21, .15, .085], [.10, .058, .030]][r() * 3 | 0], { passi: 3, lati: 3, sfila: true, n: 1 }); }
  M.ferro(.65, [.15, .14, .13]); const nK = Math.round(L * (op.catene ?? 2.1)); for (let k = 0; k < nK; k++) { const t = (k + r()) / nK, a = piu(base(t), nor, .052 * D * D); catenella(M, [a, piu(a, [(r() - .5) * .08 * Math.abs(nor[2]), -1, (r() - .5) * .08 * Math.abs(nor[0])], lun(t) * (.75 + .45 * r()))], .015, op.maglia || .15, { piatta: true, n: 1 }); }
}

/** Zanna: binario, raggio alla base r0, schegge [{ t, d verso in cui guarda, dt, da, h }]. Rende: b binario, P(t, a, alza) punto sulla superficie, F(t, a, alza) lo stesso sulle facce piane disegnate, ang(t, d) l'angolo che guarda verso d. */
export function zanna(M, punti, r0, op = {}) {
  const b = binario(punti, 8), tab = op.forma || [[0, 1], [.12, 1.04], [.30, 1.0], [.50, .92], [.68, .79], [.82, .62], [.92, .42], [.975, .22], [1, .03]], k = op.k || 0, seg = op.seg || 16, nj = op.passi || 54, fin = op.fine || 1, G = 6.28318;
  const ang = (t, d) => { const q = b(t); return Math.atan2(V.p(d, q.v), V.p(d, q.u)); }, S = (op.schegge || []).map(c => ({ ...c, a: ang(c.t, c.d) }));
  const da = (a, c) => { const q = (a - c) / G; return (q - Math.round(q)) * G; }, botta = (t, a) => { let s = 0; for (const c of S) if (Math.abs(t - c.t) < c.dt) { const q = ((t - c.t) / c.dt) ** 2 + (da(a, c.a) / c.da) ** 2; if (q < 1) s = Math.max(s, c.h * Math.sqrt(1 - q)); } return s; }, nodi = [];
  // solchi lungo la zanna che girano appena, anelli di crescita, gobbe
  const R = (t, a) => r0 * curvaPunti(tab, t) * (1 + .022 * Math.sin(a * 5 + t * 7 + k) + .014 * Math.sin(t * 61 + 1.3 * Math.sin(a * 2 + k)) + .06 * rum(t * 9 + k * 3, a * .8)) - botta(t, a);
  const P = (t, a, alza = 0) => { const q = b(t), r = R(t, a) + alza; return piu(piu(q.c, q.u, Math.cos(a) * r), q.v, Math.sin(a) * r * .93); }, fp = faccette((s, t) => P(t * fin, s * G), seg, nj, nodi), F = (t, a, alza = 0) => { const s = a / G - Math.floor(a / G), p = fp(s, t / fin); return piu(p, V.n(V.sub(p, b(t).c)), alza); };
  const RAD = [.15, .088, .044], AV = [.50, .405, .265], CH = [.62, .545, .42], FR = [.68, .61, .49], SP = [.13, .080, .044];
  const col = (t, a) => { const v = .5 + .5 * Math.sin(a * 5 + t * 7 + k), n1 = rum(t * 7 + k, a * .9), n2 = rum(t * 27 - k, a * 2.1), q = botta(t, a) / .03; let c = V.mix(RAD, AV, lim((t + .10 * n1) * 3.6 - .15, 0, 1)); c = V.mix(c, CH, lim((t - .5) * 1.7, 0, .85)); c = V.mix(c, SP, lim(.10 + .55 * n2 + .45 * n1 - .30 * v, 0, .62)); return V.mix(V.per(c, .80 + .28 * v), FR, lim(q, 0, .8)); };
  const orlo = i => fin - (fin < 1 ? (.030 * Math.abs(Math.sin((i % seg) * 1.3 + 1)) + .016 * Math.cos((i % seg) / seg * G)) : 0); M.osso(AV, .48); M.griglia((i, j) => { const p = nodi[i * (nj + 1) + j] ??= P(j / nj * fin, i / seg * G); return j === nj && fin < 1 ? P(orlo(i), i / seg * G) : p; }, seg, nj, { chiusa: true, colore: (i, j) => col(j / nj * fin, (i % seg) / seg * G) });
  if (fin < 1) { const q = b(fin); M.osso(FR, .7); const c = M.vert(piu(q.c, q.d, -.26), q.d), id = [...Array(seg + 1)].map((_, i) => M.vert(P(orlo(i), (i % seg) / seg * G), q.d)); for (let i = 0; i < seg; i++) V.p(V.x(V.sub(P(fin, i / seg * G), q.c), V.sub(P(fin, (i + 1) / seg * G), q.c)), q.d) > 0 ? M.tri(c, id[i], id[i + 1]) : M.tri(c, id[i + 1], id[i]); }
  return { b, P, F, R, ang, seg, nj, fin };
}
/** Crepa lungo la zanna da t0 a t1, dalla parte che guarda verso d, larga w nel mezzo: scura in fondo, si perde alle punte. Passa per gli anelli di vertici, così non affonda negli spigoli. */
export function crepa(M, Z, t0, t1, d, w, seme = 0) {
  const p = Z.fin / Z.nj, j0 = Math.round(t0 / p), n = Math.max(3, Math.round(t1 / p) - j0), A = [], B = [], N = [], C = [], a0 = Z.ang((t0 + t1) / 2, d); M.mat([.05, .03, .018], .95, 0, 0, TIPO.GOMMA);
  for (let i = 0; i <= n; i++) { const s = i / n, t = (j0 + i) * p, a = a0 + .34 * rum(s * 3.1 + seme, seme * 1.7) + .06 * Math.sin(i * 2.4 + seme), h = w * Math.sin(.12 + s * 2.9) * (.75 + .5 * Math.abs(Math.sin(i * 1.9 + seme))) / Z.R(t, a); A.push(Z.F(t, a - h, .003)); B.push(Z.F(t, a + h, .003)); N.push(V.n(V.sub(A[i], Z.b(t).c))); C.push(V.mix([.20, .135, .08], [.045, .027, .016], Math.sin(s * 3.14))); }
  for (let i = 0; i < n; i++) { M.col = C[i]; nastro(M, [A[i], A[i + 1]], [B[i], B[i + 1]], [N[i], N[i + 1]]); }
}
/** Fascia di ferro stretta attorno alla zanna, con le orecchie e i bulloni dalla parte che guarda verso d */
export function fascia(M, Z, t, largo, d, sp = .022, seg = 14) {
  const a = Z.ang(t, d), dt = largo / 2 / Z.b.l, pr = [[-1, 0], [-1, 1], [1, 1], [1, 0]]; M.griglia((i, j) => Z.P(t + pr[j][0] * dt, i / seg * 6.28318, pr[j][1] * sp + .002), seg, 3, { chiusa: true });
  const q = Z.b(t), n = V.n(V.sub(Z.P(t, a, .1), Z.P(t, a))), z = V.n(V.x(q.d, n)); for (const g of [-1, 1]) { const o = piu(Z.P(t, a, sp + .035), z, g * .030); trave(M, [piu(o, q.d, -largo * .5), piu(o, q.d, largo * .5)], n, .11, .026, .006); }
  for (const g of largo > .13 ? [-.27, .27] : [0]) { const o = piu(Z.P(t, a, sp + .055), q.d, g * largo); M.tubo([piu(o, z, -.07), piu(o, z, .07)], .014, 5); }
}

// ---- lettere a stampino: ogni tratto è un quadrilatero in una cella 1 x 1
const B = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]], SU = [[0, .79], [1, .79], [.86, 1], [.14, 1]], GIU = [[.14, 0], [.86, 0], [1, .21], [0, .21]];
const LET = {
  M: [B(0, 0, .21, 1), B(.79, 0, 1, 1), [[.23, .70], [.485, .30], [.485, .64], [.23, 1]], [[.77, .70], [.77, 1], [.515, .64], [.515, .30]]], A: [[[0, 0], [.22, 0], [.42, 1], [.27, 1]], [[.78, 0], [1, 0], [.73, 1], [.58, 1]], B(.44, .82, .56, 1), [[.27, .20], [.73, .20], [.69, .38], [.31, .38]]],
  U: [B(0, .25, .21, 1), B(.79, .25, 1, 1), GIU], T: [B(0, .79, 1, 1), B(.38, 0, .62, .75)], C: [SU, B(0, .25, .21, .75), GIU], V: [[[.37, 0], [.49, 0], [.23, 1], [0, 1]], [[.51, 0], [.63, 0], [1, 1], [.77, 1]]], N: [B(0, 0, .21, 1), B(.79, 0, 1, 1), [[.23, .66], [.77, .04], [.77, .36], [.23, .98]]],
  O: [SU, GIU, B(0, .25, .21, .75), B(.79, .25, 1, .75)], 9: [SU, B(0, .55, .21, .75), B(.79, .25, 1, .75), B(.24, .42, .76, .58), GIU], 7: [B(0, .79, 1, 1), [[.22, 0], [.46, 0], [1, .75], [.75, .75]]], 4: [B(0, .24, 1, .42), B(.64, 0, .85, .21), B(.64, .45, .85, 1), [[0, .45], [.22, .45], [.60, 1], [.38, 1]]], 0: [SU, GIU, B(0, .25, .21, .75), B(.79, .25, 1, .75)], E: [B(0, 0, .21, 1), B(.24, .79, 1, 1), B(.24, .41, .82, .59), B(.24, 0, 1, .21)], '.': [B(.3, 0, .6, .22)], ' ': [],
};
/** Lettere dipinte: S(x, y) porta i metri della scritta (x verso destra, y in su) sulla lamiera. w e h misure di una lettera, passo distanza fra le lettere */
export function scritta(M, testo, S, w, h, passo, via, op = {}) { [...testo].forEach((c, k) => { for (const q of LET[c] || []) lastra(M, (s, t) => { const x = mix(mix(q[0][0], q[1][0], s), mix(q[3][0], q[2][0], s), t), y = mix(mix(q[0][1], q[1][1], s), mix(q[3][1], q[2][1], s), t); return S(k * passo + x * w + y * h * (op.pende || 0), y * h + (op.balla || 0) * Math.sin(k * 2.3 + x)); }, 2, op.fitta || 2, { via }); }); }

/** Fanale tondo leggero: c centro, d direzione, r raggio. op: guscio colore, sbarre, staffa punto di attacco, stop = luce rossa di dietro */
export function fanale(M, c, d, r, op = {}) {
  const n = V.n(d), em = M.mm, ec = M.col, g = op.seg || 14; if (op.staffa) { M.ferro(.6); M.tubo([piu(c, n, -r * .5), op.staffa], r * .15, 6); }
  M.vernice(op.guscio || [.20, .19, .17], .6, .5); M.tornio([[.0003, -r], [r * .62, -r * .86], [r * .98, -r * .25], [r * 1.02, 0]], g, c, n); M.ferro(.45, [.30, .28, .26]); M.tornio([[r * 1.02, -r * .12], [r * 1.17, -r * .05], [r * 1.17, r * .14], [r * .95, r * .10]], g, c, n);
  if (op.stop) M.mat([.20, .008, .006], .2, .1, 0, TIPO.STOP); else M.mat([.36, .35, .31], .10, .55, 0, TIPO.FARO); M.tornio([[r * .97, r * .04], [r * .62, r * .20], [.0003, r * .27]], g, c, n);
  if (op.sbarre) { const R = versoY(n); M.ferro(.6, [.11, .10, .095]); for (const k of [-.38, .38]) for (const q of [0, 1]) M.tubo([[-1.1, .1], [0, .36], [1.1, .1]].map(([u, h]) => V.add(c, R(q ? [u * r, h * r, k * r] : [k * r, h * r, u * r]))), r * .045, 4); } M.mm = em; M.col = ec;
}

// ---- rottami per il carico, tutti attorno all'origine
/** Bidone economico con le nervature, sdraiato lungo Y */
export function bidoneR(M, r, l, col, rug = .6) { const h = l / 2; M.vernice(col, rug, .5); M.tornio([[.0003, -h + .02], [r * .93, -h + .02], [r, -h], [r, -h * .36], [r * 1.05, -h * .30], [r, -h * .24], [r, h * .24], [r * 1.05, h * .30], [r, h * .36], [r, h], [r * .93, h - .02], [.0003, h - .02]], 10, [0, 0, 0], [0, 1, 0]); }
/** Copertone vecchio, asse Y */
export function copertone(M, r, l) { const q = r * .36; M.gomma(.035, .9); M.tornio([[r - q, l * .30], [r - q * .9, l * .48], [r - q * .3, l * .52], [r, l * .32], [r, -l * .32], [r - q * .3, -l * .52], [r - q * .9, -l * .48], [r - q, -l * .30]].reverse(), 16, [0, 0, 0], [0, 1, 0]); M.gomma(.014, 1); M.tornio([[r - q * .55, -l * .3], [r - q * .55, l * .3]].reverse().map(([a, b]) => [a, b]), 12, [0, 0, 0], [0, 1, 0]); }
/** Ruota dentata, asse Y: n denti, r raggio, sp spessore, con le razze */
export function ingranaggio(M, r, n, sp) {
  const c = [...Array(n * 4)].map((_, i) => { const a = (i + (i % 4 < 2 ? .15 : -.15)) / (n * 4) * 6.28318, q = i % 4 === 1 || i % 4 === 2 ? r : r * .86; return [Math.cos(a) * q, Math.sin(a) * q]; }), P = ([x, z], y) => [x, y, z], ri = r * .66;
  for (const g of [1, -1]) nastro(M, [...c, c[0]].map(p => P(p, g * sp / 2)), [...c, c[0]].map(p => { const l = Math.hypot(...p); return P([p[0] / l * ri, p[1] / l * ri], g * sp / 2); }), [...c, c[0]].map(() => [0, g, 0]));
  c.forEach((p, i) => { const q = c[(i + 1) % c.length]; M.poli([P(p, -sp / 2), P(q, -sp / 2), P(q, sp / 2), P(p, sp / 2)], [q[1] - p[1], 0, p[0] - q[0]]); }); M.tornio([[ri, sp / 2], [ri, -sp / 2]], 20, [0, 0, 0], [0, 1, 0]);
  M.tornio([[.0003, -sp * .8], [r * .22, -sp * .8], [r * .22, sp * .8], [.0003, sp * .8]], 12, [0, 0, 0], [0, 1, 0]); for (let k = 0; k < 5; k++) { const a = k * 1.2566; trave(M, [[Math.cos(a) * r * .18, 0, Math.sin(a) * r * .18], [Math.cos(a) * ri * 1.02, 0, Math.sin(a) * ri * 1.02]], [0, 1, 0], sp * .5, r * .13, .01, { tappi: false }); }
}
/** Utilitaria inventata, senza ruote e col tetto sfondato: guarda +Z, larga 1.5, lunga 2.9. I due lati sono fatti a mano perché M.due dentro M.con specchia sull'asse del mezzo, non su quello del pezzo. */
export function carcassa(M, col) {
  const NERO = [.016, .015, .014], sm3 = (x, a, b) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, cima = z => curvaPunti([[-1.5, .90], [-1.1, 1.08], [-.35, 1.12], [.04, .98], [.36, .79], [.95, .73], [1.25, .66], [1.40, .50]], z) - .17 * gobba(z, -.75, .5), lar = z => .75 - .16 * sm3(z, 1.0, 1.42) - .07 * sm3(-z, 1.2, 1.5);
  const S = (z, a, h = 0) => { const s = Math.max(0, Math.sin(a)), c = Math.cos(a), y = .20 + (cima(z) + h - .20) * s ** .55, x = (lar(z) + h) * Math.sign(c) * Math.abs(c) ** .42 * (1 - .20 * sm3(y, .76, 1.15)); return [x + .03 * botte(z * 2, y * 2, 4), y + (s > .8 ? .03 * botte(x * 3, z * 3, 6) : 0), z]; }, G = Math.PI, lato = (s, a) => s > 0 ? a : G - a;
  M.vernice(col, .56, .45); M.griglia((i, j) => S(mix(1.40, -1.5, i / 13), j / 12 * G), 13, 12); lastra(M, (s, t) => piu(V.mix(S(-1.5, s * G), [0, .55, -1.5], t), [0, 0, -1], .07 * Math.sin(t * 1.5708)), 8, 2, { via: [0, 0, -1] });
  M.vernice(NERO, .15, .9); lastra(M, (s, t) => S(mix(.33, .06, s), mix(.70, G - .70, t), .010), 2, 5, { via: [0, 1, .5] }); lastra(M, (s, t) => S(mix(-1.34, -1.12, s), mix(.8, G - .8, t), .010), 1, 4, { via: [0, 1, -.5] });
  for (const s of [1, -1]) { M.vernice(NERO, .15, .9); for (const [a, b] of [[-.08, -.60], [-.70, -1.18]]) lastra(M, (u, v) => S(mix(a, b, u), lato(s, mix(.46, .76, v)), .010), 2, 2, { via: [s, .3, 0] }); M.gomma(.012, 1); for (const z of [.84, -.95]) { const Q = (z, y) => { const q = lim((y - .20) / (cima(z) - .20), 0, 1) ** 1.82; return [s * (lar(z) * (1 - q * q) ** .21 * (1 - .20 * sm3(y, .76, 1.15)) + .03 * s * botte(z * 2, y * 2, 4) + .012), y, z]; }; M.poli([...Array(9)].map((_, k) => Q(z + .33 * Math.cos(k * .3927), .20 + .36 * Math.sin(k * .3927))), [s, .1, 0]); } fanale(M, [.50 * s, .50, 1.38], [.1 * s, .05, 1], .085, { seg: 9, guscio: col }); }
  M.vernice(NERO, .3, .9); M.poli([[-.58, .20, 1.405], [.58, .20, 1.405], [.60, .36, 1.41], [.50, .48, 1.405], [-.50, .48, 1.405], [-.60, .36, 1.41]], [0, 0, 1]); M.cromo(.6); M.tubo(morbida([[-.76, .26, 1.18], [-.62, .25, 1.46], [.1, .24, 1.52], [.62, .27, 1.45], [.76, .34, 1.15]], 2), .045, 6);
}
/** Lavatrice: scatola ammaccata con l'oblò */
export function lavatrice(M) { M.vernice([.52, .50, .45], .45, .4); for (const [a, b] of [[[1, 0, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0]], [[0, 0, -1], [1, 0, 0]], [[0, 1, 0], [1, 0, 0]]]) { const w = V.x(a, b); lastra(M, (s, t) => piu(piu(V.per(a, .30 - .03 * Math.max(0, botte(s * 2, t * 2, a[0] * 3 + a[2] * 5 + 1)) - .012 * (2 * s - 1) ** 6 - .012 * (2 * t - 1) ** 6), b, (s - .5) * .60), w, (t - .5) * .60), 3, 3, { via: a }); } M.ferro(.4, [.35, .33, .31]); M.tornio([[.20, .29], [.20, .325], [.155, .325], [.15, .29]], 14, [0, -.02, 0], [0, 0, 1]); M.mat([.02, .022, .024], .15, .2, 0, TIPO.GOMMA); M.tornio([[.155, .30], [.08, .275], [.0003, .265]], 14, [0, -.02, 0], [0, 0, 1]); }
/** Lamiera accartocciata: largo x lungo, k cambia le pieghe */
export function straccio(M, a, b, k, n = 4, retro = true) { lastra(M, (s, t) => [(s - .5) * a, .22 * a * botte(s * 1.7 + k, t * 1.7, k) + .10 * a * Math.sin(s * 5 + k), (t - .5) * b], n, n, { via: [0, 1, 0], sp: retro ? .012 : 0, bordi: '' }); }
