// Le forme di Ariete, il furgone portavalori: attrezzi per le lamiere spesse da blindato, usura, porta del caveau, sagoma della cabina e del cassone.
// Un blindato è fatto di lastre piane tagliate, saldate sugli spigoli e chiuse da file di rivetti: niente curve, solo smussi.
import { ShapeUtils, Vector2 } from 'three';
import { TIPO, V, lim, mix, sm, morbida, ruota, versoY } from '../attrezzi.js';
import { rum } from '../rumore.js';
import { Maglia } from '../recupero/carrozzeria.js';

export const tratti = n => Array.from({ length: n + 1 }, (_, i) => i / n);
const TAU = 6.28318, FILO = [.27, .258, .235];

// ------------------------------------------------------------------ attrezzi per le lamiere
/** Dado saldato a sei lati (16 triangoli) o quadro (10): il bullone pronto ne ha sessanta. */
export function dado(M, p, n, r = .014, lati = 6) {
  const R = versoY(n), h = r * .8, w = TAU / lati, P = (k, q, y) => V.add(p, R([Math.cos(k * w) * q, y, Math.sin(k * w) * q])), K = Array.from({ length: lati }, (_, k) => k);
  M.poli(K.map(k => P(k, r * .80, h)), R([0, 1, 0]));
  for (const k of K) M.poli([P(k, r, -.003), P(k + 1, r, -.003), P(k + 1, r * .80, h), P(k, r * .80, h)], R([Math.cos((k + .5) * w), .25, Math.sin((k + .5) * w)]));
}
/** Un rivetto ribattuto: cinque triangoli, sono le normali a farlo sembrare tondo. */
export function rivetto(M, p, nn, r = .0115, giro = 0) {
  const n = V.n(nn), R = versoY(n), c = M.vert(V.add(p, n, r * .62), n), g = [];
  for (let j = 0; j < 5; j++) { const w = (j + giro) / 5 * TAU, d = R([Math.cos(w), 0, Math.sin(w)]); g.push(M.vert(V.add(V.add(p, d, r), n, -.001), V.n(V.add(d, n, .45)))); }
  for (let j = 0; j < 5; j++) M.tri(c, g[(j + 1) % 5], g[j]);
}
/** Fila di rivetti da a a b, uno ogni "passo" metri. */
export function rivetti(M, a, b, nn, passo = .085, r = .0115, senzaUltimo = false) { const k = Math.max(1, Math.round(V.l(V.sub(b, a)) / passo)); for (let i = 0; i <= k - (senzaUltimo ? 1 : 0); i++) rivetto(M, V.mix(a, b, i / k), nn, r, i * .37); }
/** Contorno piano (verso antiorario) rientrato di s metri. */
export const rientra = (c, s) => c.map((p, i) => {
  const a = c[(i - 1 + c.length) % c.length], b = c[(i + 1) % c.length], e = V.n([p[0] - a[0], p[1] - a[1], 0]), f = V.n([b[0] - p[0], b[1] - p[1], 0]), m = V.n([-(e[1] + f[1]), e[0] + f[0], 0]), k = Math.min(3, 1 / Math.max(.33, m[0] * -e[1] + m[1] * e[0]));
  return [p[0] + m[0] * s * k, p[1] + m[1] * s * k];
});
const area = c => c.reduce((s, p, i) => { const q = c[(i + 1) % c.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), gira = (c, g) => (area(c) > 0) === g ? c : [...c].reverse();
/** Lastra piana spessa sp, appoggiata sul piano o + u*U + v*W e in fuori verso U x W. C contorno anche concavo.
 *  op: buchi, smusso (.35 sp), filo: lo smusso è ferro nudo consumato, sotto: anche la faccia dietro, riv: passo dei rivetti lungo il bordo, rr raggio, mg margine, mat: materiale dei rivetti */
export function lastra(M, C, sp, o, U, W, op = {}) {
  U = V.n(U); W = V.n(W); const N = V.n(V.x(U, W)), A = gira(C, true), B = (op.buchi || []).map(b => gira(b, false)), tutti = [A, ...B], s = op.smusso ?? Math.min(.006, sp * .4), P = (p, h) => V.add(V.add(V.add(o, U, p[0]), W, p[1]), N, h), v2 = c => c.map(p => new Vector2(p[0], p[1]));
  const T = ShapeUtils.triangulateShape(v2(A), B.map(v2)), D = tutti.map(c => rientra(c, s)), faccia = (K, h, g) => { const id = K.flat().map(p => M.vert(P(p, h), V.per(N, g))); for (const [a, b, c] of T) g > 0 ? M.tri(id[a], id[b], id[c]) : M.tri(id[a], id[c], id[b]); };
  faccia(D, sp, 1); if (op.sotto) faccia(tutti, 0, -1);
  tutti.forEach((c, k) => c.forEach((p, i) => { const j = (i + 1) % c.length, e = V.add(V.per(U, c[j][1] - p[1]), W, p[0] - c[j][0]); M.poli([P(p, 0), P(c[j], 0), P(c[j], sp - s), P(p, sp - s)], e);
    if (s > 0) { const em = M.mm, ec = M.col; if (op.filo !== false) M.mat(FILO, .36, .85, .30, TIPO.FERRO); M.poli([P(p, sp - s), P(c[j], sp - s), P(D[k][j], sp), P(D[k][i], sp)], V.add(V.n(e), N)); M.mm = em; M.col = ec; } }));
  if (op.riv) { const em = M.mm, ec = M.col; if (op.mat) op.mat(M); const q = rientra(A, op.mg ?? .030); q.forEach((p, i) => rivetti(M, P(p, sp), P(q[(i + 1) % q.length], sp), N, op.riv, op.rr, true)); M.mm = em; M.col = ec; }
}
/** Trave a sezione rettangolare lungo i punti (mezza larghezza w lungo X, mezza altezza h): longheroni, montanti, binari. */
export function trave(M, pt, w, h, op = {}) {
  const n = pt.length, A = pt.map((p, i) => { const t = V.n(V.sub(pt[Math.min(n - 1, i + 1)], pt[Math.max(0, i - 1)])), lat = V.n(op.lato ? V.sub(op.lato, V.per(t, V.p(op.lato, t))) : V.x([0, 1, 0], t)), su = V.x(t, lat); return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => V.add(V.add(p, lat, a * w), su, b * h)); });
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) { const q = [A[i][k], A[i][(k + 1) % 4], A[i + 1][(k + 1) % 4], A[i + 1][k]], c = V.per(V.add(pt[i], pt[i + 1]), .5), m = V.per(V.add(V.add(q[0], q[1]), V.add(q[2], q[3])), .25); M.poli(q, V.sub(m, c)); }
  if (op.tappi === false) return; M.poli(A[0], V.sub(pt[0], pt[1])); M.poli(A[n - 1], V.sub(pt[n - 1], pt[n - 2]));
}
/** Catena a maglie ovali, più leggera di quella pronta. */
export function catenella(M, pt, r = .009, passo = r * 7) {
  const m = morbida(pt, 9), L = [0]; for (let i = 1; i < m.length; i++) L.push(L[i - 1] + V.l(V.sub(m[i], m[i - 1]))); const n = Math.max(1, Math.round(L.at(-1) / (passo * .72))), a = s => { let k = 1; while (k < m.length - 1 && L[k] < s) k++; return V.mix(m[k - 1], m[k], lim((s - L[k - 1]) / (L[k] - L[k - 1] || 1), 0, 1)); };
  for (let k = 0; k < n; k++) { const s = (k + .5) / n * L.at(-1), p = a(s), R = versoY(V.sub(a(Math.min(L.at(-1), s + .01)), a(Math.max(0, s - .01)))), an = (k % 2 ? 1.5708 : 0) + .25 * Math.sin(k * 2.3), w = passo * .27, h = passo * .5 - w, c = []; for (let j = 0; j <= 6; j++) { const b = (j + .5) / 6 * TAU, x = Math.cos(b) * w, y = Math.sin(b) * w + Math.sign(Math.sin(b)) * h; c.push(V.add(p, R([x * Math.cos(an), y, x * Math.sin(an)]))); } M.tubo(c, r, 3, { aperto: true }); }
}
/** Cordone di saldatura grosso, da officina: tre lati, a gobbe. */
export function cordone(M, pt, r = .008) {
  const em = M.mm, ec = M.col, P = []; for (let i = 0; i < pt.length - 1; i++) { const n = Math.max(1, Math.round(V.l(V.sub(pt[i + 1], pt[i])) / .045)); for (let k = 0; k < n; k++) P.push(V.mix(pt[i], pt[i + 1], k / n)); } P.push(pt.at(-1));
  M.mat([.21, .19, .17], .5, .8, .45, TIPO.FERRO); M.tubo(P, t => r * (.78 + .42 * Math.abs(Math.sin(t * P.length * 2.4))), 4, { aperto: true }); M.mm = em; M.col = ec;
}
/** Segno di un proiettile sulla corazza: cratere scuro con il bordo lucido. */
export function colpo(M, p, n, r = .017) {
  const em = M.mm, ec = M.col, R = versoY(V.n(n)), q = (k, s, h) => V.add(p, R([Math.cos(k / 6 * TAU + p[0] * 9) * r * s * (1 + .22 * Math.sin(k * 2.7 + p[2] * 40)), h, Math.sin(k / 6 * TAU + p[0] * 9) * r * s * (1 + .22 * Math.sin(k * 2.7 + p[2] * 40))]));
  M.mat([.52, .50, .47], .30, .95, .10, TIPO.FERRO); for (let k = 0; k < 6; k++) M.poli([q(k, 1, .0015), q(k + 1, 1, .0015), q(k + 1, .52, .0045), q(k, .52, .0045)], n);
  M.mat([.022, .020, .018], .9, .2, .2, TIPO.FERRO); M.poli([0, 1, 2, 3, 4, 5].map(k => q(k, .53, .0042)), n); M.mm = em; M.col = ec;
}

