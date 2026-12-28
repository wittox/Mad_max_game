// Zampe delle bestie: matrici e ossa senza memoria, snodi a due ossa, passi con i piedi fermi, e gli attrezzi per modellare segmenti di crostaceo.
// Matrici: Array di 16 numeri per colonne, come THREE.Matrix4. Un osso va da a a b: +Z lungo l'osso, +Y il suo dorso. I segmenti si modellano lungo +Z, da 0 a 1 metro.
import { V } from '../attrezzi.js';
import { molle, crosta, TINTE } from './pelle.js';

const TAU = Math.PI * 2;
export const ss = (a, b, x) => { if (a > b) return 1 - ss(b, a, x); const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a); return t * t * (3 - 2 * t); }, misto = (a, b, t) => a + (b - a) * t, stringi = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const fuori = new Float32Array(16);

/** Quadro da posizione e angoli: rotta attorno a Y, poi muso in su, poi inclinato a destra (rollio) */
export function quadro(x, y, z, rotta, muso = 0, rollio = 0, s = 1) {
  const cr = Math.cos(rotta), sr = Math.sin(rotta), cp = Math.cos(muso), sp = Math.sin(muso), cq = Math.cos(rollio), sq = Math.sin(rollio);
  const Zx = sr * cp, Zy = sp, Zz = cr * cp, Yx = -sr * sp, Yy = cp, Yz = -cr * sp, Xx = cr, Xz = -sr;
  return [(Xx * cq + Yx * sq) * s, Yy * sq * s, (Xz * cq + Yz * sq) * s, 0, (Yx * cq - Xx * sq) * s, Yy * cq * s, (Yz * cq - Xz * sq) * s, 0, Zx * s, Zy * s, Zz * s, 0, x, y, z, 1];
}
/** Quadro con il suo 'alto' dato (terreno o lamiera) e la rotta */
export function quadroSu(x, y, z, rotta, u, s = 1) {
  let f = [Math.sin(rotta), 0, Math.cos(rotta)]; const U = V.n(u); f = V.add(f, U, -V.p(f, U)); if (V.l(f) < .05) f = V.x([1, 0, 0], U); f = V.n(f); const X = V.x(U, f);
  return [X[0] * s, X[1] * s, X[2] * s, 0, U[0] * s, U[1] * s, U[2] * s, 0, f[0] * s, f[1] * s, f[2] * s, 0, x, y, z, 1];
}
export const punto = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
export const verso = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z, m[1] * x + m[5] * y + m[9] * z, m[2] * x + m[6] * y + m[10] * z];
export function per(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }
/** Consegna una matrice: metti copia subito, quindi l'appoggio è uno solo */
export const da = m => { fuori.set(m); return fuori; };
/** Matrice di un osso da a a b, dorso verso su. w, h: larghezza e altezza rispetto al modello; l: lunghezza di un metro di modello (di norma quella vera) */
export function osso(a, b, su, w = 1, h = w, l = 0) {
  let zx = b[0] - a[0], zy = b[1] - a[1], zz = b[2] - a[2]; const L = Math.hypot(zx, zy, zz) || 1e-4; zx /= L; zy /= L; zz /= L;
  const k = su[0] * zx + su[1] * zy + su[2] * zz; let yx = su[0] - zx * k, yy = su[1] - zy * k, yz = su[2] - zz * k, q = Math.hypot(yx, yy, yz); if (q < 1e-3) { yx = zz; yy = zx; yz = zy; const g = yx * zx + yy * zy + yz * zz; yx -= zx * g; yy -= zy * g; yz -= zz * g; q = Math.hypot(yx, yy, yz) || 1; } yx /= q; yy /= q; yz /= q;
  const xx = yy * zz - yz * zy, xy = yz * zx - yx * zz, xz = yx * zy - yy * zx, n = l || L;
  fuori[0] = xx * w; fuori[1] = xy * w; fuori[2] = xz * w; fuori[3] = 0; fuori[4] = yx * h; fuori[5] = yy * h; fuori[6] = yz * h; fuori[7] = 0; fuori[8] = zx * n; fuori[9] = zy * n; fuori[10] = zz * n; fuori[11] = 0; fuori[12] = a[0]; fuori[13] = a[1]; fuori[14] = a[2]; fuori[15] = 1; return fuori;
}
/** Snodo a due ossa: da a arriva a p con ossa lunghe l1 e l2, il ginocchio dalla parte di 'polo'. -> [ginocchio, arrivo vero]: se p è troppo lontano l'arrivo si ferma prima */
export function snodo(a, p, l1, l2, polo) {
  let d = V.sub(p, a), L = V.l(d) || 1e-4; const n = V.per(d, 1 / L), max = (l1 + l2) * .995, min = Math.abs(l1 - l2) * 1.02 + .01; L = L > max ? max : L < min ? min : L;
  const u = V.n(V.add(polo, n, -V.p(polo, n))), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)); return [V.add(V.add(a, n, x), u, y), V.add(a, n, L)];
}
/** Fase di una zampa: { terra: bool, k: 0..1 dentro il tratto, n: numero del passo }. duty = quanta parte del ciclo sta a terra */
export function passo(metri, falcata, sfasa, duty) { const f = metri / falcata + sfasa, n = Math.floor(f), t = f - n; return t < duty ? { terra: true, k: t / duty, t, n } : { terra: false, k: (t - duty) / (1 - duty), t, n }; }
/** Dove sta il piede adesso (x, z, alzata 0..1), fermo a terra finché la fase dice terra. mem: un oggetto per zampa (b.anima); casa: posto comodo adesso nel mondo [x, z]; dir: verso del moto [x, z] */
export function piede(mem, metri, falcata, sfasa, duty, casa, dir, forza = 1) {
  const F = passo(metri, falcata, sfasa, duty), s = falcata * duty * .5 * forza, tx = casa[0] + dir[0] * (F.terra ? s - F.t * falcata * forza : s + (1 - F.t) * falcata * forza), tz = casa[1] + dir[1] * (F.terra ? s - F.t * falcata * forza : s + (1 - F.t) * falcata * forza);
  if (mem.n === undefined || Math.abs(F.n - mem.n) > 1 || Math.hypot(mem.x - casa[0], mem.z - casa[1]) > falcata * 1.5) { mem.n = F.n; mem.x = F.terra ? tx : casa[0] - dir[0] * s; mem.z = F.terra ? tz : casa[1] - dir[1] * s; }
  if (F.terra) { if (F.n !== mem.n) { mem.n = F.n; mem.x = tx; mem.z = tz; } return [mem.x, mem.z, 0]; }
  const k = ss(.02, .92, F.k); return [misto(mem.x, tx, k), misto(mem.z, tz, k), Math.sin(Math.PI * Math.min(1, F.k * 1.04) ** .85)];
}

