// Le forme di Trampoli (id stambecco): pelli di lamiera curva, finestre con gli angoli tondi, parafanghi, travi; la vernice bruciata dal sole; la parabola di specchi spezzati
// e gli attrezzi della vedetta (cannocchiale, sirena, fari, manometri, corda, cassetta dei ferri).
import { V, TIPO, lim, mix, sm, morbida, versoY } from '../attrezzi.js';
import { rum, caso } from '../rumore.js';
import { asta, trave as barra } from '../grandi.js';

/** Numeri da a a b in n tratti. */
export const passi = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
/** Quote che passano da tutti i punti di b, con in mezzo tratti lunghi al massimo h. */
export const tratti = (b, h) => { const o = []; for (let i = 0; i < b.length - 1; i++) { const n = Math.max(1, Math.ceil((b[i + 1] - b[i]) / h - .001)); for (let k = i ? 1 : 0; k <= n; k++) o.push(mix(b[i], b[i + 1], k / n)); } return o; };
export const tuboC = (M, pt, r, seg = 7, n = 4, op) => M.tubo(morbida(pt, n), r, typeof r === 'number' && r < .03 ? Math.min(seg, 5 + (r > .018)) : seg, op);
/** Tubo dritto teso fra due pezzi. Ha due anelli in più vicino ai capi: i vertici infilati negli altri pezzi stanno al buio, e senza quegli anelli l'ombra farebbe nero tutto il tubo. q = quanto dista l'anello dal capo */
export function tirante(M, a, b, r, seg = 6, q = .035) { const k = Math.min(.3, q / V.l(V.sub(b, a))); M.tubo([a, V.mix(a, b, k), V.mix(a, b, 1 - k), b], r, r < .025 ? Math.min(seg, 5) : seg, { aperto: true }); }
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