// ------------------------------------------------------------------ usura: quasi un colore solo, e la vernice degli altri che sopravvive a chiazze
export const GRAFITE = [.040, .0375, .035], ACCIAIO = [.19, .18, .165];
/** Fa f e brucia la vernice di quello che ha disegnato: k (0..1) è quanta ne manca. Sotto resta la lamiera annerita, dove resiste è scura e sporca. */
export function brucia(M, k, f, seme = 1) {
  const a = M.p.length / 3; f(); const { p, c, m } = M;
  for (let i = a, j = a * 3, q = a * 4; i < p.length / 3; i++, j += 3, q += 4) {
    const t = m[q + 3], L = c[j] * .35 + c[j + 1] * .5 + c[j + 2] * .15; if (t > .6 && t < 1.1 || t === TIPO.CALDO || t > .1 && L < .22) continue;
    const u = p[j] * 1.7 + p[j + 2] * 2.3 + seme * 5.1, w = p[j + 1] * 2.9 + seme * 3.7, n = rum(u, w) + .45 * rum(u * 2.7, w * 2.7), viva = sm(-.10, .22, n - (k - .5) * 1.5), b = .82 + .45 * rum(u * 1.9 + 9, w * 1.6);
    for (let e = 0; e < 3; e++) c[j + e] = mix(GRAFITE[e] * (1.15 + .1 * (2 - e)) * b, mix(c[j + e], L, .28) * .58, viva); m[q + 2] = t < .1 ? Math.max(0, m[q + 2] - .24 + .05 * n) : m[q + 2] * .55;
  }
}
/** Ultima passata, su tutti i vertici: toni mai uguali, muso sabbiato fino al ferro, terra rossa della gola in basso, fuliggine dove soffiano gli scarichi. bocche: [punto, verso, lunghezza, raggio] */
export function usura(M, bocche) {
  const { p, n, c, m } = M;
  for (let i = 0, j = 0, q = 0; j < p.length; i++, j += 3, q += 4) {
    const t = m[q + 3]; if (t > .6 && t < 1.1) continue; const x = p[j], y = p[j + 1], z = p[j + 2], ferro = t < .3; let k = 1, met = 1;
    if (ferro) k += .24 * rum(x * 1.3 + z * 1.1, y * 1.7 - z * .4) + .10 * rum(z * 4.7 + x * 2, y * 5.1);
    const s = ferro && z > 1.5 ? sm(.30, .85, n[j + 2]) * sm(1.5, 2.3, z) * .5 : 0, r = y < 1 ? .42 * sm(.98, .42, y) * (.7 + .6 * rum(x * 2 + z * 1.7, y * 3)) : 0; let f = 0;
    for (const [o, d, l, g] of bocche) { const a = x - o[0], b = y - o[1], e = z - o[2], h = lim(a * d[0] + b * d[1] + e * d[2], 0, l), D = (a - d[0] * h) ** 2 + (b - d[1] * h) ** 2 + (e - d[2] * h) ** 2; if (D < g * g * 5) f = Math.max(f, Math.exp(-D / (g * g)) * (1 - .55 * h / l)); }
    for (let e = 0; e < 3; e++) { let u = c[j + e] * k; if (s) u = mix(u, ACCIAIO[e] * .95, s * (t < .1 ? 1 : .3)); if (r > 0) u = mix(u, [.150, .078, .045][e], r); c[j + e] = u * (1 - .84 * f); }
    if (r > 0) { met -= r; m[q] = mix(m[q], .95, r); } if (f > .02) { met -= f; m[q] = mix(m[q], .96, f); if (ferro) m[q + 2] *= 1 - f; } m[q + 1] *= Math.max(0, met);
  }
}

