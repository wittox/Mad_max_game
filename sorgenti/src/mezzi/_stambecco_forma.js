// Le forme curve di Stambecco: pelli di lamiera, finestre con gli angoli tondi, parafanghi, travi, corna nodose e teschio di capra.
import { V, TIPO, lim, mix, sm, morbida, versoY } from '../attrezzi.js';
import { caso, rum } from '../rumore.js';

/** Numeri da a a b in n tratti. */
export const passi = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
/** Quote che passano da tutti i punti di b, con in mezzo tratti lunghi al massimo h. */
export const tratti = (b, h) => { const o = []; for (let i = 0; i < b.length - 1; i++) { const n = Math.max(1, Math.ceil((b[i + 1] - b[i]) / h - .001)); for (let k = i ? 1 : 0; k <= n; k++) o.push(mix(b[i], b[i + 1], k / n)); } return o; };
export const tuboC = (M, pt, r, seg = 7, n = 4, op) => M.tubo(morbida(pt, n), r, seg, op);
/** Tubo dritto teso fra due pezzi. Ha due anelli in più vicino ai capi: i vertici infilati negli altri pezzi stanno al buio, e senza quegli anelli l'ombra farebbe nero tutto il tubo. q = quanto dista l'anello dal capo */
export function tirante(M, a, b, r, seg = 6, q = .035) { const k = Math.min(.3, q / V.l(V.sub(b, a))); M.tubo([a, V.mix(a, b, k), V.mix(a, b, 1 - k), b], r, seg, { aperto: true }); }
/** Tavola o profilato dritto da a a b, con gli stessi anelli in più: hw mezza larghezza, hh mezza altezza. I capi restano aperti perché stanno dentro altri pezzi */
export function tavola(M, a, b, hw, hh, q = .04) { const d = V.n(V.sub(b, a)), l = V.n(V.x([0, 1, 0], d)), u = V.x(d, l), k = q / V.l(V.sub(b, a)), T = [0, k, 1 - k, 1], C = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]]; for (let e = 0; e < 4; e++) M.griglia((i, j) => { const [x, y] = C[(e + i) % 4]; return V.add(V.add(V.mix(a, b, T[j]), l, x), u, y); }, 1, 3); }
/** Piedino di un tirante: piastrina di lamiera appoggiata in p con la normale n e un dado di fianco al tubo, nella direzione lato */
export function piede(M, p, n, lato, r = .032) { const R = versoY(n); M.poli(passi(0, 5.49779, 7).map(a => V.add(p, R([Math.cos(a) * r, .005, Math.sin(a) * r]))), n); dado(M, V.add(V.add(p, n, .005), lato, r * .60), n, .0085); }

/** Lamiera vissuta: aggiunge a f le onde del metallo battuto e i bozzi. bozzi: [[x, y, z, raggio, profondità], ...]; onda = altezza delle onde */
export function vissuta(f, onda = .004, bozzi = [], seme = 0) {
  const batte = p => { let d = onda * (rum(p[2] * 3.1 + p[0] * 1.7 + seme, p[1] * 3.3 + p[0] * 2.1) + .45 * rum(p[2] * 8.7 - p[0] * 5 + seme, p[1] * 9.1 + p[0] * 4.3)); for (const [x, y, z, r, h] of bozzi) { const q = ((p[0] - x) ** 2 + (p[1] - y) ** 2 + (p[2] - z) ** 2) / (r * r); if (q < 5) d -= h * Math.exp(-q * 1.6) * (1 + .5 * rum(p[2] * 21, p[1] * 21)); } return d; };
  const g = (u, v) => { const p = f(u, v), e = .006, n = V.n(V.x(V.sub(f(u + e, v), f(u - e, v)), V.sub(f(u, v + e), f(u, v - e)))); return V.add(p, n, batte(p)); }; g.base = f; g.batte = batte; return g;
}
/** Pelle di lamiera: f(u, v) -> punto, sulle quote U e W. Le normali guardano anche oltre i bordi, così due pelli vicine non mostrano la giuntura.
 *  La faccia guarda verso (d/du) x (d/dv), op.gira la volta. op.salta(u, v): true dove c'è un buco. op.alza spinge fuori, op.colore(u, v, p) tinge. */
