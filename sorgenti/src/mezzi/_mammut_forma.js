// Attrezzi in più per il Mammut: colori bruciati, lamiere con lo spessore, travi, tazze della scavatrice, auto passate sotto la pressa, argano, rullo di tela, strisce di copertone.
// Il mezzo è enorme: con i pezzi comuni (bulloni da 60 triangoli, maglie di catena da 100) i 45.000 triangoli finirebbero subito, questi costano un terzo.
import { TIPO, V, lim, mix, sm, morbida, versoY } from '../attrezzi.js';
import { ritaglio } from '../grandi.js';
import { caso, rum } from '../rumore.js';

const TAU = 6.28318;
export const piu = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
/** Ammaccature larghe più piccole, da -1 a 1 circa. x e y in metri, k cambia il disegno. */
export const botte = (x, y, k = 0) => rum(x * .9 + k * 7.3, y * .9 - k * 3.1) * .75 + rum(x * 2.7 - k, y * 2.7 + k * 5.7) * .35;
/** Gobba morbida: 1 in c, 0 oltre la distanza l */
export const gobba = (x, c, l) => { const q = (x - c) / l; return Math.abs(q) >= 1 ? 0 : (1 - q * q) ** 2; };
// ------------------------------------------------------------------ colori: quasi uno solo. k li schiarisce o li scurisce, rug è la ruggine viva
/** Ferro nero di grasso e fuliggine */
export const grafite = (M, k = 1, rug = .18) => M.mat([.066 * k, .061 * k, .055 * k], .58, .55, rug, TIPO.FERRO);
/** Acciaio nudo, lavorato dalla sabbia */
export const sabbiato = (M, k = 1, rug = .16) => M.mat([.225 * k, .208 * k, .186 * k], .47, .8, rug, TIPO.FERRO);
/** Ruggine vecchia e scura */
export const scura = (M, k = 1, rug = .28) => M.mat([.112 * k, .070 * k, .047 * k], .80, .15, rug, TIPO.FERRO);
/** Acciaio tenuto lucido dal lavoro: denti, steli, mozzi */
export const lucido = (M, k = 1) => M.mat([.50 * k, .475 * k, .435 * k], .25, 1, .05, TIPO.FERRO);
/** Vernice bruciata dal sole e portata via dalla sabbia: di tutto quello che f disegna con la vernice resta solo qualche chiazza spenta, il resto è ferro scuro.
 *  op: resta 0..1 quanta se ne riconosce (.35), ruggine quanta di quella viva lascia (.45), seme, ferro colore di quello che c'è sotto */
export function bruciato(M, op, f) {
  const da = M.m.length; f(); const { p: P, c: C, m: Q } = M, resta = op.resta ?? .35, kr = op.ruggine ?? .30, s = op.seme ?? 0, F0 = op.ferro ?? [.078, .068, .058], F1 = [.108, .070, .048];
  for (let i = da; i < Q.length; i += 4) {
    if (Q[i + 3] !== TIPO.VERNICE) continue; const j = i / 4 * 3, x = P[j], y = P[j + 1], z = P[j + 2], n = rum(x * .9 + z * 1.15 + s * 3.7, y * 1.5 - x * .35 + s) * .85 + rum(z * 2.9 - x * 2.2 + s, y * 3.1 + x * .8 - s) * .45, w = sm(.30, .72, resta + n * .62), q = .5 + .5 * rum(z * 1.7 + s, x * 1.9 + y * 1.3), l = C[j] * .35 + C[j + 1] * .45 + C[j + 2] * .20;
    for (let k = 0; k < 3; k++) C[j + k] = mix(mix(F0[k], F1[k], q), mix(C[j + k], l * TINTA[k], .36) * .70, w); Q[i] = mix(.62, Q[i], w); Q[i + 2] *= kr;
  }
}
const TINTA = [1.10, 1, .86];
/** Spegne le plastiche ancora vivaci (frecce arancio, corrimani gialli) di quello che f disegna: quarant'anni di sole. Le vernici e le lampade accese non le tocca */
export function smorza(M, f) {
  const da = M.m.length; f(); const { c: C, m: Q } = M;
  for (let i = da; i < Q.length; i += 4) { const t = Q[i + 3], j = i / 4 * 3, a = Math.max(C[j], C[j + 1], C[j + 2]), b = Math.min(C[j], C[j + 1], C[j + 2]); if (t === TIPO.VERNICE || t === TIPO.FARO || a < .16 || (a - b) / a < .6) continue; const l = (C[j] + C[j + 1] + C[j + 2]) / 3 * .55; for (let k = 0; k < 3; k++) C[j + k] = mix(C[j + k] * .4, l * TINTA[k], .55); }
}
/** Sfuma quello che f disegna verso un colore: g(x, y, z) dice quanto (0..1). Fuliggine attorno agli scarichi, grasso, sabbia sugli spigoli davanti. op: ruv e met del materiale verso cui si va */
export function sfuma(M, g, col, op, f) {
  const da = M.m.length; f(); const { p: P, c: C, m: Q } = M, ruv = op.ruv ?? .95, met = op.met ?? 0;
  for (let i = da; i < Q.length; i += 4) { const t = Q[i + 3], j = i / 4 * 3, k = lim(g(P[j], P[j + 1], P[j + 2]), 0, 1); if (!k || t === TIPO.FARO || t === TIPO.STOP) continue; for (let q = 0; q < 3; q++) C[j + q] = mix(C[j + q], col[q], k); Q[i] = mix(Q[i], ruv, k); if (t === TIPO.FERRO) Q[i + 1] = mix(Q[i + 1], met, k); if (t < TIPO.GOMMA) Q[i + 2] *= 1 - k; }
}
export const FULIGGINE = [.016, .015, .014];
/** Esegue f e rimette il materiale com'era */
export const tieni = (M, f) => { const e = M.mm, c = M.col; f(); M.mm = e; M.col = c; };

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
/** Pezzo a tronco di piramide fra due quadrilateri A e B (stesso giro): denti, bielle, cunei. tappi: 'ab' quali estremità chiudere */
export function cuneo(M, A, B, tappi = 'ab') {
  const c = V.per([...A, ...B].reduce((s, p) => V.add(s, p), [0, 0, 0]), 1 / 8), f = q => { const m = V.per(q.reduce((s, p) => V.add(s, p), [0, 0, 0]), 1 / q.length); M.poli(q, V.sub(m, c)); };
  for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; f([A[k], A[j], B[j], B[k]]); } if (tappi.includes('a')) f(A); if (tappi.includes('b')) f(B);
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
  const tot = L[L.length - 1], f = t => { const s = lim(t, 0, 1) * tot; let k = L[k0 - 1] > s ? 1 : k0; while (k < C.length - 1 && L[k] < s) k++; k0 = k; const q = lim((s - L[k - 1]) / (L[k] - L[k - 1] || 1), 0, 1), a = A[k - 1], b = A[k]; return { c: V.mix(C[k - 1], C[k], q), d: V.n(V.mix(a.d, b.d, q)), u: V.n(V.mix(a.u, b.u, q)), v: V.n(V.mix(a.v, b.v, q)) }; };
  f.l = tot; return f;
}