// ------------------------------------------------------------------ cabina: contorno alla cintura e alla gronda, dal centro del parabrezza (u = 0) allo spigolo davanti (1), allo spigolo del fianco (2), al montante dietro (3)
export const CINT = 1.36, ZC = -.60, XC = .895;
const BA = [[0, .80], [.70, .80], [XC, .585], [XC, ZC]], TA = [[0, .545], [.655, .545], [.785, .40], [.785, ZC]], YT = [1.87, 1.87, 1.81, 1.81], RA = [[0, .42], [.60, .42], [.655, .34], [.655, ZC]], YR = 1.955;
const lin = (K, u) => { const i = lim(Math.floor(u), 0, K.length - 2), f = u - i; return Array.isArray(K[0]) ? [mix(K[i][0], K[i + 1][0], f), mix(K[i][1], K[i + 1][1], f)] : mix(K[i], K[i + 1], f); };
/** Punto della cabina sopra la cintura: v 0 cintura, 1 gronda; d metri in fuori (negativo: dentro, nel vano del vetro). */
export function cab(u, v, d = 0) {
  const P = (a, b) => { const p = lin(BA, a), t = lin(TA, a); return [mix(p[0], t[0], b), mix(CINT, lin(YT, a), b), mix(p[1], t[1], b)]; }, p = P(u, v); if (!d) return p;
  const i = lim(Math.floor(u), 0, 2) + .5, n = V.n(V.x(V.sub(P(i, 1), P(i, 0)), V.sub(P(i + .4, .5), P(i - .4, .5)))); return V.add(p, n, -d);
}
/** Gronda (g = 0) e bordo piano del tetto (g = 1) della cabina. */
export const gronda = (u, g = 0) => { const p = lin(TA, u), q = lin(RA, u); return [mix(p[0], q[0], g), mix(lin(YT, u), YR, g), mix(p[1], q[1], g)]; };
/** Mezza larghezza della cabina sotto la cintura, alla profondità z. */
export const cintura = (u, y) => { const p = lin(BA, u); return [p[0], y, p[1]]; };