// ------------------------------------------------------------------ materiali e vernice cotta dal sole
/** Esegue f e rimette il materiale com'era */
export const tieni = (M, f) => { const e = M.mm, c = M.col; f(); M.mm = e; M.col = c; };
/** Rumore nello spazio: k macchie al metro */
export const chiazza = (p, s, k) => rum(p[2] * k + s + p[0] * k * .7, p[1] * k * 1.1 + p[0] * k * 1.3 - s * .37);
/** Lamiera senza più vernice: grafite che vira al bruno della ruggine vecchia e, dove la sabbia ha lavorato di più, al grigio del ferro. chiaro: quanto è sabbiata (0..1) */
export function fondo(p, s = 0, chiaro = 0) { const a = sm(-.35, .45, chiazza(p, s + 1, 1.6) + .4 * chiazza(p, s + 7, 5)), b = Math.min(1, sm(.10, .55, chiazza(p, s + 13, 2.7) + .5 * chiazza(p, s + 5, 8)) + chiaro); return V.mix(V.mix([.040, .037, .035], [.078, .051, .036], a), [.135, .126, .112], b); }
/** Lamiera con un resto di vernice col che sfuma nel nudo, come la lascia il sole: quanta (0..1) ne resta, seme, chiaro come in fondo */
export function stinta(p, s, col, quanta = .3, chiaro = 0) { const q = sm(-.10, .30, chiazza(p, s + 21, 1.5) + .55 * chiazza(p, s + 3, 4.5) + .25 * chiazza(p, s + 17, 9) - mix(.42, -.30, quanta)); return V.mix(fondo(p, s, chiaro), V.per(col, .84 + .30 * chiazza(p, s + 4, 5)), q * .88); }
/** Esegue f e poi brucia al sole la vernice di quello che ha disegnato: ne resta "quanta" (0..1), a chiazze, e attorno ai punti salva = [[x, y, z, raggio], ...]; il resto torna lamiera. Vetri, gomma e ferro restano com'erano */
export function bruciata(M, f, op = {}) {
  const k0 = M.p.length / 3; f(); const s = op.seme ?? 1, g = mix(.45, -.35, op.quanta ?? .35), spento = op.spento ?? .72;
  for (let k = k0; k < M.p.length / 3; k++) {
    if (M.m[k * 4 + 3] > .1) continue; const p = [M.p[k * 3], M.p[k * 3 + 1], M.p[k * 3 + 2]], c = [M.c[k * 3], M.c[k * 3 + 1], M.c[k * 3 + 2]], r0 = M.m[k * 4 + 2]; let q = chiazza(p, s, 2.6) + .5 * chiazza(p, s + 9, 7) - g; for (const [x, y, z, r] of op.salva || []) q += .9 * Math.exp(-((p[0] - x) ** 2 + (p[1] - y) ** 2 + (p[2] - z) ** 2) / (r * r)); q = sm(-.06, .16, q);
    const l = (c[0] + c[1] + c[2]) / 3, v = c.map(x => mix(l, x, .80) * spento), d = V.mix(fondo(p, s, op.chiaro), v, q); for (let e = 0; e < 3; e++) M.c[k * 3 + e] = d[e]; M.m[k * 4] = Math.max(M.m[k * 4], .58); M.m[k * 4 + 2] = mix(.16, .24, q) + .30 * Math.max(0, r0 - .42);
  }
}
/** Esegue f con ogni punto spostato da g (le normali restano le stesse: serve per piegare di poco un pezzo già pronto) */
export function sposta(M, g, f) { const t = M.tr; M.tr = { p: t ? p => t.p(g(p)) : g, n: t ? t.n : n => n }; f(); M.tr = t; }
/** Esegue f e poi aggiunge il rovescio delle sue facce, in lamiera arrugginita di colore col: serve ai pannelli aperti, che si vedono anche da dietro. Le facce più piccole di a metri quadrati non si foderano */
export function fodera(M, f, col, a = .0012) {
  const i0 = M.i.length; f(); const i1 = M.i.length, id = new Map(), P = k => [M.p[k * 3], M.p[k * 3 + 1], M.p[k * 3 + 2]];
  tieni(M, () => {
    M.vernice(col, .45, .75); const v = k => { let q = id.get(k); if (q === undefined) { q = M.p.length / 3; for (let e = 0; e < 3; e++) { const n = -M.n[k * 3 + e]; M.p.push(M.p[k * 3 + e] + n * .005); M.n.push(n); } M.c.push(...M.col); M.m.push(...M.mm); id.set(k, q); } return q; };
    for (let t = i0; t < i1; t += 3) { const [x, y, z] = [M.i[t], M.i[t + 1], M.i[t + 2]]; if (V.l(V.x(V.sub(P(y), P(x)), V.sub(P(z), P(x)))) / 2 > a) M.i.push(v(x), v(z), v(y)); }
  });
}
/** Nastro piatto lungo i punti P, largo w, faccia verso n (un versore o uno per punto); si vede da tutte e due le parti solo se il materiale è di tipo GOMMA */
export function nastro(M, P, n, w) { const m = P.length - 1, N = k => Array.isArray(n[0]) ? n[k] : n, L = P.map((p, k) => { const d = V.n(V.sub(P[Math.min(m, k + 1)], P[Math.max(0, k - 1)])), l = V.n(V.x(N(k), d)); return [M.vert(V.add(p, l, -w / 2), N(k)), M.vert(V.add(p, l, w / 2), N(k))]; }); for (let k = 0; k < m; k++) { M.tri(L[k][0], L[k + 1][0], L[k + 1][1]); M.tri(L[k][0], L[k + 1][1], L[k][1]); } }