/** Catena leggera: maglie a sei lati di tondino triangolare (36 triangoli l'una). r tondino, passo lunghezza della maglia. op.piatta: anelli di lamiera (12 triangoli), per le file di catene dei paraspruzzi */
const GIRO = [[0, 1], [-1, .5], [-1, -.5], [0, -1], [1, -.5], [1, .5]];
export function catenella(M, pt, r = .014, passo = r * 8, op = {}) {
  const b = binario(pt, op.n ?? 5), n = Math.max(1, Math.round(b.l / (passo * .74))), lt = op.lati || 3, w = passo * .29, h = passo * .5;
  for (let k = 0; k < n; k++) {
    const { c, d, u, v } = b((k + .5) / n), an = (k % 2) * 1.5708 + (op.giro || 0) + .35 * Math.sin(k * 2.7), e = V.add(V.per(u, Math.cos(an)), v, Math.sin(an)), z = V.x(e, d), o = M.p.length / 3;
    if (op.piatta) { for (const [x, y] of GIRO) { const q = piu(piu(c, e, x * w), d, y * h), ro = V.n(piu(V.per(e, x), d, y * .8)); for (const g of [1, -1]) M.vert(piu(q, ro, g * r), V.n(piu(z, ro, g * .8))); } for (let g = 0; g < 6; g++) { const g1 = (g + 1) % 6 * 2 + o, g0 = g * 2 + o; M.tri(g0, g1, g1 + 1); M.tri(g0, g1 + 1, g0 + 1); } continue; }
    for (const [x, y] of GIRO) { const q = piu(piu(c, e, x * w), d, y * h), ro = V.n(piu(V.per(e, x), d, y * .8)); for (let l = 0; l < lt; l++) { const a = l / lt * TAU, m = piu(V.per(ro, Math.cos(a)), z, Math.sin(a)); M.vert(piu(q, m, r), m); } }
    for (let g = 0; g < 6; g++) for (let l = 0; l < lt; l++) { const g1 = (g + 1) % 6, l1 = (l + 1) % lt; M.tri(o + g * lt + l, o + g1 * lt + l, o + g1 * lt + l1); M.tri(o + g * lt + l, o + g1 * lt + l1, o + g * lt + l1); }
  }
}

