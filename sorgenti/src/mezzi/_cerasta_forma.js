// La forma di Scheggia, l'auto da record fatta con un aereo di linea: lo scafo (fusoliera schiacciata, con la punta del muso), le due carenature a canoa sulle ruote davanti,
// la cabina con i vetri del posto di pilotaggio, la deriva e il piano di coda. Ogni superficie dice dove passa la lamiera; pannello() ne ritaglia un foglio vero, con le sovrapposizioni, le botte e le file di rivetti;
// chiazze() ci lascia sopra la vernice vecchia, a isole dai bordi rotti.
import { TIPO, V, lim, mix, sm, curvaPunti as T } from '../attrezzi.js';
import { foglio } from '../grandi.js';
import { rum } from '../rumore.js';

export const ZA = 1.75, ZP = -1.55, XA = .78, XP = .82;

/** Superficie fatta di sezioni: prof(z) dà una spezzata [[x, y], ...]. S(z, q): q da 0 a 1 lungo la spezzata, a passi uguali; q negativo = lo stesso punto a destra.
 *  Le sezioni si calcolano una volta sola, ogni 2 cm. S.n normale verso fuori, S.l lunghezza della spezzata, S.qx e S.qy il q di una x o di una y (dal centro in alto verso il fianco). */
function sezioni(prof) {
  const C = new Map(), N = 48, D = 50;
  const sez = k => {
    let s = C.get(k); if (s) return s; const p = prof(k / D), L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    s = []; let j = 1; for (let i = 0; i <= N; i++) { const a = i / N * L[L.length - 1]; while (j < p.length - 1 && L[j] < a) j++; const f = (a - L[j - 1]) / (L[j] - L[j - 1] || 1); s.push([mix(p[j - 1][0], p[j][0], f), mix(p[j - 1][1], p[j][1], f)]); } s.l = L[L.length - 1]; C.set(k, s); return s;
  };
  const S = (z, q) => { const u = z * D, k = Math.floor(u), t = u - k, A = sez(k), B = t ? sez(k + 1) : A, a = Math.min(N, Math.abs(q) * N), i = Math.min(N - 1, a | 0), f = a - i, g = c => mix(mix(A[i][c], A[i + 1][c], f), mix(B[i][c], B[i + 1][c], f), t); return [q < 0 ? -g(0) : g(0), g(1), z]; };
  S.l = z => sez(Math.round(z * D)).l;
  S.n = (z, q) => { const s = q < 0 ? -1 : 1, a = Math.abs(q), l = V.sub(S(z, Math.min(1, a + .02)), S(z, Math.max(0, a - .02))), n = V.n(V.x(V.sub(S(z + .02, a), S(z - .02, a)), l)); return [n[0] * s, n[1], n[2]]; };
  const cerca = (z, f) => { const u = z * D, k = Math.floor(u), t = u - k, q = s => { let i = 0; while (i < N - 1 && !f(s[i + 1], 0)) i++; return lim((i + f(s[i], s[i + 1])) / N, 0, 1); }; return t ? mix(q(sez(k)), q(sez(k + 1)), t) : q(sez(k)); };
  S.qx = (z, x) => cerca(z, (a, b) => b ? (x - a[0]) / (b[0] - a[0] || 1) : a[0] >= x);
  S.qy = (z, y) => cerca(z, (a, b) => b ? (a[1] - y) / (a[1] - b[1] || 1) : a[1] <= y);
  return S;
}