// ------------------------------------------------------------------ cassone: LA mezza larghezza, YB fondo, YS dove comincia lo smusso del tetto, ZD e ZR davanti e dietro, SM smusso degli spigoli in piedi
export const LA = 1.0, YB = .76, YS = 1.80, YTT = 2.05, XT = .82, ZD = -.60, ZR = -2.80, SM = .055;
/** Mezza sezione del cassone, dal fondo alla mezzeria del tetto, rientrata di d. */
export const sezione = d => [[LA - d, YB], [LA - d, YS - d * .3], [XT - d * .5, YTT - d], [0, YTT + .025 - d]];
/** Passaruota dietro: taglio a spigoli, come sui blindati veri. Punti [z, y]. */
export const ARCO = [[-.97, YB], [-1.16, 1.20], [-1.26, 1.285], [-1.94, 1.285], [-2.04, 1.20], [-2.23, YB]];
/** Bordo basso del fianco alla profondità z. */
export const bordo = z => { if (z > ARCO[0][0] || z < ARCO[5][0]) return YB; let i = 0; while (i < 4 && z < ARCO[i + 1][0]) i++; const [a, b] = [ARCO[i], ARCO[i + 1]]; return mix(a[1], b[1], (z - a[0]) / (b[0] - a[0])); };
/** Botte del fianco: quanto rientra la lamiera (metri). Pochi colpi larghi e bassi: è acciaio spesso. s = +1 fianco sinistro, -1 destro */
const BOTTE = [[1, -.86, 1.10, .20, .022], [1, -2.44, 1.52, .26, .020], [1, -1.62, 1.66, .22, .012], [-1, -1.05, 1.60, .24, .020], [-1, -2.10, 1.46, .20, .016], [-1, -.80, .96, .18, .024]];
export const botta = (z, y, s) => .005 * rum(z * 1.9 + s * 3, y * 2.3) + BOTTE.reduce((t, [g, a, b, r, p]) => g === s ? t + p * Math.exp(-(((z - a) / r) ** 2 + ((y - b) / r) ** 2)) : t, 0);

// ------------------------------------------------------------------ cofano: era quello del furgone, piatto e a spigoli
export const ZA = 1.65, ZP = -1.60, RW = .50, ZM = 2.36;
const LC = [[.74, .665], [1.2, .605], [1.65, .52], [ZM, .52]];
/** Mezza larghezza del vano motore: si stringe dove le ruote sterzano. */
export const largC = z => { let i = 0; while (i < 2 && z > LC[i + 1][0]) i++; const [a, b] = [LC[i], LC[i + 1]]; return mix(a[1], b[1], lim((z - a[0]) / (b[0] - a[0]), 0, 1)); };
/** Quota del cofano: piano in mezzo, con lo smusso ai lati e davanti. */
export const cofY = (x, z) => { const w = largC(z), f = Math.max(0, z - 2.16) / .20; return 1.345 - .010 * (z - .8) - .075 * lim((Math.abs(x) - (w - .11)) / .11, 0, 1) - .085 * f + .004 * rum(x * 5, z * 4); };