/** Fanale tondo leggero: c centro, d direzione, r raggio. op: guscio colore, sbarre, staffa punto di attacco, stop = luce rossa di dietro */
export function fanale(M, c, d, r, op = {}) {
  const n = V.n(d), em = M.mm, ec = M.col, g = op.seg || 14; if (op.staffa) { M.ferro(.6); M.tubo([piu(c, n, -r * .5), op.staffa], r * .15, 6); }
  M.vernice(op.guscio || [.20, .19, .17], .6, .5); M.tornio([[.0003, -r], [r * .62, -r * .86], [r * .98, -r * .25], [r * 1.02, 0]], g, c, n); M.ferro(.45, [.30, .28, .26]); M.tornio([[r * 1.02, -r * .12], [r * 1.17, -r * .05], [r * 1.17, r * .14], [r * .95, r * .10]], g, c, n);
  if (op.stop) M.mat([.20, .008, .006], .2, .1, 0, TIPO.STOP); else M.mat([.36, .35, .31], .10, .55, 0, TIPO.FARO); M.tornio([[r * .97, r * .04], [r * .62, r * .20], [.0003, r * .27]], g, c, n);
  if (op.sbarre) { const R = versoY(n); M.ferro(.6, [.11, .10, .095]); for (const k of [-.38, .38]) for (const q of [0, 1]) M.tubo([[-1.1, .1], [0, .36], [1.1, .1]].map(([u, h]) => V.add(c, R(q ? [u * r, h * r, k * r] : [k * r, h * r, u * r]))), r * .045, 4); } M.mm = em; M.col = ec;
}

// ------------------------------------------------------------------ vernice a mano: strisce di pericolo e il numero della flotta
/** Poligono a + b lungo le due direzioni di una superficie S(x, y) in metri, spezzato in n per seguirne le pieghe */
const dipinto = (M, S, q, via, n = 2) => lastra(M, (s, t) => S(mix(mix(q[0][0], q[1][0], s), mix(q[3][0], q[2][0], s), t), mix(mix(q[0][1], q[1][1], s), mix(q[3][1], q[2][1], s), t)), n, n, { via });
/** Strisce oblique su un rettangolo l x h: S(x, y) porta i metri sulla lamiera, passo da una striscia all'altra.
 *  op: pende di quanto si sposta la striscia dal basso in alto (h), righe in quante fasce si spezza per seguire la bombatura (1), salta(k) toglie quelle che la ruggine si è mangiata */
export function pericolo(M, S, l, h, passo, via, op = {}) {
  const pende = op.pende ?? h, w = passo * .5, m = op.righe ?? 1, taglia = (P, g, d) => { const o = []; P.forEach((a, i) => { const b = P[(i + 1) % P.length], u = a[0] * g - d, v = b[0] * g - d; if (u <= 0) o.push(a); if (u * v < 0) o.push([mix(a[0], b[0], u / (u - v)), mix(a[1], b[1], u / (u - v))]); }); return o; };
  for (let k = -Math.ceil(Math.abs(pende) / passo) - 1; k <= Math.ceil((l + Math.abs(pende)) / passo); k++) { if (op.salta && op.salta(k)) continue;
    for (let j = 0; j < m; j++) { const t0 = j / m, t1 = (j + 1) / m, x = k * passo, P = taglia(taglia([[x + pende * t0, t0 * h], [x + w + pende * t0, t0 * h], [x + w + pende * t1, t1 * h], [x + pende * t1, t1 * h]], 1, l), -1, 0); if (P.length > 2) M.poli(P.map(([u, v]) => S(u, v)), via); } }
}
/** Il 7 della flotta, largo w e alto h, dato con la mascherina di latta: S come sopra, dall'angolo in basso a sinistra per chi legge */
export function sette(M, S, w, h, via) { for (const q of [[[0, .78], [1, .78], [1, 1], [0, 1]], [[.20, 0], [.49, 0], [1, .785], [.71, .785]]]) dipinto(M, (x, y) => S(x * w, y * h), q, via, 4); }

// ------------------------------------------------------------------ il rullo di tela della destinazione
const RET = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]], SU = [[0, .79], [1, .79], [.86, 1], [.14, 1]], GIU = [[.14, 0], [.86, 0], [1, .21], [0, .21]];
const LETTERE = {
  A: [[[0, 0], [.22, 0], [.42, 1], [.27, 1]], [[.78, 0], [1, 0], [.73, 1], [.58, 1]], RET(.42, .82, .58, 1), [[.27, .20], [.73, .20], [.69, .38], [.31, .38]]], C: [SU, RET(0, .21, .21, .79), GIU], E: [RET(0, 0, .21, 1), RET(.21, .79, 1, 1), RET(.21, .41, .82, .59), RET(.21, 0, 1, .21)], I: [RET(.38, 0, .62, 1)],
  L: [RET(0, 0, .21, 1), RET(.21, 0, 1, .21)], N: [RET(0, 0, .21, 1), RET(.79, 0, 1, 1), [[.21, .66], [.79, 0], [.79, .34], [.21, 1]]], O: [SU, GIU, RET(0, .21, .21, .79), RET(.79, .21, 1, .79)], P: [RET(0, 0, .21, 1), RET(.21, .79, .84, 1), RET(.21, .40, .84, .60), [[.79, .46], [1, .54], [1, .86], [.79, .93]]],
};
/** Rullo della destinazione di un autobus: cassonetto di lamiera senza più il vetro, dentro la tela nera stinta tesa fra due rulli e la parola data con la mascherina, mezza cancellata dal sole. È rimasto incastrato: in basso spunta la testa della parola dopo.
 *  Guarda +Z, origine al centro. l e h misure della finestra; op: cella (grana del consumo in metri), via 0..1 quanta scritta manca, seme */
