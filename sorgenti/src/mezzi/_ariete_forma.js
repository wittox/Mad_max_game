// Le forme di Ariete: la scocca da carro funebre, la testa forgiata, le corna a spirale, i parafanghi, e gli attrezzi per le lamiere spesse.
import { TIPO, V, lim, mix, sm, curvaPunti, morbida, versoY } from '../attrezzi.js';
import { caso, rum } from '../rumore.js';

export const GR = Math.PI / 180, tratti = n => Array.from({ length: n + 1 }, (_, i) => i / n);

// ------------------------------------------------------------------ attrezzi per le lamiere
/** Normale di una superficie f(s, t) con s e t da 0 a 1: guarda verso (d/ds) x (d/dt), g = -1 la volta. */
export const norm = (f, s, t, g = 1) => { const e = .005, a = V.sub(f(Math.min(1, s + e), t), f(Math.max(0, s - e), t)), b = V.sub(f(s, Math.min(1, t + e)), f(s, Math.max(0, t - e))); return V.per(V.n(V.x(a, b)), g); };
/** Dado saldato a sei lati (16 triangoli) o quadro come quelli dei carri (10): il bullone pronto ne ha sessanta. */
export function dado(M, p, n, r = .014, lati = 6) {
  const R = versoY(n), h = r * .8, w = 6.28318 / lati, P = (k, q, y) => V.add(p, R([Math.cos(k * w) * q, y, Math.sin(k * w) * q])), K = Array.from({ length: lati }, (_, k) => k);
  M.poli(K.map(k => P(k, r * .80, h)), R([0, 1, 0])); for (const k of K) M.poli([P(k, r, -.003), P(k + 1, r, -.003), P(k + 1, r * .80, h), P(k, r * .80, h)], R([Math.cos((k + .5) * w), .25, Math.sin((k + .5) * w)]));
}
/** Lamiera curva con spessore vero, bordo smussato e dadi. f(s, t) è la superficie d'appoggio, S e T il numero di tratti (o l'elenco dei valori), sp lo spessore.
 *  op: gira, alza (numero o funzione di s e t: quanto sta staccata), smusso, sotto (anche la faccia dietro), dadi [[s, t], ...], rd raggio dei dadi, quadri: dadi a quattro lati, filo: lo smusso è ferro nudo, consumato dagli urti, senza [lati senza bordo: 's0','s1','t0','t1'] */