// ------------------------------------------------------------------ lo scafo: coda attorno alla turbina, abitacolo, muso e punta del radar
const sX = [[-2.05, .425], [-1.7, .450], [-1.3, .468], [-1.1, .490], [-.9, .535], [-.6, .580], [-.2, .600], [.3, .592], [.7, .574], [1.1, .545], [1.4, .518], [1.75, .498], [2.1, .482], [2.3, .464], [2.5, .420], [2.68, .354], [2.83, .274], [2.94, .194], [3.01, .124], [3.05, .068], [3.07, .012]];
const sT = [[-2.05, 1.085], [-1.6, 1.098], [-1.2, 1.095], [-.9, 1.045], [-.6, .975], [-.2, .945], [.3, .925], [.62, .868], [.8, .838], [1.1, .802], [1.4, .770], [1.75, .730], [2.1, .684], [2.3, .654], [2.5, .616], [2.68, .574], [2.83, .530], [2.94, .488], [3.01, .452], [3.05, .424], [3.07, .398]];
const sW = [[-2.05, .73], [-1.4, .72], [-1.0, .66], [-.6, .61], [.6, .57], [1.4, .53], [2.1, .47], [2.5, .43], [2.9, .405], [3.07, .392]];
const sB = [[-2.05, .385], [-1.7, .350], [-1.3, .290], [-.9, .255], [1.4, .255], [2.1, .262], [2.5, .282], [2.83, .312], [2.98, .338], [3.05, .365], [3.07, .388]];
export const scafo = sezioni(z => {
  const X = T(sX, z), yt = T(sT, z), yw = T(sW, z), yb = T(sB, z), nt = z < .6 ? mix(2.15, 3.0, sm(-1.5, -.7, z)) : mix(3.0, 2.05, sm(.7, 2.4, z)), nb = z < .6 ? mix(2.2, 5, sm(-1.7, -.8, z)) : mix(5, 2.2, sm(1.9, 2.8, z)), g = z < .6 ? mix(1.02, 1.25, sm(-1.7, -.8, z)) : 1.25, p = [];
  for (let k = 0; k <= 22; k++) { const a = k / 22 * 1.57079; p.push([k ? X * Math.pow(Math.sin(a), 2 / nt) : 0, yw + (yt - yw) * Math.pow(Math.cos(a), 2 / nt)]); }
  for (let k = 1; k <= 14; k++) { const a = k / 14 * g; p.push([X * Math.pow(Math.cos(a), 2 / nb), yw - (yw - yb) * Math.pow(Math.sin(a), 2 / nb)]); } return p;
});
/** Mezza larghezza dello scafo alla quota z */
export const largo = z => T(sX, z);

// ------------------------------------------------------------------ le carenature delle ruote davanti: sull'aereo coprivano i martinetti sotto l'ala. S(z, q): q = 0 bordo verso lo scafo, 1 bordo in basso fuori
const cO = [[.58, .805], [.65, .842], [.77, .894], [.92, .950], [1.10, 1.012], [1.30, 1.060], [1.5, 1.086], [1.75, 1.094], [2.0, 1.088], [2.15, 1.070], [2.30, 1.036], [2.42, .992], [2.52, .937], [2.59, .880], [2.625, .840], [2.64, .803]];
const cI = [[.58, .797], [.65, .760], [.77, .708], [.92, .646], [1.10, .572], [1.30, .500], [1.5, .468], [1.75, .462], [2.0, .470], [2.15, .492], [2.30, .545], [2.42, .602], [2.52, .662], [2.59, .722], [2.625, .764], [2.64, .799]];
const cC = [[.58, .560], [.65, .602], [.77, .656], [.92, .714], [1.10, .776], [1.30, .834], [1.5, .878], [1.7, .890], [1.9, .882], [2.05, .858], [2.2, .806], [2.32, .742], [2.42, .674], [2.52, .594], [2.59, .524], [2.625, .476], [2.64, .432]];
const cWo = [[.58, .548], [.77, .565], [1.2, .60], [1.75, .62], [2.1, .58], [2.3, .52], [2.5, .46], [2.64, .428]], cWi = [[.58, .548], [.77, .565], [1.1, .60], [1.3, .64], [2.1, .62], [2.3, .52], [2.5, .46], [2.64, .428]];
const cBi = [[.58, .544], [.65, .524], [.77, .500], [.95, .490], [1.12, .54], [1.25, .615], [1.75, .600], [2.1, .575], [2.18, .52], [2.30, .33], [2.42, .310], [2.52, .330], [2.59, .362], [2.625, .396], [2.64, .424]];
const cBo = [[.58, .544], [.65, .524], [.77, .496], [.92, .462], [1.06, .430], [1.20, .398], [1.30, .372], [2.18, .300], [2.2, .286], [2.42, .302], [2.52, .326], [2.59, .362], [2.625, .396], [2.64, .424]];
/** Bordo in basso, fuori: si alza ad arco sopra la ruota */
export const arco = z => { const m = T(cBo, z), d = Math.abs(z - ZA) / .45; return d < 1 ? Math.max(m, mix(m, .50, Math.pow(1 - d ** 3.2, .6))) : m; };
export const carena = sezioni(z => {
  const xo = T(cO, z), xi = T(cI, z), yc = T(cC, z), wo = T(cWo, z), wi = T(cWi, z), bo = arco(z), bi = Math.min(T(cBi, z), wi), xc = (xo + xi) / 2, n = 2.3, p = [];
  for (let k = 0; k < 5; k++) p.push([xi + .010 * (1 - k / 5), mix(bi, wi, k / 5)]);
  for (let k = 0; k <= 14; k++) { const a = k / 14 * 1.57079; p.push([xc - (xc - xi) * Math.pow(Math.max(0, Math.cos(a)), 2 / n), wi + (yc - wi) * Math.pow(Math.sin(a), 2 / n)]); }
  for (let k = 1; k <= 16; k++) { const a = k / 16 * 1.57079; p.push([xc + (xo - xc) * Math.pow(Math.sin(a), 2 / n), wo + (yc - wo) * Math.pow(Math.max(0, Math.cos(a)), 2 / n)]); }
  for (let k = 1; k <= 8; k++) { const y = mix(wo, bo, k / 8), t = (wo - y) / .34; p.push([xo - .045 * t * t, y]); } return p;
});