export function rulloTela(M, testo, l, h, op = {}) {
  const s = op.seme ?? 5, r = caso(s), a = l / 2, b = h / 2, T = (x, y, k = 0) => [x, y, .008 * Math.sin(x * 9 + s) + .012 * rum(x * 2.3 + s, y * 5) - .030 * Math.max(0, Math.abs(y) / b - .80) * 5 + k], Z = [0, 0, 1], pas = l * .94 / testo.length, w = pas * .74, hl = h * .60, y0 = -hl * .44, cel = op.cella ?? .045;
  tieni(M, () => {
    scura(M, .8, .35); M.scatola([0, 0, -.120], [a + .055, b + .055, .085], .014); grafite(M, 1.3, .4); for (const k of [1, -1]) { trave(M, [[-a - .055, k * (b + .028), -.010], [a + .055, k * (b + .028), -.010]], Z, .075, .052, .008); trave(M, [[k * (a + .028), -b, -.010], [k * (a + .028), b, -.010]], Z, .070, .052, .008, { tappi: false }); }
    // tela: nera in origine, adesso marrone di polvere, più chiara dove prende il sole
    M.stoffa([.050, .044, .037], .95); lastra(M, (u, v) => T(mix(-a, a, u), mix(-b, b, v)), op.fitta ?? 12, 6, { via: Z, colore: (u, v) => V.per([.062, .053, .043], .75 + .75 * Math.abs(rum(u * 5 + s, v * 2)) + .35 * v) });
    // le lettere a pezzetti: dove il rumore vince la vernice se n'è andata
    const pezzo = (Q, x0) => { const L = (p, q) => Math.hypot((p[0] - q[0]) * w, (p[1] - q[1]) * hl), n = Math.max(1, Math.round(Math.max(L(Q[0], Q[1]), L(Q[3], Q[2])) / cel)), m = Math.max(1, Math.round(Math.max(L(Q[0], Q[3]), L(Q[1], Q[2])) / cel)), P = (u, v) => { const c = [0, 1].map(i => mix(mix(Q[0][i], Q[1][i], u), mix(Q[3][i], Q[2][i], u), v)); return [x0 + c[0] * w, y0 + c[1] * hl]; };
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const c = P((i + .5) / n, (j + .5) / m), g = .5 + .75 * rum(c[0] * 4.1 + s * 3, c[1] * 9 + s) + .30 * (r() - .5) - (op.via ?? .35) - .30 * gobba(c[0], op.buio ?? .25, .42); if (g < 0) continue; M.stoffa(V.per([.46, .40, .29], .42 + .55 * lim(g * 1.6, 0, 1)), .95); M.poli([P(i / n, j / m), P((i + 1) / n, j / m), P((i + 1) / n, (j + 1) / m), P(i / n, (j + 1) / m)].map(p => T(p[0], p[1], .004)), Z); } };
    [...testo].forEach((c, k) => { for (const Q of LETTERE[c] || []) pezzo(Q, -l * .47 + k * pas + (pas - w) / 2); });
    for (let k = 0; k < 6; k++) { if (r() < .35) continue; const x = mix(-a * .8, a * .72, k / 5), g = .3 + .3 * r(); M.stoffa(V.per([.46, .40, .29], g), .95); M.poli([[x, -b + .004], [x + w * .8, -b + .004], [x + w * .7, -b + h * .055], [x + w * .1, -b + h * .055]].map(p => T(p[0], p[1], .005)), Z); }
    // una scheggia del vetro è ancora infilata nella cornice
    M.mat([.075, .090, .088], .08, .1, 0, TIPO.GOMMA); M.poli([[a, b, .004], [a - l * .10, b, .004], [a, b - h * .52, .004]], Z);
  });
}