export function lamiera(M, f, S, T, sp, op = {}) {
  if (!Array.isArray(S)) S = tratti(S); if (!Array.isArray(T)) T = tratti(T); const g = op.gira ? -1 : 1, al = typeof op.alza === 'function' ? op.alza : () => op.alza || 0, b = op.smusso ?? Math.min(.004, sp * .4), ni = S.length - 1, nj = T.length - 1;
  const N = S.map(s => T.map(t => norm(f, s, t, g))), P = S.map((s, i) => T.map((t, j) => V.add(f(s, t), N[i][j], al(s, t)))), dentro = (i, j) => { let d = [0, 0, 0]; for (const [q, i1, j1] of [[i === 0, 1, j], [i === ni, ni - 1, j], [j === 0, i, 1], [j === nj, i, nj - 1]]) if (q) d = V.add(d, V.n(V.sub(P[i1][j1], P[i][j]))); return d; };
  const Q = P.map((r, i) => r.map((p, j) => V.add(V.add(p, N[i][j], sp), dentro(i, j), b))), faccia = (A, k) => { const id = A.map((r, i) => r.map((p, j) => M.vert(p, V.per(N[i][j], k)))); for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const [a, b, c, d] = [id[i][j], id[i + 1][j], id[i + 1][j + 1], id[i][j + 1]]; if (k * g > 0) { M.tri(a, b, c); M.tri(a, c, d); } else { M.tri(a, c, b); M.tri(a, d, c); } } };
  faccia(Q, 1); if (op.sotto) faccia(P, -1);
  const giro = [], no = op.senza || []; for (let i = 0; i < ni; i++) { if (!no.includes('t0')) giro.push([i, 0, i + 1, 0]); if (!no.includes('t1')) giro.push([i, nj, i + 1, nj]); } for (let j = 0; j < nj; j++) { if (!no.includes('s0')) giro.push([0, j, 0, j + 1]); if (!no.includes('s1')) giro.push([ni, j, ni, j + 1]); }
  for (const [i, j, k, l] of giro) { const n0 = N[i][j], n1 = N[k][l], a = P[i][j], c = P[k][l], e = V.per(V.add(dentro(i, j), dentro(k, l)), -.5), a1 = V.add(a, n0, sp - b), c1 = V.add(c, n1, sp - b); M.poli([a, c, c1, a1], e); if (b > 0) { const em = M.mm, ec = M.col; if (op.filo) M.mat([.40, .385, .36], .36, .85, .22, TIPO.FERRO); M.poli([a1, c1, Q[k][l], Q[i][j]], V.add(V.n(e), n0)); M.mm = em; M.col = ec; } }
  if (op.dadi) { const em = M.mm, ec = M.col; op.ferro ? op.ferro() : M.ferro(.45, [.20, .19, .18]); for (const [s, t] of op.dadi) { const n = norm(f, s, t, g); dado(M, V.add(f(s, t), n, al(s, t) + sp), n, op.rd || .014, op.quadri ? 4 : 6); } M.mm = em; M.col = ec; }
}
/** Dadi lungo il bordo di una lamiera: ns per i lati t = 0 e 1, nt per i lati s = 0 e 1, m margine in frazione. */
export const orlo = (ns, nt, ms = .05, mt = .07) => { const o = []; for (let k = 0; k < ns; k++) { const s = mix(ms, 1 - ms, ns > 1 ? k / (ns - 1) : .5); o.push([s, mt], [s, 1 - mt]); } for (let k = 1; k <= nt; k++) { const t = mix(mt, 1 - mt, k / (nt + 1)); o.push([ms, t], [1 - ms, t]); } return o; };
/** Trave a sezione rettangolare lungo i punti (mezza larghezza w lungo X, mezza altezza h): longheroni, montanti, binari. */
export function trave(M, pt, w, h, op = {}) {
  const n = pt.length, A = pt.map((p, i) => { const t = V.n(V.sub(pt[Math.min(n - 1, i + 1)], pt[Math.max(0, i - 1)])), lat = V.n(op.lato ? V.sub(op.lato, V.per(t, V.p(op.lato, t))) : V.x([0, 1, 0], t)), su = V.x(t, lat); return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => V.add(V.add(p, lat, a * w), su, b * h)); });
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) { const q = [A[i][k], A[i][(k + 1) % 4], A[i + 1][(k + 1) % 4], A[i + 1][k]], c = V.per(V.add(pt[i], pt[i + 1]), .5), m = V.per(V.add(V.add(q[0], q[1]), V.add(q[2], q[3])), .25); M.poli(q, V.sub(m, c)); }
  M.poli(A[0], V.sub(pt[0], pt[1])); M.poli(A[n - 1], V.sub(pt[n - 1], pt[n - 2]));
}
/** Catena a maglie ovali, più leggera di quella pronta. */
export function catenella(M, pt, r = .009, passo = r * 7) {
  const m = morbida(pt, 9), L = [0]; for (let i = 1; i < m.length; i++) L.push(L[i - 1] + V.l(V.sub(m[i], m[i - 1]))); const n = Math.max(1, Math.round(L.at(-1) / (passo * .72))), a = s => { let k = 1; while (k < m.length - 1 && L[k] < s) k++; return V.mix(m[k - 1], m[k], lim((s - L[k - 1]) / (L[k] - L[k - 1] || 1), 0, 1)); };
  for (let k = 0; k < n; k++) { const s = (k + .5) / n * L.at(-1), p = a(s), R = versoY(V.sub(a(Math.min(L.at(-1), s + .01)), a(Math.max(0, s - .01)))), an = (k % 2 ? 1.5708 : 0) + .25 * Math.sin(k * 2.3), w = passo * .27, h = passo * .5 - w, c = []; for (let j = 0; j <= 6; j++) { const b = (j + .5) / 6 * 6.28318, x = Math.cos(b) * w, y = Math.sin(b) * w + Math.sign(Math.sin(b)) * h; c.push(V.add(p, R([x * Math.cos(an), y, x * Math.sin(an)]))); } M.tubo(c, r, 3, { aperto: true }); }
}