// ------------------------------------------------------------------ la porta tonda del caveau
/** Tubo pieno a spigoli da a a b: lati facce, tappo solo in b. */
export function barra(M, a, b, r, lati = 6, r1 = r, tappo = true) {
  const d = V.n(V.sub(b, a)), R = versoY(d), P = (c, k, q) => V.add(c, R([Math.cos(k / lati * TAU) * q, 0, Math.sin(k / lati * TAU) * q])), N = k => V.n(V.add(R([Math.cos(k / lati * TAU), 0, Math.sin(k / lati * TAU)]), d, (r - r1) / (V.l(V.sub(b, a)) || 1))), id = Array.from({ length: lati + 1 }, (_, k) => [M.vert(P(a, k, r), N(k)), M.vert(P(b, k, r1), N(k))]);
  for (let k = 0; k < lati; k++) { const [p, q] = id[k], [s, t] = id[k + 1]; M.tri(p, q, t); M.tri(p, t, s); } if (tappo) M.poli(Array.from({ length: lati }, (_, k) => P(b, k, r1)), d);
}
const Z = [0, 0, 1];
/** Quanti gradi sta ogni chiavistello: 14 tutt'attorno, meno i due dietro la cerniera. */
export const PERNI = Array.from({ length: 14 }, (_, k) => (k + .5) / 14 * TAU).filter(a => Math.cos(a) < .95);
/** Porta tonda di un caveau, raggio .75, faccia +Z, origine al centro. L'anello di fuori è acciaio, nel solco scorrono allo scoperto le aste unte dei chiavistelli, in mezzo c'è il disco lucido con il volante e la ghiera della combinazione. Cerniera dal lato +X.
 *  La combinazione non la sa più nessuno: la chiude una catena con il lucchetto. giro: angolo del volante */