// ------------------------------------------------------------------ meccanica
/** Manometro: ghiera d'ottone, quadrante crema, tacche, lancetta. c centro, n verso in cui guarda, r raggio, a angolo della lancetta */
export function manometro(M, c, n, r, a = .6) {
  n = V.n(n); const U = V.n(V.x(Math.abs(n[1]) > .95 ? [0, 0, -1] : [0, 1, 0], n)), W = V.x(n, U), P = (q, g, h) => piu(piu(piu(c, U, Math.cos(g) * q), W, Math.sin(g) * q), n, h);
  tieni(M, () => {
    M.mat([.30, .205, .085], .38, .9, .12, TIPO.FERRO); M.tornio([[r * .9, -r * .55], [r * 1.14, -r * .50], [r * 1.16, r * .10], [r * 1.02, r * .15], [r * .97, r * .02]], 12, c, n); M.mat([.46, .40, .29], .55, 0, 0, TIPO.GOMMA); M.poli(Array.from({ length: 12 }, (_, k) => P(r, k / 12 * TAU, r * .02)), n);
    M.mat([.03, .028, .026], .6, 0, 0, TIPO.GOMMA); for (let k = 0; k < 7; k++) { const g = -.78 + k * .785, e = .05; M.poli([P(r * .92, g - e, r * .035), P(r * .92, g + e, r * .035), P(r * .70, g + e * .8, r * .035), P(r * .70, g - e * .8, r * .035)], n); } M.poli([P(r * .80, a, r * .05), P(r * .16, a + 1.7, r * .05), P(r * .20, a + 3.14, r * .05), P(r * .16, a - 1.7, r * .05)], n);
  });
}
/** Corona dentata: centro c, asse, raggio r, n denti, larga w. Un anello, i denti uno per uno, cinque razze */
export function corona(M, c, asse, r, n, w) {
  const R = versoY(asse), P = (a, q, h) => V.add(c, R([Math.cos(a) * q, h, Math.sin(a) * q])), h = w / 2, dr = r * .11, ri = r * .74;
  M.tornio([[ri, -h], [r, -h], [r, h], [ri, h], [ri, -h]], n, c, asse); for (let k = 0; k < n; k++) { const a = (k + .5) / n * TAU, e = Math.PI / n * .52; const A = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => P(a + i * e, r - .002, j * h)), Q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => P(a + i * e * .55, r + dr, j * h * .94)); cuneo(M, A, Q, 'b'); }
  for (let k = 0; k < 5; k++) { const a = k * TAU / 5 + .3; trave(M, [P(a, r * .16, 0), P(a, ri * 1.02, 0)], R([0, 1, 0]), w * .55, r * .13, .006, { tappi: false }); } M.tornio([[.0003, -h * 1.3], [r * .20, -h * 1.3], [r * .20, h * 1.3], [.0003, h * 1.3]], 10, c, asse);
}
/** Argano del pozzo della miniera: due fianchi, tamburo con il cavo avvolto, corona e pignone, motore idraulico, leva del freno. Origine al centro della base, asse del tamburo lungo X, il cavo esce in alto verso -Z.
 *  w distanza fra i fianchi. Restituisce { cavo: punto da cui parte il cavo, asse: quota dell'asse } */