// ------------------------------------------------------------------ parabola di specchi: un eliografo. Di giorno manda lampi di sole a chilometri e nel fuoco bolle l'acqua
/** Taglia il poligono convesso q (2D) con la retta n . p = c e restituisce le due parti */
const taglia = (q, n, c) => { const A = [], B = []; q.forEach((p, i) => { const e = q[(i + 1) % q.length], a = p[0] * n[0] + p[1] * n[1] - c, b = e[0] * n[0] + e[1] * n[1] - c; (a <= 0 ? A : B).push(p); if (a * b < 0) { const t = a / (a - b), m = [mix(p[0], e[0], t), mix(p[1], e[1], t)]; A.push(m); B.push(m); } }); return [A, B]; };
const mezzo = q => q.reduce((s, p) => [s[0] + p[0] / q.length, s[1] + p[1] / q.length], [0, 0]), grande = q => Math.abs(q.reduce((s, p, i) => { const e = q[(i + 1) % q.length]; return s + p[0] * e[1] - e[0] * p[1]; }, 0)) / 2;
/** Vetro spezzato: divide il poligono q in schegge di circa a metri quadrati con tagli dritti, ognuno di traverso al lato lungo */
function spezza(q, a, rd) {
  if (grande(q) < a * (.75 + 1.0 * rd())) return [q]; let d = [1, 0], m = 0; for (let i = 0; i < q.length; i++) for (let j = i + 1; j < q.length; j++) { const x = q[j][0] - q[i][0], y = q[j][1] - q[i][1], l = Math.hypot(x, y); if (l > m) { m = l; d = [x / l, y / l]; } }
  const g = Math.atan2(d[1], d[0]) + (rd() - .5) * 1.1, n = [Math.cos(g), Math.sin(g)], c = mezzo(q), [A, B] = taglia(q, n, c[0] * n[0] + c[1] * n[1] + (rd() - .5) * m * .30); return A.length < 3 || B.length < 3 ? [q] : [...spezza(A, a, rd), ...spezza(B, a, rd)];
}
/** Forma del piatto: distanza q dal centro (in raggi) -> profondità (in raggi). Il fuoco sta a FUOCO raggi dal perno */
const conca = q => .20 + .36 * q * q; export const FUOCO = .894;
/** Il piatto: maglia di ferro con le costole dietro e, davanti, le schegge di specchio legate con il fil di ferro. Origine nel perno, guarda +Z, raggio R. op: a (quanto è grande una scheggia), seme, interi: specchietti interi messi sopra, [[angolo, distanza, tipo, giro], ...] con tipo 'tondo' | 'abitacolo' | 'camion' */
export function piattoSpecchi(M, R, op = {}) {
  tieni(M, () => {
    const rd = caso(op.seme ?? 5), P = (t, q, d = 0) => [Math.cos(t) * q * R, Math.sin(t) * q * R, R * conca(q) + d], N = (u, v) => V.n([-.72 * u / R, -.72 * v / R, 1]), giro = 28, T = 6.28318;
    // specchi: vetro argentato, qualcuno brunito dagli anni, lamiera lucidata a mano, vetro nero dietro
    const tipi = [() => M.mat(V.per([.62, .64, .65], .78 + .22 * rd()), .055, 1, 0, TIPO.GOMMA), () => M.mat([.36, .315, .25], .16, 1, 0, TIPO.GOMMA), () => M.mat(V.per([.50, .465, .42], .8 + .25 * rd()), .25, 1, .02, TIPO.FERRO), () => M.mat([.028, .034, .036], .07, .1, 0, TIPO.GOMMA)], quale = [0, 0, 0, 0, 2, 0, 0, 1, 0, 2, 0, 0, 3, 0, 1, 0, 0, 2], lega = [];
    const metti = (q, k) => { const c = mezzo(q), n = V.n(V.add(N(...c), [(rd() - .5) * .10, (rd() - .5) * .10, 0])), z0 = R * conca(Math.hypot(...c) / R) + .013, S = q.map(p => { const x = c[0] - p[0], y = c[1] - p[1], l = Math.hypot(x, y) || 1, u = p[0] + x / l * .0065, v = p[1] + y / l * .0065; return [u, v, z0 - (n[0] * (u - c[0]) + n[1] * (v - c[1])) / n[2]]; }); tipi[quale[k % quale.length]](); M.poli(S, n); M.gomma(.045, .85); M.poli(S.map(p => V.add(p, n, -.004)), V.per(n, -1)); return { S, n }; };
    let k = Math.floor(rd() * 9); const spicchi = 7, a0 = rd() * T; for (let s = 0; s < spicchi; s++) { const a = a0 + s / spicchi * T, b = a + T / spicchi, C = [[Math.cos(b) * R * .17, Math.sin(b) * R * .17], [Math.cos(a) * R * .17, Math.sin(a) * R * .17], ...passi(a, b, 4).map(t => [Math.cos(t) * R * .985, Math.sin(t) * R * .985])]; for (const q of spezza(C, op.a ?? .020, rd)) { if (rd() < .06) continue; const { S, n } = metti(q, k++), i = Math.floor(rd() * S.length); if (S.length > 2) lega.push([V.mix(S[i], S[(i + 1) % S.length], .3 + .4 * rd()), mezzo(S), n]); } }
    // legature di filo, e sei fili tesi da un bordo all'altro
    M.mat([.16, .15, .14], .5, .6, 0, TIPO.GOMMA); for (const [p, c, n] of lega) { const d = V.n([p[0] - c[0], p[1] - c[1], 0]); nastro(M, [V.add(V.add(p, d, -.017), n, .004), V.add(V.add(p, d, .004), n, .007), V.add(V.add(p, d, .020), n, .002)], n, .0046); }
    for (let j = 0; j < 6; j++) { const a = a0 + j * 1.13, b = a + 2.2 + .7 * rd(), A = [Math.cos(a), Math.sin(a)], B = [Math.cos(b), Math.sin(b)]; nastro(M, passi(0, 1, 7).map(t => { const u = mix(A[0], B[0], t), v = mix(A[1], B[1], t); return [u * R, v * R, R * conca(Math.hypot(u, v)) + .021]; }), passi(0, 1, 7).map(t => N(mix(A[0], B[0], t) * R, mix(A[1], B[1], t) * R)), .0042); }
    // specchietti interi, ognuno con la sua cornice
    for (const [t, q, tipo, g] of op.interi || []) { const c = P(t, q, .030), n = N(c[0], c[1]), u = V.n(V.x([Math.sin(g || 0), Math.cos(g || 0), 0], n)), w = V.x(n, u), Q = (x, y, h) => V.add(V.add(V.add(c, u, x), w, y), n, h), [a, b, m, cor] = { tondo: [.098, .098, 14, 0], abitacolo: [.118, .036, 0, 1], camion: [.082, .165, 0, 2] }[tipo], C = m ? passi(0, T, m).slice(0, m).map(e => [Math.cos(e) * a, Math.sin(e) * b]) : [[-a, -b * .8], [-a * .9, -b], [a * .9, -b], [a, -b * .8], [a, b * .8], [a * .9, b], [-a * .9, b], [-a, b * .8]], l = C.length;
      cor === 0 ? M.cromo(.25) : cor === 1 ? M.gomma(.025, .5) : M.vernice([.07, .055, .045], .4, .6); for (let i = 0; i < l; i++) { const j = (i + 1) % l, e = V.n(V.add(V.per(u, C[i][0] + C[j][0]), w, C[i][1] + C[j][1])), f = (z, s, h) => Q(C[z][0] * s, C[z][1] * s, h); M.poli([f(i, 1.09, -.022), f(j, 1.09, -.022), f(j, 1.07, .010), f(i, 1.07, .010)], e); M.poli([f(i, 1.07, .010), f(j, 1.07, .010), f(j, .98, .006), f(i, .98, .006)], V.add(n, e, -.2)); } tipi[0](); M.poli(C.map(([x, y]) => Q(x * .985, y * .985, .0062)), n); M.gomma(.03, .8); M.poli(C.map(([x, y]) => Q(x * 1.08, y * 1.08, -.022)), V.per(n, -1)); }
    // bordo di tubo, anelli e raggi della maglia, costole dietro
    M.ferro(.45, [.17, .155, .14], .55); M.tubo(passi(0, T, giro).map(t => P(t, 1)), R * .017, 5, { aperto: true }); M.mat([.085, .072, .062], .75, .3, 0, TIPO.GOMMA); for (const q of [.40, .70]) nastro(M, passi(0, T, giro).map(t => P(t, q, .002)), passi(0, T, giro).map(t => N(Math.cos(t) * q * R, Math.sin(t) * q * R)), .026); for (let j = 0; j < 14; j++) { const t = j / 14 * T; nastro(M, [.15, .5, 1].map(q => P(t, q, .001)), [.15, .5, 1].map(q => N(Math.cos(t) * q * R, Math.sin(t) * q * R)), .017); }
    M.ferro(.55, [.13, .115, .10], .6); for (let j = 0; j < 9; j++) { const t = (j + .3) / 9 * T, A = [Math.cos(t) * R * .15, Math.sin(t) * R * .15, R * .10], B = P(t, .60, -R * .075), C = P(t, .97, -R * .028); asta(M, A, B, R * .017, 4); asta(M, B, C, R * .014, 4); asta(M, B, P(t, .60, 0), R * .010, 3); } M.tubo(passi(0, T, 18).map(t => P(t, .60, -R * .075)), R * .010, 4, { aperto: true });
    // mozzo: il tamburo del freno di un'auto
    M.ferro(.5, [.15, .14, .13]); M.tornio([[.0004, -R * .02], [R * .10, -R * .02], [R * .105, R * .05], [R * .195, R * .085], [R * .205, R * .125], [R * .20, R * conca(0) - .004], [R * .17, R * conca(0) + .012], [R * .075, R * conca(0) + .016], [R * .07, R * conca(0) + .034], [.0004, R * conca(0) + .036]], 14, [0, 0, 0], [0, 0, 1]); M.cromo(.35); for (let j = 0; j < 5; j++) { const t = j / 5 * T + .2; dado(M, [Math.cos(t) * R * .125, Math.sin(t) * R * .125, R * conca(0) + .014], [0, 0, 1], .012); }
  });
}
/** Corona da moto nel piano perpendicolare ad asse, con i denti, i buchi per alleggerirla e lo spessore. c centro, r raggio, n denti */
export function corona(M, c, asse, r, n = 18, sp = .008) { const a = V.n(asse), u = V.n(Math.abs(a[1]) > .9 ? V.x(a, [1, 0, 0]) : V.x([0, 1, 0], a)), w = V.x(a, u), C = Array.from({ length: n * 2 }, (_, i) => { const t = i / (n * 2) * 6.28318, q = i % 2 ? r * .90 : r * 1.06; return [Math.cos(t) * q, Math.sin(t) * q]; }), B = r > .07 ? [0, 1, 2, 3, 4].map(k => Array.from({ length: 6 }, (_, i) => { const t = k * 1.2566, e = i / 6 * 6.28318; return [Math.cos(t) * r * .58 + Math.cos(e) * r * .20, Math.sin(t) * r * .58 + Math.sin(e) * r * .20]; })) : []; M.piastra(C, sp, c, u, w, { buchi: B, smusso: 0 }); }