// ------------------------------------------------------------------ scocca: contorno in pianta alla cintura (B) e al tetto (T), dal centro del parabrezza al centro della coda
const contorno = K => { const L = [0]; for (let i = 1; i < K.length; i++) L.push(L[i - 1] + Math.hypot(K[i][0] - K[i - 1][0], K[i][1] - K[i - 1][1])); const X = K.map((p, i) => [L[i], p[0]]), Z = K.map((p, i) => [L[i], p[1]]); return u => { const i = lim(Math.floor(u), 0, K.length - 2), s = mix(L[i], L[i + 1], u - i); return [curvaPunti(X, s), curvaPunti(Z, s)]; }; };
export const CINT = 1.30, GRONDA = 1.875, UF = 10;
export const pB = contorno([[0, .90], [.40, .852], [.69, .725], [.80, .53], [.838, -.10], [.846, -.95], [.838, -1.80], [.80, -2.42], [.69, -2.715], [.40, -2.785], [0, -2.80]]);
export const pT = contorno([[0, .50], [.335, .468], [.565, .385], [.655, .235], [.69, -.20], [.696, -.95], [.688, -1.75], [.652, -2.30], [.56, -2.555], [.32, -2.615], [0, -2.625]]);
/** Vetri e montanti: u lungo il contorno (0 parabrezza, 3 montante davanti, 4.5 montante centrale, 7 angolo dietro, 10 coda), v da 0 (cintura) a 1 (gronda). */
export function serra(u, v) { const b = pB(u), t = pT(u), g = .020 * Math.sin(v * Math.PI), l = Math.hypot(b[0], b[1] + .9) || 1, k = u < 2.5 || u > 8 ? .4 : 1; return [mix(b[0], t[0], v) + g * k * b[0] / Math.max(.8, l), mix(CINT, GRONDA, v), mix(b[1], t[1], v) + (u < 2.5 ? g : u > 8 ? -g * .6 : 0)]; }
/** u del fianco a una certa z (fra il montante davanti e l'angolo dietro). */
export const uDi = (z, p = pB) => { let a = 2, b = 8.4; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (p(m)[1] > z) a = m; else b = m; } return (a + b) / 2; };
const tOff = [[.55, -.055], [.64, -.022], [.78, .012], [.95, .028], [1.10, .031], [1.22, .024], [1.275, .016], [1.30, 0]];
/** Lamiera bassa, sotto la cintura: stesso contorno, un po' panciuta e rientrante in basso. */
export function bassa(u, y) { const p = pB(u), q = pB(Math.max(0, u - .02)), r = pB(Math.min(UF, u + .02)), n = [-(r[1] - q[1]), r[0] - q[0]], l = Math.hypot(...n) || 1, o = curvaPunti(tOff, y) + .004 * rum(u * 3.1 + 7, y * 6); return [Math.max(0, p[0] + n[0] / l * o), y, p[1] + n[1] / l * o]; }
export const tettoY = z => curvaPunti([[-2.66, 1.95], [-2.2, 2.015], [-1.2, 2.045], [-.3, 2.04], [.2, 2.0], [.52, 1.945]], z);
/** Tetto: k da 0 (gronda) a 1 (mezzeria). */
export function tetto(u, k) { const a = pT(u), zs = lim(a[1], -2.30, .12), z = mix(a[1], zs, k * k * (3 - 2 * k)), x = a[0] * (1 - k), h = Math.pow(1 - Math.pow(1 - k, 2.3), .62); return [x, GRONDA + (tettoY(z) - GRONDA) * h + .006 * rum(x * 4 + 3, z * 3) * Math.min(1, k * 4), z]; }