export function argano(M, w = .74) {
  const h = w / 2, Y = .60, r1 = .44, rc = .335, X = [1, 0, 0], giri = 10, seg = 11;
  tieni(M, () => {
    grafite(M, 1.1, .3); for (const s of [1, -1]) { trave(M, [[s * (h + .05), .045, -.56], [s * (h + .05), .045, .56]], X, .13, .09, .010); ritaglio(M, [[-.45, .08], [.45, .08], [.20, .70], [.10, .79], [-.10, .79], [-.20, .70]], .034, [s * (h + .03), 0, 0], [0, 0, 1], [0, 1, 0], { buchi: [[[-.20, .20], [.20, .20], [.11, .42], [-.11, .42]]] }); sabbiato(M, .9, .3); M.tornio([[.055, 0], [.105, 0], [.105, .06], [.085, .075], [.0003, .075]], 12, [s * (h + .045), Y, 0], [s, 0, 0]); for (const z of [-.40, .40]) dado(M, [s * (h + .05), .092, z], [0, 1, 0], .026); grafite(M, 1.1, .3); }
    for (const z of [-.47, .47]) trave(M, [[-h, .06, z], [h, .06, z]], [0, 0, 1], .10, .08, .010, { tappi: false });
    // tamburo: due flange e il cavo avvolto, giro per giro
    scura(M, 1.1, .3); for (const s of [1, -1]) { const x = s * (h - .055); M.tornio([[.0003, -.018], [r1, -.018], [r1, .018], [.0003, .018]], 18, [x, Y, 0], X); } const l = h - .075, pr = []; for (let k = 0; k <= giri * 2; k++) pr.push([rc + (k % 2 ? .015 : 0), mix(-l, l, k / giri / 2)]);
    M.mat([.150, .138, .120], .5, .8, .12, TIPO.FERRO); M.griglia((i, j) => { const a = -i / seg * TAU, [q, x] = pr[j]; return [x, Y + Math.cos(a) * q, Math.sin(a) * q]; }, seg, pr.length - 1, { chiusa: true, gira: true, colore: (i, j) => j % 2 ? [.205, .190, .165] : [.045, .041, .036] });
    // corona, pignone e motore: a sinistra, fuori dal fianco. L'albero del pignone passa davanti al tamburo
    grafite(M, 1.5, .22); corona(M, [h + .145, Y, 0], X, .385, 18, .075); lucido(M, .7); M.tornio([[.0003, -.055], [.080, -.055], [.080, .055], [.0003, .055]], 9, [h + .145, Y - .27, .395], X); sabbiato(M, .8); M.tubo([[-h - .06, Y - .27, .395], [h + .30, Y - .27, .395]], .026, 6);
    grafite(M, 1.2, .3); M.tornio([[.0003, .20], [.125, .20], [.125, .23], [.105, .24], [.105, .46], [.075, .48], [.0003, .48]], 12, [h, Y - .27, .395], X); trave(M, [[h + .30, .05, .395], [h + .30, Y - .37, .395]], [0, 0, 1], .16, .05, .008); for (const z of [-.04, .05]) cavo(M, [[h + .42, Y - .17, .395 + z], [h + .46, Y - .02, .42 + z], [h + .30, Y - .10, .60 + z], [h + .10, .10, .62 + z], [h + .04, .02, .60 + z]], .020, [.022, .021, .020], 2);
    // freno a nastro sulla flangia di destra, con la sua leva lucidata dalle mani
    M.gomma(.05, .9); M.tornio([[r1 + .003, -.026], [r1 + .016, -.026], [r1 + .016, .026], [r1 + .003, .026]], 18, [-h + .055, Y, 0], X); grafite(M, 1.2, .3); trave(M, [[-h - .11, .30, .34], [-h - .11, .72, .46], [-h - .11, 1.20, .52]], X, .020, .055, .005); lucido(M, .75); M.tubo([[-h - .11, 1.12, .51], [-h - .11, 1.32, .535]], .020, 6);
  });
  return { cavo: [0, Y + rc + .012, -.03], asse: Y };
}
/** Tanica da 20 litri, leggera: origine al centro della base, larga lungo X, alta .47. col vernice */
export function tanica(M, col, rug = .4) {
  tieni(M, () => { M.vernice(col, rug, .55); M.scatola([0, .205, 0], [.170, .205, .080], .030); for (const g of [1, -1]) for (const k of [1, -1]) M.poli([[-.12, .06], [-.095, .045], [.12, .34], [.095, .355]].map(([x, y]) => [x * k, y, g * .083]), [0, 0, g]); for (const x of [-.055, 0, .055]) trave(M, [[x, .405, 0], [x, .445, 0]], [0, 0, 1], .05, .010, .003, { tappi: false }); trave(M, [[-.085, .452, 0], [.085, .452, 0]], [0, 0, 1], .055, .016, .004); M.gomma(.035); M.tornio([[.030, 0], [.030, .035], [.0003, .038]], 8, [.125, .405, 0], [0, 1, 0]); });
}
/** Serbatoio dell'aria dei freni: cilindro coricato lungo l'asse, c centro, r raggio, l lunghezza, due fasce e il tappo di scarico */
export function bombolone(M, c, asse, r, l, seg = 12) {
  const h = l / 2; M.tornio([[.0003, -h], [r * .55, -h + r * .06], [r * .88, -h + r * .22], [r, -h + r * .5], [r, h - r * .5], [r * .88, h - r * .22], [r * .55, h - r * .06], [.0003, h]], seg, c, asse);
  tieni(M, () => { sabbiato(M, .8, .35); for (const k of [-.55, .55]) M.tornio([[r * 1.005, -.022], [r * 1.05, -.022], [r * 1.05, .022], [r * 1.005, .022]], seg, piu(c, asse, h * k), asse); });
}

// ------------------------------------------------------------------ tazza della scavatrice della cava
const TAZZA = [[0, 0], [.012, -.21], [.055, -.41], [.150, -.58], [.300, -.71], [.480, -.80], [.700, -.86], [.960, -.90]];
/** Una tazza della ruota della cava: guscio spesso, fianchi, labbro e denti. x di traverso, larga w; origine al centro del bordo alto di dietro, bocca verso +Z, labbro in basso.
 *  op: col vernice rimasta (senza: ferro scuro), denti quanti (4), manca: elenco dei denti persi, nuovo: numero del dente rifatto da poco, seme */