export function portaTonda(M, giro = .94) {
  const G = new Maglia(M, 30), n = 44, liscio = (k, rug = .10, ruv = .32) => M.mat(k, ruv, .92, rug, TIPO.FERRO), scuro = (r = .4, k = 1) => M.ferro(r, V.per([.13, .124, .115], k), .5), unto = () => M.mat([.030, .025, .020], .24, .45, 0, TIPO.GOMMA);
  // le botte di chi ha provato ad aprirla: il bordo rientra
  const t = M.tr, botte = p => { const a = Math.atan2(p[1], p[0]), r = Math.hypot(p[0], p[1]), w = sm(.55, .75, r); let e = 0; for (const [c, l, f] of [[1.30, .22, .9], [3.55, .28, .6], [-1.05, .25, 1]]) { const d = Math.abs(((a - c) % TAU + TAU * 1.5) % TAU - TAU / 2); e += f * Math.exp(-((d / l) ** 2)); } return [p[0] * (1 - .030 * e * w), p[1] * (1 - .030 * e * w), p[2] - .030 * e * w]; }; M.tr = { p: p => t ? t.p(botte(p)) : botte(p), n: t ? t.n : (x => x) };
  liscio([.155, .147, .134], .16, .44); G.tornito([[.70, -.19], [.75, -.19], [.75, -.022], [.728, 0], [.668, 0], [.655, -.014]], n, [0, 0, 0], Z); M.vernice([.048, .058, .036], .12, .6); G.tornito([[.655, -.014], [.655, -.086], [.520, -.086]], n, [0, 0, 0], Z); liscio([.15, .142, .13], .14, .40); G.tornito([[.520, -.086], [.520, .020], [.500, .040], [.404, .040]], n, [0, 0, 0], Z); liscio([.33, .315, .29], .05, .30); G.tornito([[.404, .040], [.396, .060], [.376, .068], [.058, .068]], n, [0, 0, 0], Z);
  // il riflesso a farfalla dell'acciaio tornito, i graffi in tondo e lo sporco nelle pieghe stanno nel colore
  G.fine((p, c, m) => { const a = Math.atan2(p[1], p[0]), r = Math.hypot(p[0], p[1]), piega = Math.min(Math.abs(r - .404), Math.abs(r - .52), Math.abs(r - .655)) < .006 && p[2] < .045 ? .5 : 1; return [V.per(c, piega * (1 + (r < .41 ? .26 : .16) * Math.cos(2 * a + (r < .41 ? 1.1 : .4)) + .20 * rum(a * 1.6 + 3, r * 9) - .22 * sm(.2, -.9, Math.sin(a)) * (r > .3 ? 1 : .4))), m]; });
  M.tr = t;
  // aste: escono dal disco, passano nelle guide di bronzo e spingono i chiavistelli; dove strisciano il grasso è nero
  PERNI.forEach((a, k) => { const c = Math.cos(a), e = Math.sin(a), l = [-e, c, 0], P = (r, z) => [c * r, e * r, z], corto = [.085, .078, .088, .080, .030, .086, .076, .084, .062, .086, .080, .088, .074, .086][k];
    if (!(Math.abs(e) > .36 && Math.abs(e) < .56 && c > 0)) { unto(); barra(M, P(.515, -.048), P(.575, -.048), .021, 6, .021, false); liscio([.30, .285, .26], .04, .26); barra(M, P(.575, -.048), P(.662, -.048), .017, 6, .017, false); M.mat([.20, .135, .055], .42, .85, .15, TIPO.FERRO); for (const s of [1, -1]) M.poli([[.560, -.084], [.612, -.084], [.612, -.028], [.560, -.028]].map(([r, z]) => V.add(P(r, z), l, s * .034)), V.per(l, s)); M.poli([[.560, -1], [.612, -1], [.612, 1], [.560, 1]].map(([r, s]) => V.add(P(r, -.028), l, s * .034)), Z); for (const [r, s] of [[.560, -1], [.612, 1]]) M.poli([[-.034, -.084], [.034, -.084], [.034, -.028], [-.034, -.028]].map(([w, z]) => V.add(P(r, z), l, w)), P(s, 0)); }
    unto(); barra(M, P(.735, -.094), P(.762, -.094), .047, 8, .043); if (k === 4) { scuro(.85); barra(M, P(.75, -.094), P(.845, -.094), .022, 6); return; } // quello che mancava l'hanno rifatto con una vite da ponte
    liscio([.36, .345, .315], .06, .24); const s = k === 9 ? .014 : 0, q = V.add(P(.752 + corto, -.094), l, s), m = V.add(P(.752 + corto - .016, -.094), l, s * .85); barra(M, P(.752, -.094), m, .035, 8, .035, false); barra(M, m, q, .035, 8, .024); });
  // dadi del disco, maniglione per tirarla
  scuro(.35, 1.4); for (let k = 0; k < 16; k++) { const a = (k + .5) / 16 * TAU, x = Math.cos(a) * .452, y = Math.sin(a) * .452; if (y > .36 && Math.abs(x) < .22 || x > .34 && Math.abs(y) > .16 && Math.abs(y) < .37) continue; dado(M, [x, y, .040], Z, .021); }
  liscio([.30, .29, .265], .10, .28); M.tubo([[-.330, -.13, .070], [-.330, -.128, .128], [-.330, -.10, .142], [-.330, .10, .142], [-.330, .128, .128], [-.330, .13, .070]], .015, 6, { aperto: true }); scuro(.4, 1.2); for (const y of [-.13, .13]) barra(M, [-.330, y, .066], [-.330, y, .084], .034, 7, .030);
  // serratura: piastra, ghiera d'ottone con le tacche, toppa della chiave con il suo sportellino
  M.vernice([.040, .038, .035], -.05, .5); const L = [[-.150, -.052], [-.135, -.066], [.135, -.066], [.150, -.052], [.150, .050], [.128, .070], [-.128, .070], [-.150, .050]]; lastra(M, L, .020, [0, .385, .056], [1, 0, 0], [0, 1, 0], { smusso: .006 }); scuro(.3, 1.5); for (const x of [-.130, .130]) for (const y of [-.046, .048]) dado(M, [x, .385 + y, .076], Z, .0095, 4);
  const o = [-.058, .385, .076], ott = (r = .08) => M.mat([.36, .24, .085], .30, .92, r, TIPO.FERRO); scuro(.2, .8); barra(M, o, V.add(o, [0, 0, .012]), .056, 14, .054); ott(); barra(M, V.add(o, [0, 0, .012]), V.add(o, [0, 0, .030]), .047, 16, .043); barra(M, V.add(o, [0, 0, .030]), V.add(o, [0, 0, .060]), .022, 9, .019);
  M.mat([.016, .014, .012], .7, 0, 0, TIPO.GOMMA); for (let k = 0; k < 20; k++) { const a = k / 20 * TAU + giro, r0 = k % 5 ? .036 : .030, c = Math.cos(a), e = Math.sin(a); M.poli([[r0, -.0013], [.0415, -.0013], [.0415, .0013], [r0, .0013]].map(([r, w]) => [o[0] + c * r - e * w, o[1] + e * r + c * w, o[2] + .0306]), Z); } M.poli([[-.006, .066], [.006, .066], [0, .054]].map(([x, y]) => [o[0] + x, o[1] + y, .0785]), Z);
  ott(.2); lastra(M, [[-.022, -.034], [.022, -.034], [.022, .020], [.012, .034], [-.012, .034], [-.022, .020]], .008, [.070, .385, .076], [1, 0, 0], [0, 1, 0], { filo: false, smusso: .002 }); M.mat([.012, .010, .009], .8, 0, 0, TIPO.GOMMA); M.poli([[-.005, -.020], [.005, -.020], [.0035, .004], [.0075, .010], [0, .018], [-.0075, .010], [-.0035, .004]].map(([x, y]) => [.070 + x, .385 + y, .0848]), Z); ott(.05); M.con([.070, .412, .086], ruota(0, 0, .9), 1, () => lastra(M, [[-.014, -.052], [.014, -.052], [.016, 0], [0, .012], [-.016, 0]], .004, [0, 0, 0], [1, 0, 0], [0, 1, 0], { filo: false, smusso: .001 }));
  // volante a raggi, lucidato da quarant'anni di mani; un pezzo della corona è fasciato di cuoio
  M.con([0, 0, .066], ruota(0, 0, giro), 1, () => { const r = .268, z = .135; scuro(.25, 1.6); barra(M, [0, 0, 0], [0, 0, .022], .096, 12, .090); barra(M, [0, 0, .022], [0, 0, z + .012], .043, 10, .043, false); liscio([.38, .36, .33], .02, .22); barra(M, [0, 0, z - .020], [0, 0, z + .022], .066, 12, .058); barra(M, [0, 0, z + .022], [0, 0, z + .036], .034, 6, .030);
    M.tubo(Array.from({ length: 25 }, (_, k) => [Math.cos(k / 24 * TAU) * r, Math.sin(k / 24 * TAU) * r, z]), .0175, 6, { aperto: true }); M.stoffa([.070, .040, .024], .75); M.tubo(Array.from({ length: 13 }, (_, k) => { const a = .06 + k / 12 * .78; return [Math.cos(a) * r, Math.sin(a) * r, z]; }), q => .0225 + .0025 * Math.abs(Math.sin(q * 28)), 6);
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU, c = Math.cos(a), e = Math.sin(a), P = q => [c * q, e * q, z]; liscio([.27, .255, .235], .08, .30); barra(M, P(.05), P(k === 3 ? .285 : .315), .0135, 6, .0125, k === 3); if (k !== 3) { k % 2 ? liscio([.42, .40, .365], 0, .20) : M.stoffa([.075, .042, .024], .6); barra(M, P(.305), P(.340), .0155, 7, .0215, false); barra(M, P(.340), P(.392), .0215, 7, .0165); } } });
  // cerniera da cassaforte: due bracci imbullonati sul disco, il perno, i manicotti
  for (const y of [-.27, .27]) { M.vernice(V.per(GRAFITE, y > 0 ? 1.1 : .9), .16, .55); lastra(M, [[.285, -.052], [.36, -.066], [.88, -.082], [.88, .082], [.36, .066], [.285, .052]], .050, [0, y, .042], [1, 0, 0], [0, 1, 0], { smusso: .009, sotto: true }); scuro(.35, 1.5); for (const x of [.35, .47]) for (const w of [-.033, .033]) dado(M, [x, y + w, .092], Z, .019); scuro(.4, 1.1); barra(M, [.925, y - .088, .045], [.925, y + .088, .045], .074, 10); barra(M, [.925, y + .05, .045], [.925, y - .088, .045], .074, 10); }
  unto(); barra(M, [.925, -.40, .045], [.925, .40, .045], .036, 8); barra(M, [.925, .3, .045], [.925, -.40, .045], .036, 8); scuro(.45, .8); barra(M, [.925, -.172, .045], [.925, .172, .045], .070, 10, .070, false); liscio([.30, .28, .25], .1, .3); barra(M, [.925, .36, .045], [.925, .415, .045], .050, 6, .044);
  // catena e lucchetto fra il volante e il maniglione
  M.ferro(.22, [.21, .20, .185], .42); catenella(M, [[-.322, .02, .162], [-.285, -.075, .185], [-.215, -.115, .215], [-.150, -.170, .222]], .0085, .056); catenella(M, [[-.322, .02, .162], [-.300, .10, .178], [-.245, .13, .206], [-.200, .175, .205]], .0085, .056); M.con([-.285, -.150, .196], ruota(.12, 0, -.25), 1, () => { ott(.18); lastra(M, [[-.036, -.040], [.036, -.040], [.036, .022], [.026, .032], [-.026, .032], [-.036, .022]], .030, [0, -.03, 0], [1, 0, 0], [0, 1, 0], { sotto: true, smusso: .006, filo: false }); liscio([.34, .32, .30], .05, .25); M.tubo([[-.022, 0, .015], [-.022, .034, .015], [-.012, .052, .015], [.012, .052, .015], [.022, .034, .015], [.022, 0, .015]], .0065, 5, { aperto: true }); });
}