// ------------------------------------------------------------------ cofano e parafanghi
export const ZA = 1.65, ZP = -1.60, RW = .50;
export const largC = z => curvaPunti([[.80, .665], [1.2, .60], [1.7, .52], [2.3, .43]], z);
export const cofY = (x, z) => { const w = largC(z), q = Math.min(1, Math.abs(x) / w); return curvaPunti([[.8, 1.322], [1.3, 1.325], [1.9, 1.315], [2.3, 1.30]], z) + .045 * (1 - q * q) - .05 * Math.max(0, q - .90) ** 2 * 60 + .005 * rum(x * 6, z * 5 + 9); };
/** Parafango: a = angolo attorno alla ruota (0 davanti, 90° in cima, 180° dietro), t = dal fianco della scocca (0) al labbro esterno (1). */
export function parafango(zc, a, t, xi) {
  const k = curvaPunti([[0, 1.17], [.25, 1.185], [.55, 1.14], [.80, 1.075], [.93, 1.0], [1, .945]], t), x = curvaPunti([[0, xi], [.25, mix(xi, 1.155, .32)], [.55, mix(xi, 1.155, .70)], [.80, 1.10], [.93, 1.148], [1, 1.155]], t), c = Math.cos(a), s = Math.sin(a), q = c < 0 ? 1 + .06 * -c * (1 - t) : 1;
  return [x + .008 * rum(a * 3 + zc, t * 3) * t, .62 + .62 * k * s + .010 * rum(a * 2.3 + zc * 3, t * 2.5) * (1 - t * .5), zc + .63 * k * q * c];
}

// ------------------------------------------------------------------ testa d'ariete: t lungo il profilo (0 nuca, .3 fronte, .8 muso, 1 mento), a = angolo dal centro (0) al lato (90°)
const prof = [[0, 1.325, 2.12], [.10, 1.425, 2.32], [.20, 1.45, 2.54], [.30, 1.395, 2.74], [.40, 1.27, 2.885], [.52, 1.09, 2.965], [.64, .915, 3.03], [.74, .785, 3.10], [.82, .69, 3.135], [.91, .58, 3.10], [1, .505, 2.97]], pY = prof.map(p => [p[0], p[1]]), pZ = prof.map(p => [p[0], p[2]]);
const tW = [[0, .40], [.12, .445], [.24, .465], [.36, .47], [.46, .455], [.55, .40], [.64, .325], [.73, .280], [.82, .290], [.91, .268], [1, .18]], tD = [[0, .28], [.12, .42], [.24, .52], [.36, .57], [.48, .58], [.60, .56], [.72, .52], [.84, .44], [1, .32]];
export const profilo = t => { const e = .01, a = Math.max(0, t - e), b = Math.min(1, t + e), dy = curvaPunti(pY, b) - curvaPunti(pY, a), dz = curvaPunti(pZ, b) - curvaPunti(pZ, a), l = Math.hypot(dy, dz) || 1; return { y: curvaPunti(pY, t), z: curvaPunti(pZ, t), ny: dz / l, nz: -dy / l }; };
/** Il cranio nudo: a in radianti, negativo a destra. */
export function testa(t, a, alza = 0) {
  const p = profilo(t), W = curvaPunti(tW, t), D = curvaPunti(tD, t), s = Math.sin(a), c = Math.max(0, Math.cos(a)), d = D * (1 - Math.pow(c, mix(.62, .80, sm(.4, .62, t)))), aa = Math.abs(a) / GR;
  const h = .024 * Math.exp(-((aa / 14) ** 2)) * sm(.40, .52, t) * sm(.80, .70, t) + .003 * rum(t * 14, a * 4 + 3) + alza;
  // dal naso in giù i fianchi vanno indietro paralleli: seguendo la normale si accavallerebbero
  const g = sm(.42, .72, t), gy = mix(p.ny, .10, g), gz = mix(p.nz, .995, g), l = Math.hypot(gy, gz);
  return [(W + h * .7) * s, p.y - gy / l * d + p.ny * h * c, p.z - gz / l * d + p.nz * h * c];
}