export function tazza(M, w, op = {}) {
  const h = w / 2, r = caso((op.seme ?? 1) * 71 + 3), g = r() * 9, n = TAZZA.length - 1, P = t => { const u = lim(t, -.01, 1.01) * n, i = lim(Math.floor(u), 0, n - 1), a = TAZZA[i], b = TAZZA[i + 1], k = u - i; return [mix(a[0], b[0], k), mix(a[1], b[1], k)]; }, guscio = (s, t, a = 0) => { const [z, y] = P(t), x = (s * 2 - 1) * (h - .03), d = .020 * botte(x * 1.6 + g, t * 2.4, op.seme ?? 1); return [x, y - a + d * .6, z - d]; }, fuori = (k = 1) => op.col ? M.vernice(op.col, .5, .55) : scura(M, .95 * k, .34);
  tieni(M, () => {
    // dentro il guscio è lucidato da anni di pietra, più in basso che in alto
    fuori(); lastra(M, guscio, 4, n, { via: [0, -.6, -1], sp: .045, dietro: () => sabbiato(M, .72, .22), bordi: '23' });
    // fianchi: piastre con lo spigolo davanti che va dal labbro al bordo alto, consumato fino al ferro
    const giro = [[-.035, .05], ...TAZZA.slice(1).map(([z, y], i) => [z - .030 * (1 - i / 7), y - .030]), [1.02, -.865], [.895, -.52], [.745, -.20], [.600, .05]]; fuori(.9); for (const s of [1, -1]) ritaglio(M, giro, .045, [s * (h - .022), 0, 0], [0, 0, 1], [0, 1, 0]);
    sabbiato(M, 1.5, .10); for (const s of [1, -1]) trave(M, [[s * (h - .022), .035, .605], [s * (h - .022), -.20, .752], [s * (h - .022), -.52, .902], [s * (h - .022), -.84, 1.022]], [1, 0, 0], .072, .050, .012);
    // orlo di dietro, traversa che tiene aperta la bocca, labbro
    fuori(1.1); trave(M, [[-h, .030, .02], [h, .030, .02]], [0, 0, 1], .13, .085, .016); grafite(M, 1.4, .3); M.tubo([[-h + .03, -.03, .56], [h - .03, -.03, .56]], .034, 7, { aperto: true });
    lucido(M, .86); trave(M, [[-h - .012, -.905, .985], [h + .012, -.905, .985]], [0, 0, 1], .185, .056, .014);
    // denti: portadente fuso e punta con la spina, inclinati come il fondo; le punte brillano perché lavorano ancora
    const m = op.denti ?? 4, d = V.n([0, -.10, 1]), su = V.n([0, 1, .10]), Q = (x, l, a, b, e = 0) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => piu(piu([x + i * a, -.905, .985], d, l), su, j * b + e)); for (let k = 0; k < m; k++) { const x = mix(-h + .115, h - .115, m > 1 ? k / (m - 1) : .5); grafite(M, 1.5, .25); cuneo(M, Q(x, -.02, .068, .062, .012), Q(x, .150, .052, .046, .008), 'b'); if ((op.manca || []).includes(k)) continue; lucido(M, op.nuovo === k ? 1.12 : .92); cuneo(M, Q(x, .115, .060, .052, .006), Q(x, .262 - (k * 7 % 3) * .016, .034, .010, -.012), 'ab'); }
    // costole dietro e orecchie forate con il perno
    fuori(1.1); for (const s of [1, -1]) { trave(M, [.02, .30, .58, .86].map(t => { const [z, y] = P(t); return [s * h * .52, y - .045 * sm(.2, .7, t) - .010, z - .050 * sm(.75, .1, t) - .012]; }), [1, 0, 0], .085, .062, .012, { dietro: [0, .5, 1] }); ritaglio(M, [[-.20, -.10], [-.12, -.20], [.02, -.24], [.02, .06], [-.10, .08], [-.20, .02]], .050, [s * h * .30, 0, 0], [0, 0, 1], [0, 1, 0]); }
    lucido(M, .7); M.tubo([[-h * .42, -.045, -.12], [h * .42, -.045, -.12]], .036, 8);
  });
}

// ------------------------------------------------------------------ relitti passati sotto la pressa
/** Deforma tutto quello che f disegna: F(x, y, z, o) scrive in o il punto spostato, le normali seguono da sole. Passa decine di migliaia di volte: per questo niente liste nuove */
export function deforma(M, F, f) {
  const t = M.tr, h = .004, u = [0, 0, 0], o = [0, 0, 0], a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0], P = p => { u[0] = p[0]; u[1] = p[1]; u[2] = p[2]; F(u[0], u[1], u[2], o); return [o[0], o[1], o[2]]; };
  const N = n => { F(u[0] + h, u[1], u[2], a); F(u[0], u[1] + h, u[2], b); F(u[0], u[1], u[2] + h, c); for (let k = 0; k < 3; k++) { a[k] -= o[k]; b[k] -= o[k]; c[k] -= o[k]; } const q = [0, 0, 0]; for (let k = 0; k < 3; k++) { const i = (k + 1) % 3, j = (k + 2) % 3; q[k] = n[0] * (b[i] * c[j] - b[j] * c[i]) + n[1] * (c[i] * a[j] - c[j] * a[i]) + n[2] * (a[i] * b[j] - a[j] * b[i]); } return V.n(q); };
  M.tr = t ? { p: p => t.p(P(p)), n: n => t.n(N(n)) } : { p: P, n: N }; f(); M.tr = t;
}
/** Come schiaccia la pressa: la scocca resta alta op.scocca volte com'era, il tetto (sopra op.cintura) molto meno, la lunghezza op.corta. Da dare a deforma. */
export const pressa = (seme, op = {}) => {
  const c = op.cintura ?? .82, a = op.scocca ?? .80, b = op.tetto ?? .36, l = op.corta ?? .90, k = op.pieghe ?? 1, s1 = seme * 3.7, s2 = seme * 1.9;
  return (x, y, z, o) => { const t = lim((y - .20) / .85, 0, 1), q = t * t * (3 - 2 * t), g = rum(z * 1.6 + seme, y * 2.1); o[0] = x * (1 + .04 * q) + .06 * k * g * q; o[1] = (y < c ? y * a : c * a + (y - c) * b) + k * q * (.20 * rum(x * .9 + s1, z * .8 - seme) + .035 * Math.sin(x * 6.1 + s2 + g * 2) * Math.sin(z * 5.3 - s1)); o[2] = z * l + .05 * k * q * Math.sin(x * 3.1 + y * 4.3 + s2); };
};
/** Lamiera accartocciata: largo x lungo, k cambia le pieghe */
export function straccio(M, a, b, k, n = 4, retro = true) { lastra(M, (s, t) => [(s - .5) * a, .22 * a * botte(s * 1.7 + k, t * 1.7, k) + .10 * a * Math.sin(s * 5 + k), (t - .5) * b], n, n, { via: [0, 1, 0], sp: retro ? .012 : 0, bordi: '' }); }