export function pelle(M, f, U, W, op = {}) {
  const nu = U.length, nv = W.length, s = op.gira ? -1 : 1, b = f.base || f, est = (A, i) => i < 0 ? A[0] - Math.min(.02, A[1] - A[0]) : i >= A.length ? A[A.length - 1] + Math.min(.02, A[A.length - 1] - A[A.length - 2]) : A[i], id = [], ec = M.col; let P = [];
  for (let i = -1; i <= nu; i++) { const r = []; for (let j = -1; j <= nv; j++) r.push(b(est(U, i), est(W, j))); P.push(r); }
  const nor = (i, j) => V.n(V.x(V.sub(P[Math.min(nu + 1, i + 1)][j], P[Math.max(0, i - 1)][j]), V.sub(P[i][Math.min(nv + 1, j + 1)], P[i][Math.max(0, j - 1)])));
  if (f.batte) P = P.map((r, i) => r.map((p, j) => V.add(p, nor(i, j), f.batte(p))));
  for (let i = 0; i < nu; i++) { id.push([]); for (let j = 0; j < nv; j++) { const p = P[i + 1][j + 1], n = V.per(nor(i + 1, j + 1), s); if (op.colore) M.col = op.colore(U[i], W[j], p); id[i].push(M.vert(op.alza ? V.add(p, n, op.alza) : p, n)); } } M.col = ec;
  for (let i = 0; i < nu - 1; i++) for (let j = 0; j < nv - 1; j++) { if (op.salta && op.salta((U[i] + U[i + 1]) / 2, (W[j] + W[j + 1]) / 2)) continue; const a = id[i][j], b = id[i + 1][j], c = id[i + 1][j + 1], d = id[i][j + 1]; if (s > 0) { M.tri(a, b, c); M.tri(a, c, d); } else { M.tri(a, c, b); M.tri(a, d, c); } }
}
/** Punto e normale della superficie f in (u, v). */
export function suPelle(f, u, v, gira) { const e = .004, b = f.base || f, p = b(u, v), n = V.n(V.x(V.sub(b(u + e, v), b(u - e, v)), V.sub(b(u, v + e), b(u, v - e)))); return { p: f.batte ? V.add(p, n, f.batte(p)) : p, n: gira ? V.per(n, -1) : n }; }
/** Orlo: striscia larga h che dal bordo di una lamiera scende verso l'interno (lo spessore che si vede). su(t 0..1) -> { p, n } */
export function orlo(M, su, n, h) { M.griglia((i, j) => { const { p, n: w } = su(i / n); return V.add(p, w, -h * j); }, n, 1, { gira: true }); }

/** Contorno di una finestra [u0, u1, v0, v1] con gli angoli tondi di raggio R: q = punto sul vetro, e = punto corrispondente sul rettangolo più largo di m, d = direzione verso fuori */
function contorno([u0, u1, v0, v1], R, m, n, lu, lv) {
  const o = [], lato = (a, b, k, d) => { for (let i = 0; i < k; i++) { const q = [mix(a[0], b[0], i / k), mix(a[1], b[1], i / k)]; o.push({ q, e: [q[0] + d[0] * m, q[1] + d[1] * m], d }); } }, ang = (c, a0) => { for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI / 2, d = [Math.cos(a), Math.sin(a)], k = (R + m) / Math.max(Math.abs(d[0]), Math.abs(d[1])); o.push({ q: [c[0] + d[0] * R, c[1] + d[1] * R], e: [c[0] + d[0] * k, c[1] + d[1] * k], d }); } }, P = Math.PI;
  lato([u0 + R, v0], [u1 - R, v0], lu, [0, -1]); ang([u1 - R, v0 + R], -P / 2); lato([u1, v0 + R], [u1, v1 - R], lv, [1, 0]); ang([u1 - R, v1 - R], 0); lato([u1 - R, v1], [u0 + R, v1], lu, [0, 1]); ang([u0 + R, v1 - R], P / 2); lato([u0, v1 - R], [u0, v0 + R], lv, [-1, 0]); ang([u0 + R, v0 + R], P); return o;
}
/** Finestra stampata nella lamiera: riempie il rettangolo attorno al vetro, con il labbro arrotolato e il ritorno verso l'interno. op.fondo quanto è spessa la parete, op.gomma con la guarnizione,
 *  op.interno = colore della cornice che chiude il lato di dentro (serve dove dietro c'è una seconda pelle), op.lu e op.lv punti per lato */