// ------------------------------------------------------------------ corna: spirale di un giro e mezzo, col piano girato di 32 gradi così il ricciolo si vede sia da davanti sia da dietro
// fi in gradi: 0 davanti, 90 in cima, 180 dietro, 270 sotto. rag = raggio della spirale, fuo = spostamento lungo l'asse del ricciolo
const CX = 1.31, CY = 1.51, CZ = 2.10, SB = .53, CB = .848, FI1 = 604, RADICE = .215;
const tR = [[20, .535], [60, .51], [90, .49], [180, .445], [270, .385], [360, .322], [450, .268], [540, .230], [575, .230], [604, .25]], tF = [[20, -.045], [60, 0], [90, .025], [180, .085], [270, .140], [360, .190], [450, .245], [540, .345], [575, .43], [604, .55]];
const giro = f => { const r = curvaPunti(tR, f), k = curvaPunti(tF, f), c = Math.cos(f * GR) * r; return [CX - SB * c + CB * k, CY + r * Math.sin(f * GR), CZ + CB * c + SB * k]; };
export const CORNO = (() => { const n = 240, pt = [[.26, 1.185, 2.36], [.40, 1.195, 2.44], [.58, 1.215, 2.495], [.77, 1.28, 2.515], [.93, 1.43, 2.515]]; for (let f = 22; f <= FI1; f += 14.55) pt.push(giro(f));
  const G = morbida(pt, 6), l0 = [0]; for (let i = 1; i < G.length; i++) l0.push(l0[i - 1] + V.l(V.sub(G[i], G[i - 1]))); const lun = l0.at(-1), C = [], R = []; let k = 1; for (let i = 0; i <= n; i++) { const l = i / n * lun; while (k < G.length - 1 && l0[k] < l) k++; C.push(V.mix(G[k - 1], G[k], lim((l - l0[k - 1]) / (l0[k] - l0[k - 1] || 1), 0, 1))); }
  const O = [CX, CY, CZ], T = i => V.n(V.sub(C[Math.min(n, i + 1)], C[Math.max(0, i - 1)])); for (let i = 0; i <= n; i++) { const t = T(i); let e = V.sub(C[i], O); e = V.n(V.sub(e, V.per(t, V.p(e, t)))); R.push(e); }
  const q = l => { const x = lim(l / lun, 0, 1) * n, i = Math.min(n - 1, Math.floor(x)); return [i, x - i]; };
  return { lun, lDi: f => { const g = giro(f); let b = 0, m = 1e9; for (let i = 0; i <= n; i++) { const d = V.l(V.sub(C[i], g)); if (d < m) { m = d; b = i; } } return b / n * lun; }, r: l => { const t = lim(l / lun, 0, 1); return RADICE * Math.pow(1 - t, .70) + .007; }, asse: l => { const [i, f] = q(l), t = V.n(V.mix(T(i), T(Math.min(n, i + 1)), f)); let u = V.mix(R[i], R[i + 1], f); u = V.n(V.sub(u, V.per(t, V.p(u, t)))); return { c: V.mix(C[i], C[i + 1], f), T: t, u, v: V.x(t, u) }; } }; })();