// ------------------------------------------------------------------ gli attrezzi della vedetta
/** Faro a lampadina: guscio, ghiera, vetro e griglia di tondino. c centro del vetro, d direzione, r raggio. op: col (guscio), sbarre (quante per verso), lati, staffa (punto dove è fissato), cromo ruggine della ghiera */
export function fanale(M, c, d, r, op = {}) {
  tieni(M, () => {
    const n = V.n(d), R = versoY(n), L = op.lati ?? 12; M.vernice(op.col || [.050, .044, .040], .28, .55); M.tornio([[.0003, -r * 1.12], [r * .55, -r * .98], [r * .94, -r * .42], [r, 0]], L, c, n); M.cromo(op.cromo ?? .30); M.tornio([[r, -r * .06], [r * 1.12, -r * .01], [r * 1.11, r * .11], [r * .94, r * .07]], L, c, n);
    M.mat([.27, .262, .235], .10, .60, 0, TIPO.FARO); M.tornio([[r * .95, r * .04], [r * .55, r * .17], [.0003, r * .215]], L, c, n);
    const m = op.sbarre ?? 0; if (m) { M.ferro(.45, [.12, .11, .10]); for (const g of [0, 1]) for (let k = 0; k < (g ? Math.max(1, m - 1) : m); k++) { const w = ((k + .5) / (g ? Math.max(1, m - 1) : m) * 2 - 1) * r * .86, l = Math.sqrt(r * r * 1.17 - w * w), Q = s => { const u = s * l, h = r * (.13 + .19 * (1 - s * s)); return V.add(c, R(g ? [u, h, w] : [w, h + r * .02, u])); }; M.tubo([Q(-1), Q(-.45), Q(.45), Q(1)], r * .038, 4, { aperto: true }); } }
    if (op.staffa) { M.ferro(.5, [.13, .12, .11]); tirante(M, V.add(c, n, -r * .55), op.staffa, Math.max(.009, r * .12), 6, .03); }
  });
}
/** Cannocchiale d'ottone a tre canne, con il corpo fasciato di cuoio: origine nel perno, guarda +Z, lungo l */
export function cannocchiale(M, l = .66) {
  tieni(M, () => { const r = l * .055, ott = () => M.mat([.185, .130, .066], .32, .95, .20, TIPO.FERRO), Z = [0, 0, 1], T = (prof, s = 10) => M.tornio(prof.map(([q, h]) => [q * r, h * l]), s, [0, 0, 0], Z);
    ott(); T([[1.02, .30], [1.22, .31], [1.24, .47], [1.36, .475], [1.36, .52], [1.12, .52], [1.10, .485]], 12); M.mat([.030, .034, .040], .05, .8, 0, TIPO.GOMMA); T([[1.12, .487], [.6, .497], [.0004, .50]], 12); M.stoffa([.085, .045, .025], .55); T([[1.06, -.06], [1.09, -.055], [1.09, .295], [1.05, .305]]); ott(); T([[.84, -.10], [1.12, -.095], [1.12, -.055], [1.06, -.052]]); T([[.80, -.30], [.80, -.095]]); T([[.62, -.315], [.90, -.31], [.90, -.285], [.80, -.282]]); T([[.60, -.46], [.60, -.31]]); M.gomma(.02, .5); T([[.0004, -.485], [.45, -.485], [.86, -.50], [.88, -.485], [.72, -.45], [.60, -.448]]); });
}
/** Sirena a manovella: tamburo con le feritoie, scatola degli ingranaggi, manovella a destra e maniglia sopra. Origine nel piede, suona verso +Z. s scala (1 = tamburo largo 24 cm) */
export function sirena(M, s = 1, col = [.080, .030, .022]) {
  M.con([0, 0, 0], null, s, () => tieni(M, () => {
    const y = .155, c = [0, y, 0]; M.vernice(col, .30, .5); M.tornio([[.0004, -.085], [.060, -.085], [.066, -.040], [.118, -.030], [.120, -.020], [.120, .070], [.112, .082], [.060, .100], [.034, .118], [.0004, .120]], 14, c, [0, 0, 1]);
    M.gomma(.008, .95); for (let k = 0; k < 14; k++) { const a = (k + .5) / 14 * 6.28318, d = [Math.cos(a), Math.sin(a), 0], w = [-d[1], d[0], 0]; M.poli([[-1, -.004], [1, -.004], [1, .054], [-1, .054]].map(([u, z]) => V.add(V.add([0, y, z], d, .1198), w, u * .0145)), d); }
    M.ferro(.35, [.17, .16, .15]); M.scatola([0, y - .01, -.115], [.050, .062, .034], .008); M.scatola([0, .012, -.04], [.085, .012, .085], .004); for (const g of [-1, 1]) barra(M, [g * .055, .02, -.04], [g * .040, y - .09, -.04], .012, .05, [0, 0, 1], false); M.tubo([[0, y + .05, -.11], [0, y + .165, -.10], [0, y + .175, .02], [0, y + .115, .035]], .010, 5, { aperto: true });
    M.cromo(.35); M.tubo([[.045, y - .02, -.115], [.085, y - .02, -.115], [.098, y - .145, -.115], [.120, y - .150, -.115]], .0085, 5); M.mat([.15, .085, .042], .7, 0, 0, TIPO.OSSO); M.tornio([[.0004, 0], [.014, .004], [.018, .045], [.014, .084], [.0004, .088]], 7, [.118, y - .150, -.115], [1, 0, 0]);
  }));
}
/** Manometro, altimetro o bussola: quadrante color crema dietro al vetro, ghiera d'ottone. c centro sul pannello, faccia +Z, raggio r, a angolo della lancetta. op: tacche, rosso (settore pericoloso, da a), seconda (angolo di un'altra lancetta corta), ghiera */
export function quadrante(M, c, r, a, op = {}) {
  tieni(M, () => {
    const q = (x, y, z) => V.add(c, [x, y, z]), Z = [0, 0, 1], T = 6.28318; op.ghiera === 'nera' ? M.gomma(.030, .4) : M.mat([.155, .110, .058], .38, .9, .20, TIPO.FERRO); M.tornio([[r * 1.20, 0], [r * 1.20, r * .24], [r * 1.02, r * .32], [r * .95, r * .12]], 14, c, Z);
    M.mat([.40, .355, .25], .55, 0, 0, TIPO.GOMMA); M.poli(passi(0, T, 14).slice(0, 14).map(k => q(Math.cos(k) * r * .98, Math.sin(k) * r * .98, r * .12)), Z); const n = op.tacche ?? 9; if (op.rosso) { M.mat([.30, .03, .015], .6, 0, 0, TIPO.GOMMA); const [b0, b1] = op.rosso; for (let k = 0; k < 4; k++) { const e = [mix(b0, b1, k / 4), mix(b0, b1, (k + 1) / 4)]; M.poli([[e[0], .76], [e[1], .76], [e[1], .92], [e[0], .92]].map(([g, s]) => q(Math.cos(g) * r * s, Math.sin(g) * r * s, r * .127)), Z); } }
    M.gomma(.012, .9); for (let k = 0; k < n; k++) { const b = op.tutto ? k / n * T + 1.5708 : 3.93 - k / (n - 1) * 4.71, u = [Math.cos(b), Math.sin(b)], w = [-u[1], u[0]], e = r * (k % 2 ? .020 : .042); M.poli([[k % 2 ? .78 : .68, -1], [.90, -1], [.90, 1], [k % 2 ? .78 : .68, 1]].map(([m, s]) => q(u[0] * r * m + w[0] * e * s, u[1] * r * m + w[1] * e * s, r * .134)), Z); }
    const lancia = (g, l, w0, h) => { const u = [Math.cos(g), Math.sin(g)], w = [-u[1], u[0]]; M.poli([[-.22, -1], [l, -.30], [l, .30], [-.22, 1]].map(([m, s]) => q(u[0] * r * m + w[0] * r * w0 * s, u[1] * r * m + w[1] * r * w0 * s, r * h)), Z); }; lancia(a, .80, .055, .16); if (op.seconda !== undefined) lancia(op.seconda, .48, .075, .15); M.tornio([[r * .13, r * .12], [r * .11, r * .20], [.0003, r * .20]], 6, c, Z);
  });
}
/** Pentola annerita dal sole concentrato: origine nell'anello del manico, pende verso -Y. r raggio */
export function pentola(M, r = .105) {
  tieni(M, () => {
    const h = r * 1.45, y = -r * 1.25; M.mat([.020, .018, .017], .62, .2, 0, TIPO.GOMMA); M.tornio([[.0004, y - h], [r * .72, y - h], [r * .92, y - h * .90], [r * 1.02, y - h * .55], [r * .98, y - h * .12], [r * .93, y - h * .04], [r * 1.05, y]], 14, [0, 0, 0], [0, 1, 0]); M.mat([.075, .066, .058], .42, .7, .10, TIPO.FERRO); M.tornio([[r * 1.06, y - .004], [r * 1.06, y + .008], [r * .85, y + r * .13], [r * .35, y + r * .24], [r * .10, y + r * .26], [r * .09, y + r * .36], [r * .17, y + r * .40], [r * .15, y + r * .50], [.0004, y + r * .52]], 14, [0, 0, 0], [0, 1, 0]);
    M.ferro(.4, [.15, .14, .13]); for (const s of [1, -1]) M.scatola([s * r * 1.03, y - h * .10, 0], [r * .06, r * .16, r * .14], .004); M.tubo(passi(0, 3.14159, 8).map(a => [Math.cos(a) * r * 1.08, y - h * .06 + Math.sin(a) * (-y + h * .06), 0]), r * .055, 5, { aperto: true });
  });
}
/** Corda raccolta in una matassa appesa: origine nel punto da cui pende, scende verso -Y, la faccia larga guarda +Z. giri quante spire, l e h mezza larghezza e altezza, r raggio della corda */
export function matassa(M, giri, l, h, r, col) {
  tieni(M, () => {
    M.stoffa(col, .9); const n = 11, P = [];
    for (let i = 0; i <= giri * n; i++) { const t = i / n, a = i / n * 6.28318 + 1.5708, k = Math.floor(t), w = 1 - .10 * Math.sin(k * 2.3 + 1), s = Math.sin(a); P.push([Math.cos(a) * l * w * (1 - .38 * Math.max(0, s)), -h * (1 + .05 * Math.sin(k * 3.7)) + s * h * (1 + .05 * Math.sin(k * 3.7)), (k - giri / 2) * r * 1.5 + .012 * Math.sin(a * 2 + k)]); }
    M.tubo(P, r, 4);
    // le spire sono strette in alto con quattro giri della stessa corda
    M.stoffa(V.per(col, .78), .9); for (let k = 0; k < 3; k++) { const y = -h * .36 - k * r * 1.9; M.tubo(passi(0, 6.28318, 7).map(a => [Math.cos(a) * l * .74, y + .006 * Math.sin(a), Math.sin(a) * r * giri * .95]), r * .95, 4, { aperto: true }); }
  });
}
/** Cassetta dei ferri di lamiera, a due ante, con la maniglia: origine sotto al centro, lunga l su X, larga p su Z */
export function cassetta(M, l, p, h, col) {
  tieni(M, () => {
    const a = l / 2, b = p / 2, S = [[-b, 0], [b, 0], [b, h * .62], [b * .30, h], [-b * .30, h], [-b, h * .62]], c = [0, h * .45];
    M.vernice(col, .34, .5); for (let i = 0; i < 6; i++) { const [z0, y0] = S[i], [z1, y1] = S[(i + 1) % 6], n = [0, (y0 + y1) / 2 - c[1], (z0 + z1) / 2 - c[0]]; M.poli([[-a, y0, z0], [-a, y1, z1], [a, y1, z1], [a, y0, z0]], i === 3 ? [0, 1, 0] : i % 5 === 1 || i === 5 ? [0, 0, Math.sign(z0 + z1)] : n); }
    for (const s of [1, -1]) M.poli(S.map(([z, y]) => [s * a, y, z]), [s, 0, 0]);
    // spigolo arrotolato, fessura fra le ante, chiusure, maniglia
    M.vernice(V.per(col, .75), .45, .5); for (const s of [1, -1]) M.tubo([[-a, h * .62, s * b], [a, h * .62, s * b]], .006, 4); M.gomma(.01, 1); M.poli([[-a * .98, h + .0015, -.003], [a * .98, h + .0015, -.003], [a * .98, h + .0015, .003], [-a * .98, h + .0015, .003]], [0, 1, 0]);
    M.cromo(.45); for (const x of [-.55, .55]) for (const s of [1, -1]) M.poli([[x * a - .016, h * .50, s * (b + .003)], [x * a + .016, h * .50, s * (b + .003)], [x * a + .016, h * .70, s * (b + .003)], [x * a - .016, h * .70, s * (b + .003)]], [0, 0, s]);
    M.ferro(.35, [.24, .23, .22]); M.tubo([[-a * .42, h, 0], [-a * .42, h + .045, .006], [a * .42, h + .045, .006], [a * .42, h, 0]], .0075, 5);
  });
}
/** Straccio tagliato, legato da una parte: A e B i due capi legati, d dove tira il vento, l lungo */
export function straccio(M, A, B, d, l, col, seme = 1) { tieni(M, () => { M.stoffa(col, .95); for (const gira of [false, true]) M.griglia((i, j) => { const t = i / 6, p = V.mix(A, B, mix(j / 3, .5, t * .35)); return V.add(V.add(V.add(p, d, t * l * (1 - .10 * (j % 2))), [0, -1, 0], t * t * l * .26 + .018 * Math.sin(t * 9 + j + seme)), V.n(V.x(d, [0, 1, 0])), .045 * Math.sin(t * 7.5 + j * .7 + seme) * t); }, 6, 3, { gira, alza: .0008 }); }); }
/** Fascetta che stringe un tubo verticale di raggio r in p, con la staffa che va fino al punto a */
export function staffa(M, p, r, a) { M.ferro(.45, [.17, .16, .145]); M.tornio([[r * 1.02, -.022], [r + .009, -.022], [r + .009, .022], [r * 1.02, .022]], 9, p, [0, 1, 0]); const d = V.n(V.sub(a, p)); tavola(M, V.add(p, d, r), a, .007, .020, .02); }