export function finestra(M, f, W, R, m, op = {}) {
  const c = contorno(W, R, m, op.n ?? 4, op.lu ?? 4, op.lv ?? 3), k = c.length, D = op.fondo ?? .036, al = op.alza || 0, b = f.base || f, S = c.map(({ q, d }) => { const { p, n } = suPelle(f, q[0], q[1]); return { p, n, e: V.n(V.sub(b(q[0] + d[0] * .01, q[1] + d[1] * .01), b(q[0] - d[0] * .01, q[1] - d[1] * .01))) }; });
  const giro = (id, s) => { for (let i = 0; i < k; i++) { const a = id[i], b = id[(i + 1) % k]; if (s > 0) { M.tri(a[0], b[0], b[1]); M.tri(a[0], b[1], a[1]); } else { M.tri(a[0], b[1], b[0]); M.tri(a[0], a[1], b[1]); } } }, in_ = (i, x, y) => { const { p, n, e } = S[i % k]; return V.add(V.add(p, e, x), n, y); };
  giro(c.map(({ e }, i) => { const { p, n } = suPelle(f, e[0], e[1]); return [M.vert(V.add(p, n, al), n), M.vert(V.add(S[i].p, S[i].n, al), S[i].n)]; }), 1);
  M.griglia((i, j) => in_(i, [.003, -.005, -.009][j], [.0008, .0068, -D][j] + (j < 2 ? al : 0)), k, 2, { chiusa: true });
  if (op.interno) { const em = M.mm, ec = M.col; M.vernice(op.interno, .20, .6); const cu = (W[0] + W[1]) / 2, cv = (W[2] + W[3]) / 2, ku = 1 + .024 / (W[1] - cu), kv = 1 + .020 / (W[3] - cv); giro(c.map(({ e }, i) => { const { p, n } = suPelle(b, cu + (e[0] - cu) * ku, cv + (e[1] - cv) * kv), g = V.per(n, -1); return [M.vert(V.add(p, n, -D - .006), g), M.vert(in_(i, -.009, -D), g)]; }), -1); M.mm = em; M.col = ec; }
  if (op.gomma) { const em = M.mm, ec = M.col; M.gomma(.016, .7); M.griglia((i, j) => in_(i, j ? -.021 : -.007, j ? -.010 : -.001), k, 1, { chiusa: true }); M.mm = em; M.col = ec; }
}

/** Lamiera a sezione curva trascinata lungo un profilo visto di fianco. via: [[z, y], ...] da davanti a dietro passando sopra; sez: [[x, h], ...] dal bordo interno a quello esterno, h = quanto sporge dal profilo; fuori = -1 se la via va da dietro in avanti.
 *  Restituisce la superficie f(u 0..1 attraverso, v 0..1 lungo); f.u = quote u dei punti della sezione. */