/** Faro da ricerca: stava sulla torretta del casello. Origine al piede della colonna, +Y su; gira = verso dove guarda (0 avanti, positivo a sinistra), giu = quanto guarda in basso. */
export function faroRicerca(M, gira = 0, giu = 0) {
  const scuro = (r = .3, k = 1) => M.ferro(r, V.per([.13, .124, .115], k), .5), H = .60;
  scuro(.35); barra(M, [0, 0, 0], [0, .014, 0], .105, 10); for (let k = 0; k < 4; k++) { const a = (k + .5) / 4 * TAU; dado(M, [Math.cos(a) * .082, .014, Math.sin(a) * .082], [0, 1, 0], .013); } barra(M, [0, .014, 0], [0, H - .285, 0], .036, 9, .036, false); scuro(.2, 1.7); barra(M, [0, .13, 0], [0, .19, 0], .052, 8); M.tubo([[.045, .16, 0], [.115, .175, .01], [.15, .20, .012]], .008, 5); M.mat([.012, .011, .010], .5, 0, 0, TIPO.GOMMA); barra(M, [.14, .195, .011], [.19, .225, .014], .013, 6);
  M.con([0, H, 0], ruota(0, gira, 0), 1, () => {
    M.vernice(GRAFITE, .12, .55); trave(M, [[-.278, .03, 0], [-.278, -.20, 0], [-.19, -.285, 0], [.19, -.285, 0], [.278, -.20, 0], [.278, .03, 0]], .032, .007, { lato: [0, 0, 1] }); for (const s of [1, -1]) { scuro(.2, 1.8); barra(M, [s * .27, 0, 0], [s * .305, 0, 0], .040, 8, .034); M.tubo([[s * .305, -.045, 0], [s * .312, 0, 0], [s * .305, .045, 0]], .009, 5); }
    M.con([0, 0, 0], ruota(giu, 0, 0), 1, () => {
      const G = new Maglia(M, 34); M.vernice(GRAFITE, .10, .52); G.tornito([[0, -.232], [.095, -.222], [.170, -.186], [.212, -.120], [.232, -.045], [.232, .130]], 22, [0, 0, 0], Z); for (const z of [-.095, -.055, -.015]) G.tornito([[.214, z - .012], [.247, z - .008], [.247, z + .002], [.228, z + .006]], 22, [0, 0, 0], Z); // le alette che lo raffreddano
      M.mat([.42, .285, .105], .30, .92, .08, TIPO.FERRO); G.tornito([[.232, .126], [.252, .130], [.252, .172], [.240, .180], [.222, .180], [.216, .150]], 22, [0, 0, 0], Z); M.mat([.40, .39, .345], .09, .55, 0, TIPO.FARO); G.tornito([[.218, .152], [.15, .166], [.075, .174], [0, .177]], 22, [0, 0, 0], Z); G.fine();
      M.vernice(GRAFITE, .14, .55); M.scatola([0, .252, -.03], [.072, .036, .085], .008); scuro(.3, .8); M.scatola([0, .300, -.03], [.095, .007, .108], .004); M.mat([.010, .009, .008], .9, 0, 0, TIPO.GOMMA); for (const s of [1, -1]) for (const y of [.236, .256, .274]) M.poli([[s * .0726, y - .005, -.09], [s * .0726, y - .005, .03], [s * .0726, y + .004, .03], [s * .0726, y + .004, -.09]], [s, 0, 0]); // camino
      scuro(.12, 2.2); for (const s of [1, -1]) M.tubo([[s * .10, .03, -.205], [s * .125, .03, -.285], [s * .125, -.03, -.285], [s * .10, -.03, -.205]], .0095, 6, { aperto: true }); // maniglie per girarlo, lucide
      scuro(.25, 1.1); for (const x of [-.13, 0, .13]) { const h = Math.sqrt(.244 * .244 - x * x); M.tubo([[x, -h, .176], [x, -h * .5, .200], [x, h * .5, .200], [x, h, .176]], .0065, 5, { aperto: true }); } M.tubo([[-.244, .02, .180], [-.12, .02, .208], [.12, .02, .208], [.244, .02, .180]], .0065, 5, { aperto: true });
    });
  });
  M.gomma(.03, .8); M.tubo(morbida([[.02, H - .20, -.14], [.05, H - .36, -.20], [.10, .10, -.17], [.16, .012, -.22]], 3), .009, 5);
}