// ------------------------------------------------------------------ la cabina: vetri piani tagliati dal posto di pilotaggio. Punti di sinistra: B in basso, sullo scafo; T in alto, sul tetto
export const B0 = [.365, .892, .55], B1 = [.455, .908, .06], B2 = [.465, .938, -.56], B3 = [.420, 1.000, -1.00], T0 = [.272, 1.130, -.18], T1 = [.302, 1.130, -.31], T2 = [.318, 1.142, -.62], T3 = [.262, 1.124, -1.04];
const BORDO = [[-1.25, .15], [B3[2], B3[0]], [B2[2], B2[0]], [B1[2], B1[0]], [B0[2], B0[0]]], TX = [[-1.25, .15], [T3[2], T3[0]], [T2[2], T2[0]], [T1[2], T1[0]], [T0[2], T0[0]]], TY = [[-1.25, 1.098], [T3[2], T3[1]], [T2[2], T2[1]], [T1[2], T1[1]], [T0[2], T0[1]]];
const spezza = (t, x) => { let i = 1; while (i < t.length - 1 && x > t[i][0]) i++; const a = t[i - 1], b = t[i]; return mix(a[1], b[1], lim((x - a[0]) / (b[0] - a[0]), 0, 1)); };
/** Quanto è larga la cabina alla quota z, dove appoggia sullo scafo (0 = lì non c'è) */
export const xCabina = z => z > B0[2] || z < -1.25 ? 0 : spezza(BORDO, z);
/** Il tetto: s da -1 a 1 di traverso, t da 0 (sopra il parabrezza) a 1 (coda) */
export const tetto = (s, t) => { const z = mix(T0[2], -1.25, t), x = spezza(TX, z) * s; return [x, spezza(TY, z) + .024 * (1 - s * s), z]; };
/** Punto di un vetro: quattro angoli Q = [basso a, basso b, alto b, alto a], u da a a b, v dal basso in alto */
export const quadro = (Q, u, v) => V.mix(V.mix(Q[0], Q[1], u), V.mix(Q[3], Q[2], u), v);
export const VETRI = { fronte: [[-B0[0], B0[1], B0[2]], B0, T0, [-T0[0], T0[1], T0[2]]], quarto: [B0, B1, T1, T0], lato: [B1, B2, T2, T1], coda: [B2, B3, T3, T2] };