export function sagoma(via, sez, fuori = 1) {
  const quote = C => { const L = [0]; for (let i = 1; i < C.length; i++) L.push(L[i - 1] + V.l(V.sub(C[i], C[i - 1]))); return L.map(x => x / L[L.length - 1]); }, passo = (C, n) => { const L = quote(C), o = []; let k = 1; for (let i = 0; i <= n; i++) { const s = i / n; while (k < C.length - 1 && L[k] < s) k++; o.push(V.mix(C[k - 1], C[k], (s - L[k - 1]) / (L[k] - L[k - 1]))); } return o; };
  const n = 80, cs = morbida(sez.map(([x, h]) => [x, h, 0]), 6), qs = quote(cs), A = passo(morbida(via.map(([z, y]) => [0, y, z]), 8), n), B = passo(cs, n * 2), N = A.map((_, i) => { const d = V.n(V.sub(A[Math.min(n, i + 1)], A[Math.max(0, i - 1)])); return [0, -d[2] * fuori, d[1] * fuori]; });
  const a = (C, t) => { const m = C.length - 1, x = t * m, i = lim(Math.floor(x), 0, m - 1); return V.mix(C[i], C[i + 1], x - i); }, f = (u, v) => { const p = a(A, v), s = a(B, u), o = a(N, v); return [s[0], p[1] + o[1] * s[1], p[2] + o[2] * s[1]]; }; f.u = sez.map((_, i) => qs[Math.min(qs.length - 1, i * 6)]); return f;
}
/** Trave scatolata con gli spigoli smussati lungo dei punti [y, z] a x fissa: hw mezza larghezza, hh mezza altezza */
export function trave(M, x, pt, hw, hh, n = 3) {
  const C = morbida(pt.map(([y, z]) => [x, y, z]), n), m = C.length - 1, k = hw * .28, q = [[-hw, -hh + k], [-hw + k, -hh], [hw - k, -hh], [hw, -hh + k], [hw, hh - k], [hw - k, hh], [-hw + k, hh], [-hw, hh - k]], g = C[0][2] < C[m][2], f = (i, j) => { const t = V.n(V.sub(C[Math.min(m, j + 1)], C[Math.max(0, j - 1)])), [a, b] = q[i % 8]; return V.add(V.add(C[j], [0, t[2], -t[1]], b), [1, 0, 0], a); };
  for (let i = 0; i < 8; i++) M.griglia((a, j) => f(i + a, j), 1, m, { gira: !g }); for (const j of [0, m]) M.poli(q.map((_, i) => f(i, j)), [0, 0, (j ? 1 : -1) * (g ? 1 : -1)]);
}
/** Dado esagonale a spigoli vivi, leggero: da usare a manciate. Quelli grossi hanno la rondella */
export function dado(M, p, n, r = .011) {
  n = V.n(n); const R = versoY(n), P = (a, q, h) => V.add(p, R([Math.cos(a) * q, h, Math.sin(a) * q])), k = 1.0472, q = [0, 1, 2, 3, 4, 5]; if (r > .0115) M.poli(q.map(i => P(i * k, r * 1.75, r * .18)), n);
  for (const i of q) M.poli([P(i * k, r * 1.1, 0), P(i * k + k, r * 1.1, 0), P(i * k + k, r * 1.05, r), P(i * k, r * 1.05, r)], R([Math.cos(i * k + k / 2), 0, Math.sin(i * k + k / 2)])); M.poli(q.map(i => P(i * k, r * 1.05, r)), n);
}

/** Corno di stambecco: davanti largo e piatto con i nodi in rilievo, dietro stretto e liscio. punti: linea di mezzo dalla base alla punta; fr: dove guarda il davanti alla base; r: raggio alla base; op.liscio: sotto questa quota niente nodi (dove stringe il collare).
 *  Restituisce la funzione che dà centro, assi e raggio a una quota t 0..1, per attaccarci fasce e tiranti */