// sezione a triangolo arrotondato, come quella vera: faccia piatta davanti e spigolo (la carena) in fuori
export const SEZ = .62; const sez = q => 1 + .095 * Math.cos(3 * (q - SEZ)) + .018 * Math.cos(6 * (q - SEZ)) + .045 * Math.cos(2 * q), sez1 = q => -.285 * Math.sin(3 * (q - SEZ)) - .108 * Math.sin(6 * (q - SEZ)) - .09 * Math.sin(2 * q);
/** Punto sulla pelle del corno: l = metri dalla radice, q = angolo della sezione (0 = costa esterna), k = ingrossamento, d = spinta in fuori. */
export function pelle(l, q, k = 1, d = 0) { const { c, u, v } = CORNO.asse(l), r = CORNO.r(l) * sez(q) * k + d; return V.add(V.add(c, u, Math.cos(q) * r), v, Math.sin(q) * r * .92); }
/** Un corno intero: costole di crescita irregolari, col filo chiaro e il solco scuro, qualche solco più fondo (gli inverni), base sporca e punta liscia e bruna.
 *  Il filo di ogni costola ha due file di vertici con la normale piegata di qua e di là: così resta tagliente con pochi triangoli. */
export function corno(M, seme, chiaro, cambio) {
  const rd = caso(seme), fine = CORNO.lun, R = []; let l = .03, k = 0;
  while (l < fine * .91) { const r = CORNO.r(l), p = (.23 * r + .020) * (.52 + .96 * rd()), inv = k % 6 === 3, d = (.026 + .050 * rd()) * (inv ? 1.7 : 1) * sm(fine * .94, fine * .70, l), g = .55 + .15 * rd(); R.push([l, -d, 0, inv ? 0 : .10 + .25 * rd()], [l + p * g, d * .8, -.70, .75 + .35 * rd()], null, [l + p * g, d * .8, .95, .95]); l += p; k++; }
  R.push([l, -.01, 0, .5], [mix(l, fine, .5), -.03, 0, .6], [fine - .015, -.20, .4, .5], [fine, -.92, 2, .4]);
  const fila = (Q, N) => { let prima = null; for (const a of Q) { if (!a) { prima = null; continue; } const [l, d, inc, luce] = a, { c, T, u, v } = CORNO.asse(l), r0 = CORNO.r(l), t = l / fine, w = sm(0, .15, l) * sm(fine, fine * .8, l), id = [], ec = M.col, zona = .5 + .5 * rum(l * 1.9, seme);
    for (let i = 0; i <= N; i++) { const q = SEZ + (i % N) / N * 6.28318, cq = Math.cos(q), sq = Math.sin(q), am = .45 + .40 * (1 + cq) * .5 + .30 * Math.max(0, Math.cos(3 * (q - SEZ))), sch = inc ? Math.max(0, rum(q * 1.9 + seme, l * 11) - .30) * .16 * w : 0, z = r0 * sez(q) * (1 + d * am - sch), off = r0 * w * (.17 * Math.cos(3 * (q - SEZ)) + .10 * rum(cq * 1.3 + seme, sq * 1.3 + l * 1.4)), s0 = sez(q), s1 = sez1(q), n = V.n(V.add(V.add(V.per(u, s0 * cq + s1 * sq), v, (s0 * sq - s1 * cq) / .92), T, inc * am * (.55 + .45 * w)));
      const base = V.mix(V.mix([.30, .205, .115], V.mix(chiaro, [.36, .245, .135], zona * .55), sm(0, .10, t)), [.085, .056, .038], sm(.72, .96, t)), fibra = .92 + .30 * rum(q * 3.1 + seme, l * .9) - .12 * (1 - cq) * .5; M.col = V.per(V.mix([.095, .055, .028], base, lim(luce - sch * 2, 0, 1)), fibra); id.push(M.vert(V.add(V.add(V.add(c, T, off), u, cq * z), v, sq * z * .92), n)); }
    M.col = ec; if (prima) for (let i = 0; i < N; i++) { M.tri(prima[i], prima[i + 1], id[i + 1]); M.tri(prima[i], id[i + 1], id[i]); } prima = id; } };
  M.osso(chiaro, .55); const j = R.findIndex(a => a && a[0] >= cambio && a[2] === 0); fila(R.slice(0, j + 1), 15); fila(R.slice(j), 9);
}