// ------------------------------------------------------------------ la coda dell'aereo
const spess = c => 5 * (.2969 * Math.sqrt(c) - .126 * c - .3516 * c * c + .2843 * c ** 3 - .1036 * c ** 4); // profilo d'ala simmetrico, 1 = spessore pieno a un terzo della corda
export const DER = { y0: 1.075, y1: 2.235, a: [-.98, -1.90], u: [-2.06, -2.485], cerniera: .67, storto: .055 };
/** Deriva: t da 0 (taglio, in basso) a 1 (cima), c da 0 (bordo d'attacco) a 1 (bordo d'uscita), l lato (+1 sinistra), k stacco dalla lamiera. Il timone è rimasto bloccato un po' storto */
export const deriva = (t, c, l = 1, k = 0) => {
  const y = mix(DER.y0, DER.y1, t), a = mix(DER.a[0], DER.a[1], t), u = mix(DER.u[0], DER.u[1], t), z = mix(a, u, c), w = mix(.064, .036, t) * spess(c) / .5 + .0045, x = l * (w + k), h = mix(a, u, DER.cerniera), d = c > DER.cerniera ? (h - z) * DER.storto : 0;
  return [x - d, y, z];
};
export const PIA = { x1: .93, y: 1.318, su: .105, a: [-1.62, -1.80], u: [-2.11, -2.15], cerniera: .66 };
/** Piano di coda usato come alettone: s da -1 (punta destra) a .60 (a sinistra è tagliato: lì salgono gli scarichi), c dal bordo d'attacco a quello d'uscita, f faccia (+1 sopra) */
export const piano = (s, c, f = 1, k = 0) => { const e = Math.abs(s), z = mix(mix(PIA.a[0], PIA.a[1], e), mix(PIA.u[0], PIA.u[1], e), c), w = mix(.030, .020, e) * spess(c) / .5 + .0035; return [s * PIA.x1, PIA.y + PIA.su * e + f * (w + k) - .02 * c * c, z]; };

// ------------------------------------------------------------------ lamiere, rivetti, cornici
const val = (a, x) => typeof a === 'function' ? a(x) : a;
/** Un foglio ritagliato da una superficie S (con S.n): da = [davanti, dietro] in z, di = [q0, q1] di traverso; numeri, oppure funzioni quando il taglio non è dritto.
 *  op: alza stacco dalla superficie, cala quanto il bordo dietro sale in più per coprire il foglio dopo, botte [[z, q, profondità, raggio], ...], cuscino quanto la lamiera si avvalla fra una fila di rivetti e l'altra (nz per nq riquadri).
 *  Restituisce su(u, v, k) -> [punto, normale]: u da 0 davanti a 1 dietro, v da 0 a 1 di traverso, k stacco in più. */