const giroCorno = a => { const c = Math.cos(a), s = Math.sin(a), e = c > 0 ? 3 : 1.75, w = Math.pow(Math.pow(Math.abs(c), e) + Math.pow(Math.abs(s), e), -1 / e); return [c * w * (c > 0 ? .90 : 1.24), s * w * .86]; };
export function cornoNodoso(M, punti, fr, r, op = {}) {
  const C = morbida(punti, 7), n = C.length - 1, N = op.nodi ?? 16, seg = op.seg ?? 14, rd = caso(op.seme ?? 11), L = [0]; for (let i = 1; i <= n; i++) L.push(L[i - 1] + V.l(V.sub(C[i], C[i - 1])));
  let F = fr; const A = C.map((c, i) => { const t = V.n(V.sub(C[Math.min(n, i + 1)], C[Math.max(0, i - 1)])), s = V.n(V.x(F, t)); F = V.x(t, s); return { t, s, f: F }; });
  const forma = t => r * (.985 * (1 - .30 * t - .70 * Math.pow(t, 3.1)) + .015), dove = t => { const s = lim(t, 0, 1) * L[n]; let k = 1; while (k < n && L[k] < s) k++; const w = (s - L[k - 1]) / (L[k] - L[k - 1] || 1), a = A[k - 1], b = A[k]; return { c: V.mix(C[k - 1], C[k], w), t: V.n(V.mix(a.t, b.t, w)), s: V.n(V.mix(a.s, b.s, w)), f: V.n(V.mix(a.f, b.f, w)), r: forma(lim(t, 0, 1)) }; };
  // sei righe per nodo; i nodi si infittiscono verso la punta, che resta liscia
  const T = [], G = [], Q = [], fine = .90, dn = k => fine * (1 - Math.pow(1 - k / N, 1.22)); for (let k = 0; k < N; k++) { const a = dn(k), b = dn(k + 1), alt = .78 + .5 * rd(), tl = (rd() - .5) * .5; for (const q of [0, .22, .34, .46, .58, .80]) { const t = mix(a, b, q); T.push(t); G.push(t < (op.liscio ?? 0) ? 0 : alt * Math.exp(-(((q - .40) / .145) ** 2))); Q.push(tl); } } for (const t of [fine, .93, .96, .985, 1]) { T.push(t); G.push(0); Q.push(0); }
  const R = T.map(dove), em = M.mm, ec = M.col, cB = op.base ?? [.43, .325, .215], cM = [.29, .21, .14], cP = op.punta ?? [.085, .062, .048], dav = i => sm(-.35, .45, Math.cos(i / seg * 6.28318)); M.mat(cB, .55, 0, .3, TIPO.OSSO);
  M.griglia((i, j) => { const [y0, x0] = giroCorno(i / seg * 6.28318), { c: o, s: S, f, t, r: q } = R[j], c = Math.cos(i / seg * 6.28318), g = G[j] * dav(i) * (.185 + .07 * Math.abs(x0)) + .012 * Math.sin(i * 2.7 + j * .21); return V.add(V.add(V.add(o, f, (y0 + g * Math.max(0, c + .25)) * q), S, x0 * (1 + g * .55) * q), t, G[j] * dav(i) * Q[j] * x0 * q * .5); }, seg, T.length - 1,
    { chiusa: true, gira: true, colore: (i, j) => { const t = T[j], b = t < .55 ? V.mix(cB, cM, t / .55) : V.mix(cM, cP, sm(.55, .97, t)); return V.per(b, (t >= fine ? .9 : mix(.80, .46 + .80 * Math.min(1, G[j]), dav(i))) * (1 + .10 * Math.sin(i * 4.1 + j * .5))); } });
  M.mm = em; M.col = ec; return dove;
}
/** Fascia di lamiera che stringe il corno fra le quote t0 e t1, spessa k (parte del raggio). dove = ciò che restituisce cornoNodoso; fondo: true chiude la base come un bicchiere */
export function fascia(M, dove, t0, t1, k, n = 16, fondo) { const q = [[0, fondo ? -1 : 0], [0, 1], [.5, 1], [1, 1], [1, 0]].map(([w, e]) => ({ ...dove(mix(t0, t1, w)), e })); M.griglia((i, j) => { const { c, s, f, r, e } = q[j], [y, x] = giroCorno(i / n * 6.28318), g = e < 0 ? .001 : r * (1 + k * (e ? 1 : -.2)); return V.add(V.add(c, f, y * g + (y > 0 && e > 0 ? r * k * .5 : 0)), s, x * g); }, n, 4, { chiusa: true, gira: true }); }