// ---------------------------------------------------------------- modellare
export const gau = (x, s) => Math.exp(-((x / s) ** 2));
/** Segmento cavo a sezione ovale lungo le stazioni S = [[z, larghezza, altezza, x, y], ...]; quad 2 = ellisse, 3 = squadrata. gonfia(a, t) -> metri in più lungo il raggio. -> funzione (angolo, stazione) che dà punto e verso per piantarci spine */
export function anelli(M, S, lati, op = {}) {
  const e = 2 / (op.quad ?? 2.3), pt = (a, j) => { const j0 = Math.min(S.length - 1, Math.floor(j)), j1 = Math.min(S.length - 1, j0 + 1), q = j - j0, s = S[j0].map((x, k) => misto(x || 0, S[j1][k] || 0, q)), c = Math.cos(a), n = Math.sin(a), g = op.gonfia ? op.gonfia(a, j / (S.length - 1)) : 0, m = Math.min(1, Math.max(0, s[1] - .004) / .05) * g, w = s[1] + m, h = s[2] + m; return [(s[3] || 0) + Math.sign(c) * Math.abs(c) ** e * w, (s[4] || 0) + Math.sign(n) * Math.abs(n) ** e * h, s[0]]; };
  const f0 = op.gira || 0; M.griglia((i, j) => pt(f0 + i % lati / lati * TAU, j), lati, S.length - 1, { chiusa: true, colore: op.colore && ((i, j) => op.colore(f0 + i % lati / lati * TAU, j / (S.length - 1))) });
  return (a, j) => { const p = pt(a, j), t = V.sub(pt(a + .06, j), pt(a - .06, j)), l = V.sub(pt(a, Math.min(S.length - 1, j + .3)), pt(a, Math.max(0, j - .3))); return { p, n: V.n(V.x(t, l)) }; };
}
/** Spina o tubercolo: quattro facce, punta p + n*l */
export function cono(M, p, n, r, l, lati = 3, piega = [0, 0, 0]) {
  const N = V.n(n), u = V.n(Math.abs(N[1]) > .9 ? V.x([1, 0, 0], N) : V.x([0, 1, 0], N)), v = V.x(N, u), o = V.add(p, N, -r * .35), id = []; for (let k = 0; k < lati; k++) { const a = k / lati * TAU, d = V.add(V.per(u, Math.cos(a)), v, Math.sin(a)); id.push(M.vert(V.add(o, d, r), V.n(V.add(d, N, .35)))); }
  const c = M.vert(V.add(V.add(o, N, l + r * .35), piega), N); for (let k = 0; k < lati; k++) M.tri(id[k], id[(k + 1) % lati], c);
}
/** Cirripede: tronco di cono di calcare con la bocca scura */
export function cirripede(M, p, n, r, seme = 1) { const c = M.col, m = M.mm, k = .8 + .35 * ((seme * .61) % 1); crosta(M, V.per([.34, .31, .26], k), 5); M.tornio([[r, -r * .3], [r * .55, r * .8], [r * .36, r * .3]], 5, p, V.n(n)); M.col = c; M.mm = m; }
/** Il modello finito senza i triangoli schiacciati (cime e poli): sono quasi un terzo nei pezzi piccoli */
export function finito(M) { const q = i => [M.p[i * 3], M.p[i * 3 + 1], M.p[i * 3 + 2]], I = []; for (let k = 0; k < M.i.length; k += 3) { const [a, b, c] = [q(M.i[k]), q(M.i[k + 1]), q(M.i[k + 2])]; if (V.l(V.x(V.sub(b, a), V.sub(c, a))) > 4e-6) I.push(M.i[k], M.i[k + 1], M.i[k + 2]); } M.i = I; return M.fine(); }
/** Pelle morbida dello snodo: una palla bagnata nell'origine */
export function giuntura(M, r, c = [0, 0, 0], col = TINTE.rosso, lati = 6, s = [1, 1, 1]) { const e = M.col, m = M.mm; molle(M, col, 3, .8); M.griglia((i, j) => { const a = i / lati * TAU, t = -1.5708 + j / 3 * 3.14159, k = Math.max(0, Math.cos(t)) * r; return [c[0] + Math.cos(a) * k * s[0], c[1] + Math.sin(a) * k * s[1], c[2] + Math.sin(t) * r * s[2]]; }, lati, 3, { chiusa: true }); M.col = e; M.mm = m; }