export function pannello(S, da, di, op = {}) {
  const al = op.alza ?? .003, ca = op.cala ?? .004, cu = op.cuscino ?? 0, [nz, nq] = op.campi || [2, 2], bo = (op.botte || []).map(([z, q, h, r]) => [S(z, q), h, r]);
  const su = (u, v, k = 0) => {
    const z = mix(val(da[0], v), val(da[1], v), u), q = mix(val(di[0], z), val(di[1], z), v), p = S(z, q), n = S.n(z, q); let h = al + ca * u + k;
    if (cu) h -= cu * (Math.sin(u * nz * 3.14159) * Math.sin(v * nq * 3.14159)) ** 2; for (const [c, a, r] of bo) { const d = V.l(V.sub(p, c)) / r; if (d < 2.6) h -= a * Math.exp(-d * d) - a * .18 * Math.exp(-((d - 1.5) ** 2) * 3); }
    return [V.add(p, n, h), n];
  };
  return { su, op };
}
/** Disegna il foglio P con ni x nj quadretti. tinta(M, p, n, u, v) sceglie il materiale punto per punto. orli: bordi di cui si vede lo spessore (d dietro, a davanti, s verso q1, x verso q0), sp spessore */
export function stendi(M, P, ni, nj, tinta, orli = 'd', sp = .006) {
  const e = M.mm, c = M.col, A = []; for (let i = 0; i <= ni; i++) { A.push([]); for (let j = 0; j <= nj; j++) A[i].push(P.su(i / ni, j / nj)); }
  M.griglia((i, j) => A[i][j][0], ni, nj, { gira: true, colore: (i, j) => { tinta(M, A[i][j][0], A[i][j][1], i / ni, j / nj); return M.col; } });
  M.mat([.33, .325, .31], .42, .85, -.4, TIPO.FERRO); const striscia = (L, d) => { for (let k = 0; k < L.length - 1; k++) { const [a, n] = L[k], [b, m] = L[k + 1]; M.poli([a, b, V.add(b, m, -sp), V.add(a, n, -sp)], d(k)); } };
  if (orli.includes('d')) striscia(A[ni], k => V.sub(A[ni][k][0], A[ni - 1][k][0])); if (orli.includes('a')) striscia(A[0], k => V.sub(A[0][k][0], A[1][k][0]));
  if (orli.includes('s')) striscia(A.map(r => r[nj]), k => V.sub(A[k][nj][0], A[k][nj - 1][0])); if (orli.includes('x')) striscia(A.map(r => r[0]), k => V.sub(A[k][0][0], A[k][1][0])); M.mm = e; M.col = c;
}
/** Griglia che guarda sempre dalla parte giusta: fuori = verso, oppure funzione(punto) -> verso */
export function lamina(M, f, ni, nj, fuori, op = {}) { const i = ni >> 1, j = nj >> 1, a = f(i, j), n = V.x(V.sub(f(i + 1, j), a), V.sub(f(i, j + 1), a)); M.griglia(f, ni, nj, { ...op, gira: V.p(n, typeof fuori === 'function' ? fuori(a) : fuori) < 0 }); }
/** Vernice vecchia rimasta a isole sopra il foglio P, dai bordi rotti. area = [u0, u1, v0, v1]; quanta(p, u, v) da -1 (niente) a 1 (quasi tutta); col = colore, oppure funzione(p) -> colore; sfuma: lati dove le isole si fermano prima del bordo (a davanti, d dietro, x verso v0, s verso v1) */
export function chiazze(M, P, area, ni, nj, quanta, s, col, op = {}) {
  const [u0, u1, v0, v1] = area, U = i => mix(u0, u1, i / ni), W = j => mix(v0, v1, j / nj), sf = op.sfuma ?? 'adxs', k = op.k ?? .0024;
  const via = (i, j) => Math.max(sf.includes('a') && i < 1 ? 1 : 0, sf.includes('d') && i > ni - 1 ? 1 : 0, sf.includes('x') && j < 1 ? 1 : 0, sf.includes('s') && j > nj - 1 ? 1 : 0);
  const [o, no] = P.su(U(ni / 2), W(nj / 2), k), dentro = V.p(V.x(V.sub(P.su(U(ni / 2 + .3), W(nj / 2), k)[0], o), V.sub(P.su(U(ni / 2), W(nj / 2 + .3), k)[0], o)), no) < 0; // il verso lo decide la superficie, non chi la chiama
  foglio(M, (i, j) => P.su(U(i), W(j), k)[0], ni, nj, { nudo: true, tagli: false, gira: dentro, buco: (i, j, p) => quanta(p, U(i), W(j)) + .62 * rum(p[2] * 2.7 + s, p[0] * 3.1 + p[1] * 2.9 + s * 2.3) + .50 * rum(p[2] * 10.5 + s, p[0] * 9 + p[1] * 11 - s) - .7 * via(i, j) + .0001, colore: (i, j, p) => typeof col === 'function' ? col(p) : col });
}
/** Coperchio che segue la superficie: su(a, b, k) -> [punto, normale] con a e b in metri attorno al centro; C contorno [[a, b], ...]; k altezza.
 *  op: anelli [1, .., 0] quote del contorno dal bordo al centro, bomba quanto è più alto in mezzo, bordo: false senza lo spessore, sotto quota a cui scende il bordo, colora(anello) sceglie il materiale di ogni fascia */