/** Teschio di capra lungo 1 (il muso guarda +Z, la fronte +Y): fronte bombata, orbite sporgenti di lato, naso lungo e aperto, moncherini delle corna. */
export function teschioCapra(M, c, rot, s) {
  M.con(c, rot, s, () => {
    const em = M.mm, ec = M.col, B = [.60, .52, .39], NA = 28, NT = 26, I = (t, x) => { let i = 1; while (i < t.length - 1 && x > t[i][0]) i++; const a = t[i - 1], b = t[i]; return mix(a[1], b[1], sm(0, 1, (x - a[0]) / (b[0] - a[0]))); };
    const lar = [[0, .001], [.010, .080], [.042, .135], [.13, .175], [.24, .185], [.34, .20], [.42, .185], [.52, .125], [.66, .088], [.80, .068], [.92, .062], [1, .006]], su = [[0, .001], [.010, .072], [.05, .125], [.14, .185], [.26, .205], [.36, .175], [.48, .125], [.64, .092], [.78, .062], [.90, .034], [1, .004]], giu = [[0, .001], [.010, .032], [.06, .062], [.18, .09], [.36, .115], [.52, .115], [.68, .085], [.84, .045], [1, .003]];
    // cavità: orbita di lato e apertura del naso in alto davanti
    const occ = (t, a) => ((t - .385) / .070) ** 2 + ((a - .42) / .36) ** 2, nas = (t, a) => ((t - .83) / .12) ** 2 + ((Math.abs(a) - 1.5708) / .55) ** 2, T = j => j < 4 ? [0, .010, .042, .085][j] : mix(.085, 1, Math.pow((j - 3) / (NT - 3), .97)), ang = i => { const a = i / NA * 6.28318; return [a, Math.atan2(Math.sin(a), Math.abs(Math.cos(a)))]; };
    M.osso(B, .62); M.griglia((i, j) => { const [a, aa] = ang(i), t = T(j), x = Math.cos(a), y = Math.sin(a), o = occ(t, aa), na = y > 0 ? nas(t, aa) : 9, l = I(lar, t), orl = .055 * Math.exp(-((Math.sqrt(o) - 1.22) ** 2) * 9), f = 1 - .62 * Math.exp(-o * 1.1) - .10 * Math.exp(-(((t - .60) / .10) ** 2 + ((aa - .2) / .45) ** 2)), px = Math.sign(x) * (Math.pow(Math.abs(x), .86) * l * f + orl * Math.abs(x)), py = y > 0 ? Math.pow(y, .85) * I(su, t) * (1 - .80 * Math.exp(-na * 1.3)) + orl * .5 * y : -Math.pow(-y, .8) * I(giu, t); return [px, py + (y > 0 ? .004 * Math.sin(t * 31 + aa * 5) : 0), t]; }, NA, NT,
      { chiusa: true, normale: (p, n) => p[2] < 1e-6 ? [0, 0, -1] : n, colore: (i, j) => { const [a, aa] = ang(i), t = T(j), k = Math.exp(-occ(t, aa) * .9) * 1.5 + (Math.sin(a) > 0 ? Math.exp(-nas(t, aa)) * 1.35 : 0), sut = Math.exp(-(((Math.abs(aa) - 1.5708) / .06) ** 2)) * sm(.1, .2, t) * .35; return V.per(V.mix(B, [.035, .026, .020], Math.min(1, k + sut)), .88 + .12 * Math.sin(t * 37 + i * 1.7)); } });
    // arcata sotto l'occhio, denti di sopra, moncherini segati delle corna con l'anima scura
    M.due(() => { M.tubo(morbida([[.155, -.02, .52], [.215, .015, .42], [.205, .03, .30], [.165, .02, .20]], 3), t => .020 - .006 * t, 6); M.osso([.62, .53, .37], .45); for (let q = 0; q < 4; q++) { const t = .48 + q * .070; M.scatola([I(lar, t) * .62, -I(giu, t) - .006, t], [.015, .026, .030], .007); }
      M.osso([.40, .32, .23], .7); M.tornio([[.066, 0], [.058, .06], [.052, .155], [.047, .160], [.036, .150], [.0004, .148]], 9, [.085, .155, .20], V.n([.42, .72, -.62])); });
    M.mm = em; M.col = ec;
  });
}