/** Rete da carico di corda: f(u, v) è la superficie su cui sta stesa, nu e nv quante maglie, w quanto è larga la corda. Nastri piatti, 2 triangoli a maglia */
export function reteCorda(M, f, nu, nv, w, col, k = 2) {
  tieni(M, () => { M.stoffa(col, .95); const e = .01, N = (u, v) => V.n(V.x(V.sub(f(u, v + e), f(u, v - e)), V.sub(f(u + e, v), f(u - e, v)))), riga = (g, n) => { const A = [], B = [], NN = []; for (let i = 0; i <= n; i++) { const [u, v] = g(i / n), [u1, v1] = g(i / n + e), n0 = N(u, v), c = f(u, v), d = V.n(V.sub(f(u1, v1), c)), l = V.n(V.x(d, n0)); A.push(piu(piu(c, l, w / 2), n0, .004)); B.push(piu(piu(c, l, -w / 2), n0, .004)); NN.push(n0); } nastro(M, A, B, NN); }; for (let i = 0; i <= nu; i++) riga(t => [i / nu, t], nv * k); for (let j = 0; j <= nv; j++) riga(t => [t, j / nv], nu * k); });
}
/** Cavo lungo: tubo liscio che passa per i punti, n tratti fra un punto e l'altro */
export const cavo = (M, pt, r, col = [.028, .027, .026], n = 2, lati = 5) => tieni(M, () => { M.mat(col, .6, 0, 0, TIPO.GOMMA); M.tubo(morbida(pt, n), r, lati, { aperto: true }); });

// ------------------------------------------------------------------ paraspruzzi
/** Fila di strisce tagliate da un battistrada d'autocarro, appese a una barra da a a b: fermano i sassi che le ruote tirano su. fuori: verso cui guardano, l: lunghezza (o funzione di t).
 *  op: passo larghezza di una striscia (.17), catene: ogni quante strisce c'è una catena, seme */
export function paraspruzzi(M, a, b, fuori, l, op = {}) {
  const r = caso((op.seme ?? 1) * 91 + 5), L = V.l(V.sub(b, a)), n = Math.max(1, Math.round(L / (op.passo ?? .17))), t = V.n(V.sub(b, a)), F = V.n(fuori), lun = typeof l === 'function' ? l : () => l, w = L / n * .46;
  tieni(M, () => {
    for (let k = 0; k < n; k++) {
      const c = V.mix(a, b, (k + .5) / n), h = lun((k + .5) / n) * (.90 + .16 * r()), g = (r() - .5) * .07, v = .05 + .05 * r(), tono = .042 + .022 * r(); if (op.manca && op.manca.includes(k)) continue;
      const S = (u, q, e = 0) => piu(piu(piu(c, t, u * w + g * q * q * h * .5), F, e + v * h * q * q * .6 + .012), [0, -1, 0], q * h);
      M.gomma(tono, .92); lastra(M, (s, q) => S(s * 2 - 1, q), 1, 3, { via: F, sp: .030, bordi: '013' });
      // battistrada: tasselli a tutta larghezza, consumati
      M.gomma(tono * 1.5, .95); const m = Math.max(3, Math.round(h / .115)); for (let i = 0; i < m; i++) { const q0 = (i + .18) / m, q1 = (i + .78) / m, st = (i % 2 ? .12 : -.12); M.poli([S(-.92, q0 + st * .1, .016), S(-.92, q1 + st * .1, .016), S(.92, q1 - st * .1, .016), S(.92, q0 - st * .1, .016)], F); }
    }
    scura(M, 1.1, .3); trave(M, [piu(a, F, .034), piu(b, F, .034)], [0, 1, 0], .085, .020, .005); for (let k = 0; k < n; k++) dado(M, piu(V.mix(a, b, (k + .5) / n), F, .044), F, .017);
    if (op.catene) { grafite(M, 1.7, .2); for (let k = 0; k <= n; k += op.catene) { const c = piu(V.mix(a, b, lim(k / n, .03, .97)), F, .055), h = lun(k / n) * (.92 + .2 * r()); catenella(M, [c, piu(piu(c, [0, -1, 0], h), F, .03)], .013, .115, { piatta: true, n: 1 }); } }
  });
}