export function coperchio(M, su, C, k = .004, op = {}) {
  const R = op.anelli || [1, .55, 0], n = C.length, q = (i, s, h) => su(C[i % n][0] * s, C[i % n][1] * s, h), [o, no] = su(0, 0, 0), a = q(0, 1, 0)[0], b = q(1, 1, 0)[0], gira = V.p(V.x(V.sub(a, o), V.sub(b, o)), no) > 0, e = M.mm, c = M.col;
  for (let j = 0; j < R.length - 1; j++) { if (op.colora) op.colora(j); const h = s => k + (op.bomba || 0) * (1 - s * s), nj = R[j + 1] < .001; M.griglia((i, w) => q(i, R[j + w], h(R[j + w]))[0], n, 1, { chiusa: true, gira: !gira, normale: nj ? (p, m) => V.p(m, m) < .5 ? no : m : undefined }); }
  if (op.bordo !== false) { if (op.colora) op.colora(-1); for (let i = 0; i < n; i++) { const [x, m] = q(i, 1, k), [y, w] = q(i + 1, 1, k), g = k - (op.sotto ?? -.002); M.poli([x, y, V.add(y, w, -g), V.add(x, m, -g)], V.sub(V.mix(x, y, .5), o)); } } M.mm = e; M.col = c;
}
/** Anello fra due contorni della stessa superficie: A fuori alla quota ka, B dentro alla quota kb */
export function anello(M, su, A, B, ka, kb) { const n = A.length, [o, no] = su(0, 0, 0), f = (i, j) => { const p = (j ? B : A)[i % n]; return su(p[0], p[1], j ? kb : ka)[0]; }, gira = V.p(V.x(V.sub(f(0, 0), o), V.sub(f(1, 0), o)), no) > 0; M.griglia(f, n, 1, { chiusa: true, gira: !gira }); }
/** Contorno di un finestrino d'aereo: mezzi assi a e b, n punti */
export const ovale = (a, b, n = 20, e = .60) => Array.from({ length: n }, (_, i) => { const t = (i + .5) / n * 6.28318, c = Math.cos(t), s = Math.sin(t); return [Math.sign(c) * Math.abs(c) ** e * a, Math.sign(s) * Math.abs(s) ** e * b]; });
/** Rettangolo con gli angoli tondi: mezzi lati a e b, raggio r, na e nb tratti dei lati (servono per seguire la curva), g passi per angolo */
export const smussato = (a, b, r, na = 3, nb = 3, g = 3) => { const o = []; for (const [x, y, t0, m, d] of [[1, 1, 0, na, [-1, 0]], [-1, 1, 1, nb, [0, -1]], [-1, -1, 2, na, [1, 0]], [1, -1, 3, nb, [0, 1]]]) { const c = [x * (a - r), y * (b - r)]; for (let k = 0; k <= g; k++) { const t = (t0 + k / g) * 1.5708; o.push([c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r]); } const l = d[0] ? 2 * (a - r) : 2 * (b - r), u = o[o.length - 1]; for (let k = 1; k < m; k++) o.push([u[0] + d[0] * l * k / m, u[1] + d[1] * l * k / m]); } return o; };
/** Testa di rivetto a filo: cinque triangoli, se ne mettono più di mille */
export function rivetto(M, p, n, r = .0082, L = 4) {
  const u = V.n(Math.abs(n[1]) > .9 ? V.x(n, [1, 0, 0]) : V.x(n, [0, 1, 0])), w = V.x(n, u), o = M.vert(V.add(p, n, r * .42), n), g = [];
  for (let k = 0; k < L; k++) { const a = (k + .5) * 6.28318 / L, d = V.add(V.per(u, Math.cos(a)), w, Math.sin(a)); g.push(M.vert(V.add(p, d, r), V.n(V.add(V.per(d, .55), n)))); } for (let k = 0; k < L; k++) M.tri(o, g[k], g[(k + 1) % L]);
}
/** Fila di rivetti sul foglio P da [u, v] a [u, v], uno ogni passo metri. op: r raggio, L lati, k stacco, salta(k) toglie quelli persi */
export function fila(M, P, a, b, passo = .080, op = {}) {
  let l = 0, q = P.su(...a)[0]; for (let k = 1; k <= 8; k++) { const p = P.su(mix(a[0], b[0], k / 8), mix(a[1], b[1], k / 8))[0]; l += V.l(V.sub(p, q)); q = p; }
  const n = Math.max(1, Math.round(l / passo)); for (let k = 0; k <= n; k++) { if (op.salta && op.salta(k)) continue; rivetto(M, ...P.su(mix(a[0], b[0], k / n), mix(a[1], b[1], k / n), op.k ?? 0), op.r, op.L); }
}
/** Cordone di saldatura fatto a mano, grosso e irregolare: pochi triangoli */
export function cordone(M, pt, r = .008, passo = .022) {
  const e = M.mm, c = M.col, Q = [pt[0]]; for (let i = 1; i < pt.length; i++) { const n = Math.max(1, Math.round(V.l(V.sub(pt[i], pt[i - 1])) / passo)); for (let k = 1; k <= n; k++) Q.push(V.mix(pt[i - 1], pt[i], k / n)); }
  M.mat([.13, .115, .10], .5, .8, .45, TIPO.FERRO); M.tubo(Q, t => { const k = Math.round(t * (Q.length - 1)); return r * (k % 2 ? 1.05 : .72) * (1 + .22 * Math.sin(k * 2.3)); }, 4, { aperto: true }); M.mm = e; M.col = c;
}
/** Strappo ricucito con il fil di ferro, da A a B (metri sulla superficie su): la fessura nera e i punti incrociati. n punti, w mezza larghezza */
export function cucitura(M, su, A, B, n, s = 1, w = .020) {
  const l = Math.hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], q = (t, x, k) => su(mix(A[0], B[0], t) - d[1] * x, mix(A[1], B[1], t) + d[0] * x, k)[0], e = M.mm, c = M.col, z = t => .007 * Math.sin(t * 23 + s) + .004 * Math.sin(t * 61 + s * 3), m = n * 2;
  M.mat([.010, .009, .008], .95, 0, 0, TIPO.GOMMA); lamina(M, (i, j) => { const t = i / m, a = .0045 * Math.sin(t * 3.14159) ** .5 * (1 + .5 * Math.sin(i * 2.7 + s)); return q(t, z(t) + (j ? a : -a), .0024); }, m, 1, su((A[0] + B[0]) / 2, (A[1] + B[1]) / 2)[1]);
  M.mat([.30, .285, .26], .5, .85, .25, TIPO.FERRO); for (let k = 0; k < n; k++) { const t = (k + .5) / n, g = .30 / n * (k % 2 ? 1 : -1), x = w * (.8 + .4 * Math.abs(Math.sin(k * 1.9 + s))); M.tubo([q(t - g, -x, -.002), q(t - g * .4, -x * .4, .0085), q(t + g * .4, x * .4, .0085), q(t + g, x, -.002)], .0026, 3, { aperto: true }); } M.mm = e; M.col = c;
}
/** Toppa di lamiera di ferro sopra una falla: contorno C [[a, b], ...] tagliato col cannello, rivetti grossi lungo il bordo. op: rug, col, r raggio dei rivetti, k altezza, ogni quanti punti un rivetto */
export function toppa(M, su, C, op = {}) {
  const k = op.k ?? .0062, e = M.mm, c = M.col; M.ferro(op.rug ?? .72, op.col || [.125, .108, .094], .66); coperchio(M, su, C, k, { anelli: [1, .55, 0], bomba: .003, colora: j => { if (j < 0) M.ferro(.5, [.070, .056, .050], .7); else M.ferro(op.rug ?? .72, op.col || [.125, .108, .094], .66); } });
  M.mat([.27, .255, .235], .45, .85, .15, TIPO.FERRO); const m = [C.reduce((s, p) => s + p[0], 0) / C.length, C.reduce((s, p) => s + p[1], 0) / C.length]; C.forEach((p, i) => { if (i % (op.ogni ?? 1)) return; const d = [m[0] - p[0], m[1] - p[1]], l = Math.hypot(...d); rivetto(M, ...su(p[0] + d[0] / l * .017, p[1] + d[1] / l * .017, k), op.r ?? .0105, 6); }); M.mm = e; M.col = c;
}
/** Contorno tagliato a mano: n punti attorno a un rettangolo di mezzi lati a e b */
export const tagliato = (a, b, s = 1, n = 12) => Array.from({ length: n }, (_, i) => { const t = (i + .5) / n * 6.28318, c = Math.cos(t), z = Math.sin(t), m = Math.max(Math.abs(c), Math.abs(z)), k = 1 + .10 * Math.sin(i * 2.9 + s * 1.7) + .06 * Math.sin(i * 5.3 + s); return [c / m * a * k, z / m * b * k]; });
/** Dado a sei facce, per le flange che si vedono da vicino */
export function dado(M, p, n, r = .012) { n = V.n(n); const u = V.n(Math.abs(n[1]) > .9 ? V.x(n, [1, 0, 0]) : V.x(n, [0, 1, 0])), w = V.x(n, u), P = (k, h) => V.add(V.add(V.add(p, u, Math.cos(k * 1.0472) * r), w, Math.sin(k * 1.0472) * r), n, h); M.poli([0, 1, 2, 3, 4, 5].map(k => P(k, r * .9)), n); for (let k = 0; k < 6; k++) M.poli([P(k, 0), P(k + 1, 0), P(k + 1, r * .9), P(k, r * .9)], V.add(V.per(u, Math.cos((k + .5) * 1.0472)), w, Math.sin((k + .5) * 1.0472))); }
