// Attrezzi e pezzi propri dello Scorpione. Prima i materiali e il mestiere di chi l'ha costruito nella stiva: curvatubi, cannello, saldatrice, vernice che resta solo a isole.
// Poi la gruetta idraulica di bordo (colonna, braccio, martinetti, benna a polipo, banco di leve) e i pezzi ritagliati su misura dall'autobus e da un container.
import { TIPO, V, lim, mix, sm, morbida, versoY } from '../attrezzi.js';
import { caso, rum } from '../rumore.js';
import { foglio } from '../grandi.js';
import { Maglia } from '../recupero/carrozzeria.js';

const GIRO = 6.28318, X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];

// ------------------------------------------------------------------ materiali: quasi un colore solo
export const GRAFITE = [.045, .042, .039], BRUNO = [.080, .050, .036], TURCHESE = [.040, .098, .088], CREMA = [.155, .132, .096], OCRA = [.185, .098, .026], TELA = [.135, .105, .070], CUOIO = [.060, .034, .020], GESSO = [.40, .37, .31];
export const grafite = (M, r = .15, k = 1) => M.vernice(V.per(GRAFITE, k), r, .55), ferro = (M, r = .20, k = 1) => M.ferro(r, V.per([.080, .075, .069], k), .5), sabbiato = (M, r = .18, k = 1) => M.ferro(r, V.per([.15, .143, .132], k), .42);
/** Le poche cose tenute lucide: steli dei martinetti, canne di scarico, coperchi, dove passano mani e stivali */
export const lucido = (M, k = 1) => M.mat(V.per([.55, .53, .50], k), .18, 1, -.3, TIPO.FERRO), ottone = M => M.mat([.20, .135, .050], .40, .9, .15, TIPO.FERRO);
export const grasso = M => M.mat([.016, .013, .011], .20, 0, 0, TIPO.GOMMA), gomma = (M, k = .020) => M.gomma(k, .62), bruciato = M => M.mat([.040, .027, .021], .85, .35, .45, TIPO.FERRO);
/** Rumore a macchie nello spazio, circa da -.6 a .6: decide dove la vernice resiste e dove il ferro vira al bruno */
export const macchie = (p, f = 4.5, s = 0) => rum(p[0] * f + p[2] * f * .8 + s, p[1] * f - p[2] * f * .6 + s * 1.7) * .62 + rum(p[0] * f * 2.4 + 9 + s, p[1] * f * 2.4 + p[2] * f * 2.4) * .42;
const bruno = p => sm(-.25, .45, macchie(p, 3, 20));

/** Esegue f e poi ripassa i vertici di lamiera appena nati: tinta(p, colore, ruggine, tipo) -> [colore, ruggine] (o niente). Il cromo resta com'è */
export function dipingi(M, tinta, f) {
  const a = M.p.length / 3, r = f();
  for (let i = a; i < M.p.length / 3; i++) { const q = i * 4, t = M.m[q + 3]; if (t > .3 || t > .1 && M.m[q + 1] > .95) continue; const k = i * 3, n = tinta([M.p[k], M.p[k + 1], M.p[k + 2]], [M.c[k], M.c[k + 1], M.c[k + 2]], M.m[q + 2], t); if (n) { M.c[k] = n[0][0]; M.c[k + 1] = n[0][1]; M.c[k + 2] = n[0][2]; M.m[q + 2] = n[1]; } }
  return r;
}
/** Ferro nudo che vira alla ruggine scura */
export const nudo = (p, c, r) => [V.mix(c, BRUNO, .75 * bruno(p)), r];
/** Vernice rimasta a isole su tubi e pezzi piccoli. o: t soglia (più alta = meno vernice), f grana, s seme, viva(p) dove resiste meglio */
export const isole = (col, o = {}) => (p, c, r) => { const n = macchie(p, o.f ?? 4.5, o.s ?? 0) + (o.viva ? o.viva(p) : 0), t = o.t ?? .15, s = sm(t - .05, t + .08, n); return [V.mix(V.mix(c, BRUNO, .75 * bruno(p)), col, s), mix(r, o.rug ?? .18, s) + .26 * Math.exp(-(((n - t) / .10) ** 2))]; };
/** Un pezzo di donatore dopo quarant'anni di sole: la sua vernice si spegne, vira al bruno e resta viva solo a macchie larghe */
export const cotta = (o = {}) => (p, c, r, tipo) => {
  if (tipo > .1) return [V.mix(c, BRUNO, .30 * bruno(p)), Math.min(r, .45)]; const l = (c[0] + c[1] + c[2]) / 3, n = macchie(p, o.f ?? 2.8, o.s ?? 5) + (o.viva ? o.viva(p) : 0), s = sm(-.06, .24, n) * (o.k ?? .85);
  return [V.mix(V.mix(GRAFITE, BRUNO, bruno(p)), V.per(V.mix(c, [l, l * .92, l * .80], .30), o.luce ?? .62), s), Math.min(r, .22) + .16 * Math.exp(-((n / .12) ** 2))];
};
/** Lamiera con la vernice a isole tagliate nette: f(i, j) -> punto su una griglia ni x nj (guarda verso d/di x d/dj, op.gira la volta). op.viva(p) > 0 dove la vernice c'è ancora, op.col il suo colore (anche funzione del punto),
 *  op.dietro = [ni, nj, spostamento]: fa anche il rovescio, per le lamiere che si vedono da dentro. op.sotto(M) la lamiera nuda, op.buco(p) < 0 dove la lamiera è stata tagliata via. Le due parti combaciano: nessun foglio sopra l'altro */
export function scrostata(M, f, ni, nj, op) {
  const viva = op.viva || (() => -1), buco = op.buco || (() => 1), col = typeof op.col === 'function' ? op.col : () => op.col, base = { nudo: true, tagli: false, gira: op.gira };
  if (op.viva) dipingi(M, (p, c) => [c, (op.rug ?? .14) + .40 * Math.exp(-((viva(p) / .06) ** 2))], () => { M.vernice(GRAFITE, .2, .5); foglio(M, f, ni, nj, { ...base, buco: (i, j, p) => Math.min(viva(M.qui(p)), buco(p)), colore: (i, j, p) => V.per(col(M.qui(p)), .86 + .5 * (macchie(M.qui(p), 9, 3) + .28)) }); });
  dipingi(M, nudo, () => { (op.sotto || ferro)(M); foglio(M, f, ni, nj, { ...base, buco: (i, j, p) => Math.min(-viva(M.qui(p)), buco(p)) });
    // il rovescio: ferro scuro a maglia larga, un dito più in dentro del taglio
    if (op.dietro) { const [a, b, v] = op.dietro, q = (i, j) => V.add(f(Math.round(i * ni / a), Math.round(j * nj / b)), v); ferro(M, .3, .8); foglio(M, q, a, b, { nudo: true, tagli: false, gira: !op.gira, buco: (i, j, p) => buco(p) - .004 }); } });
}
/** Distanza dal contorno chiuso C = [[a, b], ...]: positiva dentro, negativa fuori. Serve a tagliare le lamiere */
export const sagoma = C => (u, v) => { let d = 1e9, dentro = false; for (let i = 0, j = C.length - 1; i < C.length; j = i++) { const [ax, ay] = C[j], [bx, by] = C[i], ex = bx - ax, ey = by - ay, t = lim(((u - ax) * ex + (v - ay) * ey) / (ex * ex + ey * ey || 1), 0, 1); d = Math.min(d, Math.hypot(u - ax - ex * t, v - ay - ey * t)); if (ay > v !== by > v && u < ax + ex * (v - ay) / ey) dentro = !dentro; } return dentro ? d : -d; };

// ------------------------------------------------------------------ attrezzi
/** Tubo passato alla curvatubi: tratti dritti e curve di raggio R. Restituisce i punti per M.tubo. */
export function piega(pt, R = .09, n = 4) {
  const o = [pt[0]];
  for (let i = 1; i < pt.length - 1; i++) {
    const a = V.sub(pt[i - 1], pt[i]), b = V.sub(pt[i + 1], pt[i]), la = V.l(a), lb = V.l(b), t = Math.tan(Math.acos(lim(V.p(a, b) / la / lb, -1, 1)) / 2);
    const d = Math.min(R / Math.max(t, .05), la * .46, lb * .46), p = V.add(pt[i], a, d / la), q = V.add(pt[i], b, d / lb);
    if (d < .002) { o.push(pt[i]); continue; }
    for (let k = 0; k <= n; k++) { const u = k / n; o.push(V.add(V.add(V.per(p, (1 - u) ** 2), pt[i], 2 * u * (1 - u)), q, u * u)); }
  }
  o.push(pt[pt.length - 1]); return o;
}
/** Aggiunge punti dove sono più lontani di passo: serve quando il colore cambia lungo il tubo */
export const fitta = (P, passo = .07) => P.flatMap((p, i) => { if (!i) return [p]; const a = P[i - 1], n = Math.max(1, Math.round(V.l(V.sub(p, a)) / passo)); return Array.from({ length: n }, (_, k) => V.mix(a, p, (k + 1) / n)); });

/** Solido a spigoli vivi: S[j] = anello di K punti; ogni faccia ha la sua luce, come una lamiera piegata. op.tappi false: estremità aperte; op.salta: facce da non fare. */
export function solido(M, S, op = {}) {
  const K = S[0].length, n = S.length, c = S.map(q => V.per(q.reduce((a, p) => V.add(a, p), [0, 0, 0]), 1 / K)), m = Math.floor((n - 1) / 2); let s = 0;
  for (let k = 0; k < K; k++) { const a = S[m][k], b = S[m + 1][k], d = S[m + 1][(k + 1) % K], e = S[m][(k + 1) % K], f = V.per(V.add(V.add(a, b), V.add(d, e)), .25); s += V.p(V.x(V.sub(d, a), V.sub(e, b)), V.sub(f, V.mix(c[m], c[m + 1], .5))); }
  for (let k = 0; k < K; k++) if (!op.salta || !op.salta.includes(k)) M.griglia((i, j) => S[i][(k + j) % K], n - 1, 1, { gira: s < 0 });
  if (op.tappi !== false) { M.poli(S[0], V.sub(c[0], c[1])); M.poli(S[n - 1], V.sub(c[n - 1], c[n - 2])); }
}

/** Trave scatolata da a a b: sezioni [mezza larghezza, mezza altezza] ai due capi, spigoli smussati. su = verso dell'altezza; op.stazioni = [[posto 0..1, ingrossamento], ...] */
export function trave(M, a, b, sa, sb, su = [0, 1, 0], op = {}) {
  const t = V.n(V.sub(b, a)), u = V.n(V.x(su, t)), v = V.x(t, u);
  solido(M, (op.stazioni || [[0, 1], [1, 1]]).map(([k, g]) => { const c = V.add(V.mix(a, b, k), v, (op.arco || 0) * Math.sin(k * 3.14159)), w = mix(sa[0], sb[0], k) * g, h = mix(sa[1], sb[1], k) * g, s = Math.min(w, h) * (op.smusso ?? .30); return [[w, h - s], [w - s, h], [s - w, h], [-w, h - s], [-w, s - h], [s - w, -h], [w - s, -h], [w, s - h]].map(([x, y]) => V.add(V.add(c, u, x), v, y)); }), op);
}
/** Piatto di ferro a spigoli vivi, 12 triangoli: come trave, senza smussi */
export function piatto(M, a, b, w, h, su = Y) { const t = V.n(V.sub(b, a)), u = V.n(V.x(su, t)), v = V.x(t, u), q = (p, x, y) => V.add(V.add(p, u, x * w), v, y * h), S = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let k = 0; k < 4; k++) { const [x, y] = S[k], [z, r] = S[(k + 1) % 4]; M.poli([q(a, x, y), q(a, z, r), q(b, z, r), q(b, x, y)], V.add(V.per(u, x + z), v, y + r)); } for (const [p, g] of [[a, -1], [b, 1]]) M.poli(S.map(([x, y]) => q(p, x, y)), V.per(t, g)); }

/** Lamiera curva con lo spessore vero: f(u, v), u e v da 0 a 1. La faccia buona guarda verso (d/du) x (d/dv), op.gira la volta.
 *  op.buco(i, j): caselle tagliate via; op.dentro(): fa anche il rovescio, dopo aver cambiato materiale (senza, da dietro si vede il ferro sporco);
 *  op.filo: raggio del tondino sul bordo, op.lati: dove metterlo ('u0', 'u1', 'v0', 'v1', oppure 'giro') */
export function lamiera(M, f, ni, nj, sp = .004, op = {}) {
  const P = [], N = [], s = op.gira ? -1 : 1, pieno = (i, j) => i >= 0 && j >= 0 && i < ni && j < nj && !(op.buco && op.buco(i, j));
  for (let i = 0; i <= ni; i++) { P.push([]); for (let j = 0; j <= nj; j++) P[i].push(f(i / ni, j / nj)); }
  for (let i = 0; i <= ni; i++) { N.push([]); for (let j = 0; j <= nj; j++) N[i].push(V.per(V.n(V.x(V.sub(P[Math.min(ni, i + 1)][j], P[Math.max(0, i - 1)][j]), V.sub(P[i][Math.min(nj, j + 1)], P[i][Math.max(0, j - 1)]))), s)); }
  const Q = (i, j) => V.add(P[i][j], N[i][j], -sp), faccia = (g, p) => {
    const id = P.map((r, i) => r.map((_, j) => M.vert(p(i, j), g > 0 ? N[i][j] : V.per(N[i][j], -1))));
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) if (pieno(i, j)) { const a = id[i][j], b = id[i + 1][j], c = id[i + 1][j + 1], d = id[i][j + 1]; if (s * g > 0) { M.tri(a, b, c); M.tri(a, c, d); } else { M.tri(a, c, b); M.tri(a, d, c); } } };
  if (!op.soloBordo) faccia(1, (i, j) => P[i][j]);
  // bordo: una striscia dovunque accanto a una casella piena non c'è niente
  const lato = (i, j, a, b, fuori) => M.poli([P[i][j], P[a][b], Q(a, b), Q(i, j)], fuori);
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) if (pieno(i, j)) {
    const du = V.sub(P[i + 1][j], P[i][j]), dv = V.sub(P[i][j + 1], P[i][j]);
    if (!pieno(i, j - 1)) lato(i, j, i + 1, j, V.per(dv, -1)); if (!pieno(i, j + 1)) lato(i, j + 1, i + 1, j + 1, dv);
    if (!pieno(i - 1, j)) lato(i, j, i, j + 1, V.per(du, -1)); if (!pieno(i + 1, j)) lato(i + 1, j, i + 1, j + 1, du);
  }
  if (op.dentro) { op.dentro(); faccia(-1, Q); }
  if (op.filo) for (const l of op.lati || ['giro']) {
    const g = [], I = [...Array(ni + 1).keys()], J = [...Array(nj + 1).keys()], u = k => J.map(j => Q(k, j)), v = k => I.map(i => Q(i, k)); if (l === 'giro') g.push(...v(0), ...u(ni).slice(1), ...v(nj).reverse().slice(1), ...u(0).reverse().slice(1)); else g.push(...(l[0] === 'u' ? u(l[1] === '0' ? 0 : ni) : v(l[1] === '0' ? 0 : nj)));
    M.tubo(g, op.filo, 4, { aperto: l === 'giro' }); }
}

/** Pennellata di vernice a mano su una superficie: pt = punti [a, b], w = larghezza, S(a, b) = punto nello spazio, n = normale. Le estremità sono sfrangiate. */
export function pennellata(M, pt, w, S, n) {
  const m = pt.length, P = pt.map((p, i) => { const a = pt[Math.max(0, i - 1)], b = pt[Math.min(m - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = w / 2 * (i === 0 ? .8 : i === m - 1 ? .55 : 1 + .12 * Math.sin(i * 2.7 + w * 90)); return [[p[0] - (b[1] - a[1]) / l * k, p[1] + (b[0] - a[0]) / l * k], [p[0] + (b[1] - a[1]) / l * k, p[1] - (b[0] - a[0]) / l * k]]; });
  for (let i = 0; i < m - 1; i++) M.poli([P[i][0], P[i][1], P[i + 1][1], P[i + 1][0]].map(q => V.add(S(...q), n, .0022)), n);
}

/** Tornitura a spigoli vivi: ogni tratto del profilo ha la sua luce. prof = [[raggio, quota], ...] dal fondo alla cima attorno ad asse; raggio 0 chiude */
export function tornito(M, prof, seg, c, asse, fase = 0) {
  const R = versoY(asse); for (let k = 0; k + 1 < prof.length; k++) { const [r0, h0] = prof[k], [r1, h1] = prof[k + 1], l = Math.hypot(r1 - r0, h1 - h0); if (l < 1e-6) continue; const A = [], B = [];
    for (let i = 0; i <= seg; i++) { const g = -(i + fase) / seg * GIRO, x = Math.cos(g), z = Math.sin(g), n = R([x * (h1 - h0) / l, (r0 - r1) / l, z * (h1 - h0) / l]); A.push(M.vert(V.add(c, R([x * r0, h0, z * r0])), n)); B.push(M.vert(V.add(c, R([x * r1, h1, z * r1])), n)); }
    for (let i = 0; i < seg; i++) { if (r0 > 1e-4) M.tri(A[i], A[i + 1], r1 > 1e-4 ? B[i + 1] : B[i]); if (r1 > 1e-4) M.tri(A[i], B[i + 1], B[i]); } }
}
/** Testa di bullone esagonale, a facce piane: costa poco e sembra vera. */
export function dado(M, p, n, r = .010, giro = .3) {
  const R = versoY(n), h = r * .85, q = (a, k, y) => V.add(p, R([Math.cos(a) * k, y, Math.sin(a) * k])), su = [];
  for (let k = 0; k < 6; k++) { const a = giro + k * 1.0472, b = a + 1.0472, m = a + .5236; M.poli([q(a, r, 0), q(b, r, 0), q(b, r, h), q(a, r, h)], R([Math.cos(m), 0, Math.sin(m)])); su.push(q(a, r, h)); }
  M.poli(su, n);
}
/** Rivetto: quattro facce */
export function rivetto(M, p, n, r = .007) { const R = versoY(n), q = [0, 1, 2, 3].map(k => V.add(p, R([Math.cos(k * 1.5708 + .6) * r, 0, Math.sin(k * 1.5708 + .6) * r]))), c = V.add(p, V.n(n), r * .7); for (let k = 0; k < 4; k++) { const a = q[k], b = q[(k + 1) % 4]; M.poli([a, b, c], V.add(V.n(V.sub(V.mix(a, b, .5), p)), V.n(n), .8)); } }

/** Fasciatura di stoffa, cuoio o corda attorno a un tubo, da a a b: una striscia che gira a spirale, ogni giro con il bordo rialzato sul successivo. */
export function fascia(M, a, b, r, giri = 6, seg = 8, gonfia = .13) {
  const d = V.sub(b, a), R = versoY(d), p = V.l(d) / (giri + 1), P = (i, y, alto) => { const w = i / seg * GIRO, m = i + y * seg, q = r * (alto ? 1.16 + gonfia * (.8 + .2 * Math.sin(i * 1.7)) : 1.13); return V.add(a, R([Math.cos(w) * q, (m / seg + .07 * Math.sin(m * 2.3)) * p, Math.sin(w) * q])); };
  M.griglia((i, j) => P(i, j, j), seg * giri, 1, { gira: true }); M.griglia((i, j) => P(i, 1, 1 - j), seg * giri, 1, { gira: true });
}
/** Cinghia di cuoio o di tela lungo i punti P: striscia larga w con il dritto e il rovescio, n = verso in fuori (o uno per punto) */
export function striscia(M, P, w, n, sp = .003) {
  const m = P.length - 1, L = P.map((p, k) => { const t = V.n(V.sub(P[Math.min(m, k + 1)], P[Math.max(0, k - 1)])), q = Array.isArray(n[0]) ? n[k] : n, e = V.n(V.add(q, t, -V.p(q, t))), l = V.x(e, t); return { e, a: V.add(p, l, w / 2), b: V.add(p, l, -w / 2) }; });
  for (const g of [1, -1]) { const id = L.map(q => [M.vert(V.add(q.a, q.e, g > 0 ? sp : 0), V.per(q.e, g)), M.vert(V.add(q.b, q.e, g > 0 ? sp : 0), V.per(q.e, g))]); for (let k = 0; k < m; k++) { const [a, b] = id[k], [d, c] = id[k + 1]; if (g < 0) { M.tri(a, d, c); M.tri(a, c, b); } else { M.tri(a, c, d); M.tri(a, b, c); } } }
}

/** Saldatura a squame lungo la spezzata P, su una faccia che guarda n: creste alte e basse una dopo l'altra, come le lascia chi salda grosso */
export function saldato(M, P, n, r = .008, passo = .024) {
  const em = M.mm, ec = M.col, N = V.n(n), Q = fitta(P, passo), m = Q.length - 1; M.ferro(.30, [.155, .145, .135], .40); const id = Q.map((p, k) => { const t = V.n(V.sub(Q[Math.min(m, k + 1)], Q[Math.max(0, k - 1)])), l = V.n(V.x(N, t)), g = k % 2 ? 1.15 : .72, w = r * (k % 2 ? 1.25 : .95) * (1 + .25 * Math.sin(k * 2.3)); return [M.vert(V.add(p, l, w), V.n(V.add(l, N, .5))), M.vert(V.add(p, N, r * g), V.n(V.add(N, t, k % 2 ? .35 : -.35))), M.vert(V.add(p, l, -w), V.n(V.add(V.per(l, -1), N, .5)))]; });
  for (let k = 0; k < m; k++) { const [a, c, b] = id[k], [d, e, f] = id[k + 1]; M.tri(a, c, e); M.tri(a, e, d); M.tri(c, b, f); M.tri(c, f, e); } M.mm = em; M.col = ec;
}
/** Saldatura attorno a un tubo di raggio r che finisce in p arrivando con direzione d. */
export function cordone(M, p, d, r, filo = .0085) {
  const R = versoY(d), em = M.mm, ec = M.col, n = 11, S = (k, h) => { const a = k / n * GIRO, g = 1 + .22 * Math.sin(k * 2.6 + r * 700); return V.add(p, R([Math.cos(a) * (r + filo * h * g), filo * (h ? 0 : 1.1) * (h ? 1 : g), Math.sin(a) * (r + filo * h * g)])); }; M.ferro(.30, [.155, .145, .135], .40);
  for (const s of [1, -1]) M.griglia((i, j) => { const q = S(i, j ? 1 : 0); return j ? q : V.add(p, R([Math.cos(i / n * GIRO) * r * .96, s * filo * (1 + .22 * Math.sin(i * 2.6 + r * 700)), Math.sin(i / n * GIRO) * r * .96])); }, n, 1, { chiusa: true, gira: s < 0 }); M.mm = em; M.col = ec;
}

/** Attacco di uno snodo: due orecchie di lamiera saldate al telaio, con il bullone passante. p = centro dello snodo, asse = asse del perno, verso = dove sta il telaio */
export function orecchie(M, p, asse, verso, o = {}) {
  asse = V.n(asse); verso = V.n(verso); const w = o.w || .026, h = o.h || .020, l = o.l || .05, su = V.x(verso, asse);
  for (const s of [1, -1]) { const q = V.add(p, asse, s * w); trave(M, V.add(q, verso, -h * .8), V.add(q, verso, l), [.004, h], [.004, h * 1.35], su, { smusso: .5 }); dado(M, V.add(q, asse, s * .004), V.per(asse, s), h * .48); }
}

/** Fazzoletto triangolare di rinforzo fra due tubi, con lo spessore; foro = raggio del buco di alleggerimento (0 = pieno). */
export function fazzoletto(M, a, b, c, sp = .005, foro = 0) {
  const U = V.n(V.sub(b, a)), N = V.n(V.x(U, V.sub(c, a))), W = V.x(N, U), p2 = p => { const q = V.sub(p, a); return [V.p(q, U), V.p(q, W)]; }, T = [a, b, c].map(p2), g = [(T[0][0] + T[1][0] + T[2][0]) / 3, (T[0][1] + T[1][1] + T[2][1]) / 3];
  M.piastra(T, sp, a, U, W, { buchi: foro ? [Array.from({ length: 8 }, (_, k) => [g[0] + Math.cos(k * .7854) * foro, g[1] + Math.sin(k * .7854) * foro])] : [] });
}

/** Giunto da ponteggio: due collari imbullonati che stringono due tubi vicini. P e Q punti sui due tubi, u e v le loro direzioni, r raggio */
export function giunto(M, P, u, Q, v, r) {
  const em = M.mm, ec = M.col, n = V.l(V.sub(Q, P)) > 1e-3 ? V.n(V.sub(Q, P)) : V.n(V.x(u, v)); u = V.n(u); v = V.n(v);
  for (const [p, d, g] of [[P, u, -1], [Q, v, 1]]) { sabbiato(M, .30, .8); M.tornio([[r * 1.02, -r * 1.15], [r * 1.42, -r * 1.1], [r * 1.42, r * 1.1], [r * 1.02, r * 1.15]], 7, p, d); const l = V.n(V.x(d, n)), c = V.add(p, l, r * 1.8); piatto(M, V.add(c, n, -r * .85), V.add(c, n, r * .85), r * .5, r * .55, d); sabbiato(M, .15, 1.2); dado(M, V.add(c, n, g * r * .85), V.per(n, g), r * .45); }
  M.mm = em; M.col = ec;
}

/** Contorno in due misure con gli angoli tondi: C = [[a, b, raggio], ...] */
export const tonda = (C, n = 4, chiuso = true) => C.flatMap((p, i) => {
  const m = C.length, r = p[2] || 0; if (!r || !chiuso && (i === 0 || i === m - 1)) return [[p[0], p[1]]]; const e = k => { const o = C[(i + k + m) % m], l = Math.hypot(o[0] - p[0], o[1] - p[1]); return [p[0] + (o[0] - p[0]) / l * Math.min(r, l * .5), p[1] + (o[1] - p[1]) / l * Math.min(r, l * .5)]; }, a = e(-1), b = e(1);
  return Array.from({ length: n + 1 }, (_, k) => { const t = k / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * p[0] + t * t * b[0], u * u * a[1] + 2 * u * t * p[1] + t * t * b[1]]; });
});
const cerchio = (u, v, r, n = 8) => Array.from({ length: n }, (_, k) => [u + Math.cos(k / n * GIRO) * r, v + Math.sin(k / n * GIRO) * r]);
/** Bordo tagliato con il cannello: P punti sulla lamiera, n verso in fuori, dentro(p) direzione verso il pieno; largo w circa, sp spessore che si vede di taglio */
export function orlo(M, P, n, dentro, w = .014, seme = 1, sp = .005) {
  const r = caso(seme * 61 + 5), em = M.mm, ec = M.col, k = P.map(() => w * (.35 + 1.1 * r())), q = P.map((p, i) => V.add(V.add(p, V.n(dentro(p)), k[i]), n, .0022)), a = P.map(p => V.add(p, n, .0018)); bruciato(M);
  for (let i = 0; i < P.length - 1; i++) { M.poli([a[i], a[i + 1], q[i + 1], q[i]], n); M.poli([a[i], a[i + 1], V.add(P[i + 1], n, -sp), V.add(P[i], n, -sp)], V.per(dentro(V.mix(P[i], P[i + 1], .5)), -1)); } M.mm = em; M.col = ec;
}

// ------------------------------------------------------------------ idraulica: perni, martinetti, tubi ad alta pressione, manometri
/** Perno grosso di uno snodo: tondo passante, piastrina di fermo con la sua vite, corona di grasso nero che è uscito ai due lati */
export function perno(M, c, asse, r, l) {
  const a = V.n(asse); grasso(M); for (const s of [1, -1]) tornito(M, [[r * 1.62, 0], [r * 1.50, r * .20], [r * .95, r * .30]], 9, V.add(c, a, s * (l / 2 - r * .62)), V.per(a, s)); sabbiato(M, .12); for (const s of [1, -1]) tornito(M, [[r, 0], [r, r * .55], [r * .82, r * .72], [0, r * .72]], 10, V.add(c, a, s * (l / 2 - r * .72)), V.per(a, s));
}
/** Martinetto idraulico: canna da a, stelo lucido fino a b. o: r raggio della canna, canna (0..1 quanta parte della lunghezza), q asse dei perni, tinta */
export function pressa(M, a, b, o = {}) {
  const r = o.r ?? .036, d = V.n(V.sub(b, a)), L = V.l(V.sub(b, a)), l = L * (o.canna ?? .54), q = V.n(o.q || X), P = h => V.add(a, d, h), lato = V.n(V.x(d, q));
  dipingi(M, o.tinta || nudo, () => { ferro(M, .18, 1.1); tornito(M, [[0, r * .5], [r * .92, r * .62], [r, r * 1.0], [r, l * .5], [r, l - .030]], 12, a, d); piatto(M, V.add(a, q, -r * .80), V.add(a, q, r * .80), r * .82, r * .82, d); });
  // la testata avvitata e il velo d'olio dove lo stelo rientra
  sabbiato(M, .12, .9); tornito(M, [[r, l - .032], [r * 1.16, l - .030], [r * 1.16, l], [r * .55, l + .004]], 12, a, d, .5); grasso(M); tornito(M, [[r * .60, l + .002], [r * .54, l + .010], [r * .50, l + .012]], 8, a, d);
  lucido(M); tornito(M, [[r * .50, l], [r * .50, L - r * .6]], 9, a, d); ferro(M, .15, 1.3); tornito(M, [[r * .50, L - r * 1.5], [r * .74, L - r * 1.3], [r * .74, L - r * .4]], 8, a, d); piatto(M, V.add(b, q, -r * .62), V.add(b, q, r * .62), r * .72, r * .72, d); perno(M, a, q, r * .46, r * 3.4); perno(M, b, q, r * .42, r * 3.0);
  // i due attacchi dell'olio: dal fondo un tubo rigido corre lungo la canna fino alla testata
  const f = h => V.add(P(h), lato, r); ferro(M, .15, 1.2); for (const h of [r * 1.9, l - .052]) tornito(M, [[r * .30, -r * .2], [r * .30, r * .42], [0, r * .42]], 6, f(h), lato); sabbiato(M, .15); M.tubo([V.add(f(r * 1.9), lato, r * .36), V.add(f(r * 2.6), lato, r * .42), V.add(f(l - .10), lato, r * .42)], r * .15, 5, { aperto: true });
  return { fondo: V.add(f(r * 1.9), lato, r * .40), testa: V.add(f(l - .052), lato, r * .40) };
}
/** Tubo flessibile ad alta pressione: gomma nera, ai capi la boccola di ferro pressata. n = quanto è morbida la curva */
export function flessibile(M, P, r = .011, n = 4, seg = 6) {
  const Q = morbida(P, n), m = Q.length - 1; M.gomma(.017, .55); M.tubo(Q, r, seg, { aperto: true }); sabbiato(M, .20, .9); for (const [a, b] of [[Q[0], Q[1]], [Q[m], Q[m - 1]]]) { const d = V.n(V.sub(b, a)); tornito(M, [[0, -r * .8], [r * 1.0, -r * .8], [r * 1.0, -r * .1], [r * 1.32, 0], [r * 1.32, r * 2.6], [r, r * 2.9]], 6, a, d); }
}
/** Manometro d'ottone: quadrante ingiallito, tacche, lancetta girata di a, vetro perso. p centro, n verso, r raggio */
export function manometro(M, p, n, r, a = 1, su = Y) {
  n = V.n(n); const q = V.n(V.x(su, n)), w = V.x(n, q), D = (b, k, h) => V.add(V.add(V.add(p, q, Math.cos(b) * k), w, Math.sin(b) * k), n, h); ottone(M); tornito(M, [[r * .55, -r * .9], [r * 1.02, -r * .8], [r * 1.14, -r * .1], [r * 1.14, r * .16], [r * .97, r * .22], [r * .95, r * .02]], 14, p, n); M.stoffa([.33, .28, .19], .55); M.poli(Array.from({ length: 14 }, (_, k) => D(k * .4488, r * .96, r * .02)), n);
  M.stoffa([.02, .018, .016], .6); for (let k = 0; k < 7; k++) { const b = -.6 + k * .72; M.poli([D(b - .05, r * .68, r * .05), D(b - .05, r * .90, r * .05), D(b + .05, r * .90, r * .05), D(b + .05, r * .68, r * .05)], n); } M.stoffa([.20, .022, .010], .5); M.poli([D(a + 1.57, r * .11, r * .08), D(a, r * .80, r * .08), D(a - 1.57, r * .11, r * .08), D(a + 3.14, r * .24, r * .08)], n);
}

// ------------------------------------------------------------------ la gruetta di bordo
/** Linea d'asse di un tratto del braccio, nel piano YZ: S = [[y, z, mezza larghezza, altezza], ...]. p(s, x, h): punto a s metri dall'inizio, x di lato, h verso il dorso (dietro, poi sopra) */
export function asse(S) {
  const C = S.map(([y, z]) => [0, y, z]), n = C.length, L = [0]; for (let i = 1; i < n; i++) L.push(L[i - 1] + V.l(V.sub(C[i], C[i - 1])));
  const D = C.map((_, i) => { const a = i ? V.n(V.sub(C[i], C[i - 1])) : null, b = i < n - 1 ? V.n(V.sub(C[i + 1], C[i])) : null; return V.x(V.n(V.add(a || b, b || a)), X); }), dove = s => { let i = 1; while (i < n - 1 && L[i] < s) i++; return [i, (s - L[i - 1]) / (L[i] - L[i - 1])]; }, fra = (k, s) => { const [i, t] = dove(s); return mix(S[i - 1][k], S[i][k], t); };
  return { S, C, D, L, tot: L[n - 1], p: (s, x = 0, h = 0) => { const [i, t] = dove(s); return V.add(V.add(V.mix(C[i - 1], C[i], t), V.mix(D[i - 1], D[i], t), h), X, x); }, d: s => { const [i, t] = dove(s); return V.n(V.mix(D[i - 1], D[i], t)); }, t: s => { const [i] = dove(s); return V.n(V.sub(C[i], C[i - 1])); }, larga: s => fra(2, s), alta: s => fra(3, s) };
}
/** Tratto di braccio in lamiera scatolata: due anime e due piattabande che sporgono di un dito, saldate a mano. o: vernice (col, viva) sulle anime, sotto materiale */
export function scatolato(M, A, o = {}) {
  const e = o.sporge ?? .011, sp = .012, n = A.C.length, mat = o.sotto || ferro, q = (i, x, h) => V.add(V.add(A.C[i], A.D[i], h), X, x);
  dipingi(M, nudo, () => { mat(M); for (let i = 0; i + 1 < n; i++) { const w = [A.S[i][2], A.S[i + 1][2]], h = [A.S[i][3] / 2, A.S[i + 1][3] / 2], d = V.add(A.D[i], A.D[i + 1]); for (const s of [1, -1]) {
    M.poli([q(i, -w[0] - e, s * h[0]), q(i, w[0] + e, s * h[0]), q(i + 1, w[1] + e, s * h[1]), q(i + 1, -w[1] - e, s * h[1])], V.per(d, s)); for (const g of [1, -1]) { M.poli([q(i, g * (w[0] + e), s * h[0]), q(i, g * (w[0] + e), s * (h[0] - sp)), q(i + 1, g * (w[1] + e), s * (h[1] - sp)), q(i + 1, g * (w[1] + e), s * h[1])], [g, 0, 0]); M.poli([q(i, g * (w[0] + e), s * (h[0] - sp)), q(i, g * w[0], s * (h[0] - sp)), q(i + 1, g * w[1], s * (h[1] - sp)), q(i + 1, g * (w[1] + e), s * (h[1] - sp))], V.per(d, -s)); } } }
    for (const [i, s] of [[0, -1], [n - 1, 1]]) { const w = A.S[i][2], h = A.S[i][3] / 2; M.poli([q(i, -w, -h), q(i, w, -h), q(i, w, h), q(i, -w, h)], V.per(A.t(i ? A.tot : 0), s)); } });
  const U = A.L.flatMap((l, i) => { if (!i) return [0]; const a = A.L[i - 1], k = Math.max(1, Math.round((l - a) / .055)); return Array.from({ length: k }, (_, j) => mix(a, l, (j + 1) / k)); }), nj = 4;
  for (const g of [1, -1]) scrostata(M, (i, j) => { const s = U[i], h = A.alta(s) / 2 - sp; return A.p(s, g * A.larga(s), mix(-h, h, j / nj)); }, U.length - 1, nj, { gira: g > 0, viva: o.viva, col: o.col, sotto: mat });
  // le saldature fra anima e piattabanda
  M.ferro(.30, [.13, .122, .113], .42); for (const g of [1, -1]) for (const s of [1, -1]) M.tubo(U.filter((_, i) => i % 2 === 0 || i === U.length - 1).map((u, i) => A.p(u, g * (A.larga(u) + .003), s * (A.alta(u) / 2 - sp - .003))), t => .0052 + .0022 * Math.sin(t * 90), 3, { aperto: true });
}
/** Piastra piana di fianco al braccio: C contorno in [y, z], x di lato (il segno dice da che parte guarda), sp spessore */
export const fianco = (M, C, x, sp = .012, buchi = []) => x > 0 ? M.piastra(C, sp, [x, 0, 0], Y, Z, { buchi }) : M.piastra(C.map(([y, z]) => [z, y]), sp, [x, 0, 0], Z, Y, { buchi: buchi.map(b => b.map(([y, z]) => [z, y])) });
/** Corona dentata: rr raggio di fondo, rt di testa, fra le quote y0 e y1, n denti. Grasso nero nei vani, fianchi dei denti lucidi */
export function corona(M, c, rr, rt, y0, y1, n, asse = Y) {
  const R = versoY(asse), da = GIRO / n, p = (r, a, y) => V.add(c, R([Math.cos(a) * r, y, Math.sin(a) * r])), v = (a, h = 0) => R([Math.cos(a), h, Math.sin(a)]);
  for (let k = 0; k < n; k++) { const a = k * da, b = .29 * da, t = .15 * da; grasso(M); M.poli([p(rr, a + b, y0), p(rr, a + da - b, y0), p(rr, a + da - b, y1), p(rr, a + b, y1)], v(a + da / 2)); lucido(M, .55); for (const s of [1, -1]) M.poli([p(rr, a + s * b, y0), p(rt, a + s * t, y0), p(rt, a + s * t, y1), p(rr, a + s * b, y1)], V.add(v(a), v(a + s * 1.5708), .9)); ferro(M, .15, 1.2); M.poli([p(rt, a - t, y0), p(rt, a + t, y0), p(rt, a + t, y1), p(rt, a - t, y1)], v(a)); for (const [y, s] of [[y1, 1], [y0, -1]]) M.poli([p(rr, a - b, y), p(rt, a - t, y), p(rt, a + t, y), p(rr, a + b, y)], R([0, s, 0])); }
}
/** Benna a polipo da rottami: cinque spicchi di lamiera spessa mossi da cinque martinetti, appesa a uno snodo girevole. Origine nel perno in punta al braccio, pende verso -Y per circa .55. apre: quanto sono aperti gli spicchi, in radianti */
export function polipo(M, apre = .32) {
  // snodo a croce e motorino che la fa girare
  ferro(M, .18, 1.1); for (const s of [1, -1]) piatto(M, [s * .034, .030, 0], [s * .034, -.082, 0], .008, .026, Z); perno(M, [0, 0, 0], X, .018, .110); perno(M, [0, -.062, 0], Z, .015, .085); dipingi(M, nudo, () => { ferro(M, .22); tornito(M, [[0, -.150], [.052, -.150], [.052, -.128], [.040, -.124], [.040, -.082], [.030, -.072], [0, -.072]], 12, [0, 0, 0], Y); tornito(M, [[.050, -.246], [.078, -.236], [.082, -.200], [.066, -.158], [.058, -.150]], 10, [0, 0, 0], Y); });
  ferro(M, .2, 1.2); for (let k = 0; k < 5; k++) { const a = (k + .5) / 5 * GIRO; dado(M, [Math.cos(a) * .046, -.128, Math.sin(a) * .046], Y, .007); }
  const B = [[0, 0], [.056, -.014], [.106, -.056], [.130, -.122], [.118, -.192], [.074, -.254], [.010, -.298], [-.046, -.318]], W = [.030, .044, .056, .060, .054, .040, .024, .015], S = [.017, .022, .022, .019, .016, .013, .010, .005], ca = Math.cos(apre), sa = Math.sin(apre), q = ([r, y]) => [.080 + r * ca - y * sa, -.212 + r * sa + y * ca], C = B.map(q);
  for (let k = 0; k < 5; k++) { const a = k / 5 * GIRO + .31, c = Math.cos(a), s = Math.sin(a), P = (r, y, t) => [c * r - s * t, y, s * r + c * t], m = C.map((_, i) => { const u = C[Math.max(0, i - 1)], v = C[Math.min(C.length - 1, i + 1)], l = Math.hypot(v[0] - u[0], v[1] - u[1]); return [-(v[1] - u[1]) / l, (v[0] - u[0]) / l]; });
    const anello = i => [[1, -1], [1, .35], [.62, 1], [-.62, 1], [-1, .35], [-1, -1]].map(([t, h]) => P(C[i][0] + m[i][0] * h * S[i], C[i][1] + m[i][1] * h * S[i], t * W[i])); dipingi(M, nudo, () => { ferro(M, .22, k === 2 ? 1.5 : 1); solido(M, [0, 1, 2, 3, 4, 5].map(anello)); }); lucido(M, .62); solido(M, [5, 6, 7].map(anello));
    // costola di rinforzo sul dorso, cerniera e martinetto dello spicchio
    ferro(M, .2, .9); solido(M, [1, 2, 3, 4, 5].map(i => [[.007, .9], [.007, 1.9 - .1 * i], [-.007, 1.9 - .1 * i], [-.007, .9]].map(([t, h]) => P(C[i][0] + m[i][0] * h * S[i], C[i][1] + m[i][1] * h * S[i], t)))); perno(M, P(...C[0], 0), [-s, 0, c], .013, .078);
    const f = P(.070, -.158, 0), g = P(C[2][0] + m[2][0] * .036, C[2][1] + m[2][1] * .036, 0), d = V.n(V.sub(g, f)), l = V.l(V.sub(g, f)); ferro(M, .15, .8); tornito(M, [[0, -.010], [.018, -.008], [.018, l * .58], [.010, l * .62]], 8, f, d); lucido(M); tornito(M, [[.009, l * .6], [.009, l]], 6, f, d); ferro(M, .15, 1.2); piatto(M, V.add(g, [-s, 0, c], -.013), V.add(g, [-s, 0, c], .013), .012, .012, d); }
}
/** Banco di leve idrauliche: distributore di ghisa a cinque sezioni, cinque leve con i pomelli che capita, due manometri su una lamiera piegata. Origine in basso al centro, guarda +Z; largo .29, alto .40 */
export function banco(M) {
  dipingi(M, nudo, () => { ferro(M, .20, .95); for (let k = 0; k < 5; k++) { const x = -.102 + k * .051; M.scatola([x, .062, 0], [.0235, .050, .040], .006); tornito(M, [[.015, .110], [.015, .132], [0, .134]], 7, [x, 0, 0], Y); } M.scatola([0, .062, 0], [.140, .038, .030], .008); piatto(M, [-.150, .006, 0], [.150, .006, 0], .052, .006); });
  sabbiato(M, .15); for (const x of [-.141, .141]) for (const y of [.040, .084]) tornito(M, [[.010, 0], [.010, .010], [0, .010]], 6, [x, y, 0], [Math.sign(x), 0, 0]);
  const L = [[.10, .195, 0], [-.05, .205, 1], [.24, .190, 2], [-.08, .200, 3], [.05, .185, 0]]; L.forEach(([g, l, tipo], k) => { const x = -.102 + k * .051, a = [x, .134, .004], b = V.add(a, [.006 * (k - 2), Math.cos(g) * l, Math.sin(g) * l + .018]); ferro(M, .12, 1.3); piatto(M, V.add(a, [0, -.010, -.012]), V.add(a, [0, .014, .012]), .010, .006, X); lucido(M, .7); M.tubo([a, V.mix(a, b, .5), b], t => .0058 - .0010 * t, 6); const d = V.n(V.sub(b, a));
    // pomelli: gomma, un dado, il rubinetto d'ottone della cambusa, una candela
    if (tipo === 0) { gomma(M, .022); M.tornio([[.0003, -.017], [.013, -.012], [.018, 0], [.013, .012], [.0003, .017]], 10, V.add(b, d, .010), d); } else if (tipo === 1) { sabbiato(M, .1, 1.2); dado(M, V.add(b, d, -.006), d, .017); } else if (tipo === 2) { ottone(M); tornito(M, [[.008, -.012], [.012, -.004], [.012, .010], [0, .014]], 8, b, d); piatto(M, V.add(b, [-.026, .006, 0]), V.add(b, [.026, .006, 0]), .006, .007); } else { M.mat([.36, .33, .27], .25, 0, 0, TIPO.GOMMA); tornito(M, [[.006, .004], [.009, .008], [.008, .040], [0, .042]], 8, b, d); sabbiato(M); dado(M, V.add(b, d, -.008), d, .012); } });
  // manometri su una lamiera piegata, dietro alle leve
  dipingi(M, nudo, () => { ferro(M, .20, 1.15); piatto(M, [0, .085, -.052], [0, .392, -.074], .118, .003, Z); }); for (const [x, y, r, a] of [[-.058, .325, .046, 2.3], [.056, .318, .040, .9]]) { manometro(M, [x, y, -.052], [0, .10, 1], r, a); sabbiato(M); M.tubo([[x, y - r * .9, -.060], [x * .9, .20, -.058], [x * .8, .12, -.036]], .0045, 5, { aperto: true }); }
}

// ------------------------------------------------------------------ dalla nave: catena dell'ancora, porta di container
/** Maglie della catena dell'ancora, con il traversino in mezzo: lungo i punti P, r raggio del tondo, l lunghezza della maglia */
export function catenaAncora(M, P, r = .017, l = .150) {
  const w = l * .30, h = l / 2 - w, n = P.length; for (let k = 0; k + 1 < n; k++) { const a = P[k], b = P[k + 1], R = versoY(V.sub(b, a)), g = (k % 2 ? 1.5708 : 0) + .35 * Math.sin(k * 2.1), c = V.mix(a, b, .5), T = (x, y) => V.add(c, R([x * Math.cos(g), y, x * Math.sin(g)])), Q = Array.from({ length: 11 }, (_, i) => { const t = i / 10 * GIRO; return T(Math.cos(t) * w, Math.sin(t) * w + Math.sign(Math.sin(t) || 1) * h); }); M.tubo(Q, r, 6, { aperto: true }); M.tubo([T(-w, 0), T(w, 0)], r * .72, 5, { aperto: true }); }
}
/** Pezzo di porta di container: lamiera grecata, due aste di chiusura con le staffe e la maniglia. La faccia di fuori guarda indietro, verso il motore */
export function portaContainer(M) {
  const w = y => mix(.452, .424, sm(.85, 1.32, y)), z0 = -.640, onda = [[.800, 0], [.850, 0], [.868, .030], [.952, .030], [.970, 0], [1.030, 0], [1.048, .030], [1.132, .030], [1.150, 0], [1.210, 0], [1.228, .030], [1.334, .030]], K = [-1, -.8, -.6, -.4, -.2, 0, .2, .4, .6, .8, 1], bozza = (x, y) => .020 * Math.exp(-(((x + .25) / .12) ** 2) - ((y - 1.09) / .09) ** 2), G = new Maglia(M, 30);
  dipingi(M, isole([.040, .066, .092], { t: .16, s: 17, f: 3.6 }), () => { for (const g of [1, -1]) { const P = K.map(k => onda.map(([y, d]) => [k * w(y), y, z0 + d + bozza(k * w(y), y) + (g < 0 ? .004 : 0)])); grafite(M, .16, g > 0 ? .9 : 1.1); G.pelle(P, [0, 0, -g]); } G.fine(); }); bruciato(M); for (const s of [1, -1]) M.tubo(onda.map(([y, d]) => [s * w(y), y, z0 + d + .002]), .0045, 4, { aperto: true });
  for (const [x, giro] of [[.265, 1], [-.255, -1]]) { // aste: tubo zincato, tre staffe, la camma in cima e la leva piatta
    sabbiato(M, .30, .75); M.tubo([[x, .805, z0 - .026], [x, 1.330, z0 - .026]], .0155, 8); ferro(M, .25); for (const y of [.862, 1.092, 1.272]) { piatto(M, [x - .036, y, z0 - .030], [x + .036, y, z0 - .030], .017, .018); for (const s of [1, -1]) dado(M, [x + s * .027, y, z0 - .046], [0, 0, -1], .0065); }
    ferro(M, .2, 1.2); piatto(M, [x, 1.322, z0 - .026], [x + giro * .030, 1.350, z0 - .030], .016, .015, Z); if (giro > 0) { piatto(M, [x, 1.012, z0 - .040], [x - .215, 1.004, z0 - .048], .007, .016); lucido(M, .5); piatto(M, [x - .215, 1.004, z0 - .048], [x - .275, .998, z0 - .056], .006, .013); ferro(M, .2); piatto(M, [x - .195, 1.034, z0 - .012], [x - .195, .980, z0 - .062], .014, .005, X); }
  }
  // sul taglio in alto un pezzo di camera d'aria legato con il filo di ferro: lì dietro passa il collo
  gomma(M, .026); M.tubo([-1, -.6, -.2, .2, .6, 1].map(k => [k * .424, 1.338 + .004 * Math.sin(k * 7), z0 + .031]), .0135, 7); sabbiato(M, .3, .8); for (const x of [-.30, -.08, .17, .33]) M.tubo(Array.from({ length: 6 }, (_, i) => { const a = i / 5 * GIRO; return [x + .003 * i, 1.337 + Math.cos(a) * .0165, z0 + .030 + Math.sin(a) * .0165]; }), .0018, 3, { aperto: true });
}

// ------------------------------------------------------------------ dall'autobus verde acqua: il fianco sinistro, il cofano, il tetto
const DOGA = [[0, 0], [.010, .011], [.045, .011], [.055, 0]];
/** Righe della griglia: valori dati più quelli che servono perché non restino vuoti più larghi di passo */
const righe = (v, passo) => { const s = [...v].sort((a, b) => a - b), o = []; s.forEach((x, i) => { if (i) { const n = Math.max(1, Math.round((x - s[i - 1]) / passo)); for (let k = 1; k < n; k++) o.push(mix(s[i - 1], x, k / n)); } o.push(x); }); return o; };
const tratti = (t, x) => { let i = 1; while (i < t.length - 1 && x > t[i][0]) i++; const a = t[i - 1], b = t[i]; return mix(a[1], b[1], lim((x - a[0]) / (b[0] - a[0]), 0, 1)); };
/** Faccia esterna dei fianchi: quanto sta in fuori alla quota y. Sopra il corrente la lamiera rientra, appoggiata alla gabbia */
export const fuori = (z, y) => mix(.489, .454, sm(.05, .55, z)) - mix(.045, .125, sm(-.45, .45, z)) * Math.max(0, y - .86) + .005 * rum(z * 4 + 3, y * 5);
/** Fianco sinistro: ritagliato dall'autobus attorno a un finestrino. Il buco tondo del finestrino è rimasto, ed è da lì che si sale: si vedono i due angoli in basso, la guarnizione che penzola e una scheggia di vetro. */
export function fiancata(M) {
  const doghe = [[.412, -.006], [.426, 0], ...DOGA.map(([a, b]) => [.470 + a, b]), ...DOGA.map(([a, b]) => [.545 + a, b]), [.675, 0], [1.3, 0]], bozza = (z, y) => .018 * Math.exp(-(((z - .27) / .13) ** 2) - ((y - .53) / .09) ** 2) + .012 * Math.exp(-(((z + .40) / .10) ** 2) - ((y - .66) / .06) ** 2) + .010 * Math.exp(-(((z + .52) / .07) ** 2) - ((y - 1.06) / .08) ** 2), T = (z, y, h = 0) => [fuori(z, y) + tratti(doghe, y) - bozza(z, y) + h, y, z];
  const F = tonda([[.350, 1.066], [.350, .852, .13], [-.420, .852, .145], [-.420, 1.240]], 5, false), C = [[-.642, .412], [.500, .412], [.506, .752], [.514, .862], [.462, .965], [.424, 1.046], [.398, 1.062], [.374, 1.046], ...F, [-.448, 1.262], [-.520, 1.268], [-.548, 1.252], [-.642, 1.278]], S = sagoma(C), Zc = righe([-.642, -.42, .35, .514], .048), Yr = righe([.412, .426, .470, .480, .515, .525, .545, .555, .590, .600, .752, 1.30], .046);
  scrostata(M, (i, j) => T(Zc[i], Yr[j]), Zc.length - 1, Yr.length - 1, { gira: true, dietro: [13, 10, [-.012, 0, 0]], buco: p => S(p[2], p[1]) + .0004, viva: p => .6 * macchie(p, 4.2, 2) + .45 * macchie(p, 11, 8) + .20 * Math.exp(-(((p[1] - .73) / .09) ** 2)) + .16 * sm(-.25, -.58, p[2]) - .20 * sm(.52, .42, p[1]) - .17, col: p => p[1] < .752 ? TURCHESE : CREMA });
  // modanatura di alluminio, con il pezzo che manca; montanti di dentro
  sabbiato(M, .22, 1.1); for (const [a, b] of [[.488, -.13], [-.25, -.632]]) M.griglia((i, j) => T(mix(a, b, i / 5), .752 + [-.014, -.008, .008, .014][j], [.001, .010, .010, .001][j]), 5, 3, {}); ferro(M, .25, .8); for (const z of [.18, -.26, -.60]) piatto(M, T(z, .43, -.020), T(z, .80, -.020), .016, .010, Z);
  // resti del vetro nell'angolo dietro, guarnizione nera e cornice di alluminio del finestrino
  const G = new Maglia(M, 40); M.mat([.10, .14, .13], .07, .1, 0, TIPO.GOMMA); for (const q of [[[-.418, 1.02], [-.418, .955], [-.372, .950]], [[-.418, .955], [-.392, .888], [-.345, .905]], [[-.392, .888], [-.290, .854], [-.265, .876]]]) G.f(q.map(p => T(p[0], p[1], -.004)), X); G.fine();
  const g = F.map(p => T(p[0], p[1], .003)); M.gomma(.022, .7); M.tubo([...g, ...morbida([T(-.418, 1.262, .006), T(-.412, 1.300, .014), T(-.394, 1.322, .030), T(-.374, 1.306, .046), T(-.366, 1.255, .054), T(-.372, 1.20, .052)], 2)], .0105, 5); lucido(M, .5); M.tubo(tonda([[.336, 1.05], [.336, .866, .125], [-.406, .866, .14], [-.406, 1.222]], 4, false).map(p => T(p[0], p[1], -.006)), .006, 4, { aperto: true });
  for (const [a, k] of [[[[.374, 1.046], [.398, 1.062], [.424, 1.046], [.462, .965], [.514, .862], [.506, .752], [.500, .412]], 3], [[[-.420, 1.240], [-.448, 1.262], [-.520, 1.268], [-.548, 1.252], [-.642, 1.278]], 4], [[[-.642, 1.278], [-.642, 1.0], [-.642, .76], [-.642, .412]], 5]]) orlo(M, a.map(p => T(p[0], p[1])), X, p => V.sub([p[0], .80, p[2] * .82], p), .016, k);
  // rivetti dell'autobus sotto la modanatura, bulloni spaiati di chi l'ha rimontata, saldature grosse sul montante
  sabbiato(M, .3, .8); for (let k = 0; k < 15; k++) if (k !== 8) rivetto(M, T(.47 - k * .0775, .780, .001), X, .0065); for (const [z, y, r] of [[.455, .440, .012], [.20, .438, .010], [-.09, .440, .012], [-.36, .438, .013], [-.595, .440, .010], [.465, .815, .011], [-.10, .822, .010], [-.605, .840, .013], [-.605, 1.16, .011]]) { ferro(M, .2, 1.1); tornito(M, [[r * 1.8, 0], [r * 1.8, r * .25], [r * .9, r * .3]], 7, T(z, y, .001), X); sabbiato(M, .15); dado(M, T(z, y, .003), X, r); }
  // numero di flotta dato a pennello, e una tacca per ogni relitto smontato
  M.vernice(GESSO, .34, .7); const P = (a, b) => T(a, b); for (const c of [[[.345, .690], [.325, .712], [.285, .712], [.268, .690], [.275, .664], [.345, .598], [.262, .596]], [[.222, .708], [.142, .708], [.150, .690], [.188, .598]]]) pennellata(M, c, .021, P, X);
  for (const [z0, n] of [[-.04, 5], [-.17, 5], [-.30, 3]]) { for (let k = 0; k < Math.min(4, n); k++) pennellata(M, [[z0 - k * .022, .632 + .004 * (k % 2)], [z0 - .003 - k * .022, .708]], .0085, P, X); if (n > 4) pennellata(M, [[z0 + .012, .648], [z0 - .080, .694]], .0085, P, X); }
}
/** Forma del muso, dal cruscotto alla punta: quota in cima, mezza larghezza, quota del bordo in basso */
const tC = [[.48, .945], [.70, .930], [.90, .902], [1.10, .862], [1.30, .805], [1.48, .742]], tL = [[.48, .425], [.65, .365], [.85, .300], [1.05, .262], [1.25, .240], [1.48, .205]], tG = [[.48, .800], [.85, .772], [1.25, .742], [1.48, .672]];
const bozzaC = (x, z) => .014 * Math.exp(-(((x + .13) / .08) ** 2) - ((z - .78) / .10) ** 2) + .010 * Math.exp(-(((x - .06) / .09) ** 2) - ((z - 1.36) / .06) ** 2);
/** Punto sul piano di sopra del cofano: x di lato, z avanti */
export const sulCofano = (x, z, h = 0) => { const L = tratti(tL, z) * .80; return [x, tratti(tC, z) - .030 * (x / L) ** 2 + .004 * rum(x * 6, z * 6) - bozzaC(x, z) + h, z]; };
/** Cofano: un pezzo del fianco dell'autobus messo di piatto e piegato sui lati. Le nervature corrono dritte, il muso si stringe: dove si incontrano la lamiera è tagliata. La sabbia ha mangiato la vernice dalla punta in su */
export function cofanoBus(M) {
  const D = a => [[a - .055, 0], [a - .045, .010], [a - .010, .010], [a, 0]], K = [[-.36, 0], [-.060, 0], ...D(.165), ...D(.265), [.36, 0]], Xc = righe(K.map(k => k[0]), .058), Zr = righe([.500, .65, .85, 1.05, 1.25, 1.470], .050), f = z => tratti(tL, z) * .80, col = p => p[0] > -.060 ? TURCHESE : CREMA, viva = p => .6 * macchie(p, 4.4, 6) + .45 * macchie(p, 11, 5) + .30 * sm(1.05, .55, p[2]) - .24;
  scrostata(M, (i, j) => sulCofano(Xc[i], Zr[j], tratti(K, Xc[i])), Xc.length - 1, Zr.length - 1, { gira: true, buco: p => f(p[2]) - Math.abs(p[0]) + .0005, viva, col });
  for (const s of [1, -1]) scrostata(M, (i, j) => { const z = Zr[j], a = sulCofano(s * f(z), z), b = [s * tratti(tL, z) * 1.012, tratti(tG, z), z]; return V.mix(a, b, i / 2); }, 2, Zr.length - 1, { gira: s > 0, viva, col });
  // bordi: davanti lo spigolo è sabbiato fino al ferro lucido, dietro e in basso si vede il taglio
  lucido(M, .45); M.tubo([-1, -.6, -.2, .2, .6, 1].map(k => sulCofano(k * f(1.468), 1.468, -.002)), .0050, 5); bruciato(M); for (const s of [1, -1]) M.tubo(Zr.filter((_, i) => i % 2 === 0).map(z => [s * tratti(tL, z) * 1.012, tratti(tG, z), z]), .0042, 4, { aperto: true }); M.tubo([-1, -.5, 0, .5, 1].map(k => sulCofano(k * f(.502), .502, -.002)), .0042, 4, { aperto: true });
  // modanatura fra le due vernici, con un pezzo che manca
  sabbiato(M, .22, 1.1); for (const [a, b] of [[.515, 1.02], [1.13, 1.45]]) M.griglia((i, j) => sulCofano(-.060 + [.014, .008, -.008, -.014][j], mix(a, b, i / 4), [.001, .009, .009, .001][j]), 4, 3, { gira: true });
  // feritoie: vengono dallo sportello del motore dell'autobus
  for (let k = 0; k < 5; k++) { const z = 1.12 + k * .052, p = (x, d, h) => sulCofano(x, z + d, h); M.gomma(.010, .95); M.poli([p(-.030, .002, .0018), p(.095, .002, .0018), p(.095, .026, .0018), p(-.030, .026, .0018)], Y); ferro(M, .18, 1.2); M.poli([p(-.034, .030, .001), p(.099, .030, .001), p(.095, .004, .016), p(-.030, .004, .016)], [0, 1, .5]); }
  for (const [x, z, r] of [[.30, .53, .011], [.10, .528, .009], [-.18, .528, .011], [-.30, .53, .009], [.11, 1.43, .010], [-.12, 1.43, .011]]) { sabbiato(M, .18); dado(M, sulCofano(x, z, .001), Y, r); }
  // tiranti che tengono chiuso il cofano: a sinistra una cinghia di cuoio con la fibbia, a destra filo di ferro
  M.stoffa(CUOIO, .75); striscia(M, [[.205, .885, .98], [.250, .872, .98], [.272, .845, .98], [.284, .79, .98], [.292, .742, .98]], .034, [[0, 1, 0], [.4, 1, 0], [1, .5, 0], [1, .1, 0], [1, .1, 0]], .005); ottone(M); M.tubo([[.281, .828, .960], [.281, .828, 1.0], [.290, .800, 1.0], [.290, .800, .960], [.281, .828, .960]], .0030, 4, { aperto: true }); sabbiato(M, .3); for (const d of [0, .012]) M.tubo(morbida([[-.235, .870, .96 + d], [-.268, .856, .965 + d], [-.292, .79, .97 - d], [-.285, .735, .965 + d]], 3), .0028, 4, { aperto: true });
}
/** Punto sul tetto */
export const sulTetto = (x, z, h = 0) => [x, 1.557 + .020 * (1 - (x / .34) ** 2) - .050 * sm(-.08, .205, z) + .006 * rum(x * 5, z * 5) - .018 * Math.exp(-(((x - .02) / .11) ** 2) - ((z + .34) / .10) ** 2) + h, z];
/** Tetto: lo stesso fianco d'autobus, sdraiato sulla gabbia. Il sole l'ha bruciato in mezzo, la vernice resta sotto il telo e lungo i bordi */
export function tettoBus(M) {
  const D = a => [[a - .055, 0], [a - .045, .010], [a - .010, .010], [a, 0]], K = [[-.343, -.004], [-.330, 0], [-.060, 0], ...D(.115), ...D(.255), [.330, 0], [.343, -.004]], Xc = righe(K.map(k => k[0]), .060), Zr = righe([-.632, .214], .056);
  scrostata(M, (i, j) => sulTetto(Xc[i], Zr[j], tratti(K, Xc[i])), Xc.length - 1, Zr.length - 1, { gira: true, dietro: [6, 4, [0, -.012, 0]], col: p => p[0] > -.060 ? TURCHESE : CREMA, viva: p => macchie(p, 4.4, 12) + .22 * sm(.14, .31, Math.abs(p[0])) + .16 * sm(-.15, -.55, p[2]) - .24 });
  bruciato(M); for (const z of [-.632, .214]) M.tubo([-1, -.5, 0, .5, 1].map(k => sulTetto(k * .343, z, -.002)), .0045, 4); for (const s of [1, -1]) M.tubo([-.632, -.4, -.2, 0, .214].map(z => sulTetto(s * .343, z, -.005)), .0040, 4, { aperto: true });
  sabbiato(M, .22, 1.1); M.griglia((i, j) => sulTetto(-.060 + [.014, .008, -.008, -.014][j], mix(-.60, .16, i / 5), [.001, .009, .009, .001][j]), 5, 3, { gira: true });
  for (const [x, z, r] of [[.318, .15, .011], [.318, -.20, .010], [.318, -.56, .011], [-.318, .14, .010], [-.318, -.16, .012], [-.318, -.55, .010]]) { ferro(M, .2, 1.1); tornito(M, [[r * 1.8, 0], [r * 1.8, r * .25], [r * .9, r * .3]], 7, sulTetto(x, z, .001), Y); sabbiato(M, .15); dado(M, sulTetto(x, z, .003), Y, r); }
}

// ------------------------------------------------------------------ luce e segnali
/** Faro tondo a lampadina: guscio di lamiera, cornice lucida, vetro rigato, gabbietta di tondino. c centro della lente, d direzione, r raggio, staffa punto dove è fissato, n lati */
export function faretto(M, c, d, r, staffa, n = 18) {
  const N = V.n(d), em = M.mm, ec = M.col, R = versoY(N), P = (a, q, h) => V.add(c, R([Math.cos(a) * q * r, h * r, Math.sin(a) * q * r])); if (staffa) { ferro(M, .2, 1.1); M.tubo([V.add(c, N, -r * .55), staffa], r * .14, 6); }
  dipingi(M, isole(TURCHESE, { t: .22, f: 9 }), () => { ferro(M, .22); M.tornio([[.0003, -r * 1.02], [r * .42, -r * .98], [r * .78, -r * .74], [r * .98, -r * .28], [r * 1.02, 0]], n, c, N); }); lucido(M, .85); M.tornio([[r * 1.02, -r * .08], [r * 1.13, -r * .03], [r * 1.14, r * .08], [r * 1.05, r * .13], [r * .93, r * .06]], n, c, N);
  // vetro a spicchi rigati: chiari e scuri, come una lente vera
  for (let k = 0; k < n; k++) { const a = k / n * GIRO, b = (k + 1) / n * GIRO, q = k % 2 ? 1 : .76; M.mat([.40 * q, .38 * q, .32 * q], .10, .55, 0, TIPO.FARO); M.poli([P(a, .95, .05), P(a, .52, .19), P(b, .52, .19), P(b, .95, .05)], R([Math.cos((a + b) / 2) * .35 * (k % 2 ? 1 : -1), 1, Math.sin((a + b) / 2) * .35 * (k % 2 ? 1 : -1)])); M.mat([.46, .44, .37], .08, .6, 0, TIPO.FARO); M.poli([P(a, .52, .19), P(a, .0005, .24), P(b, .52, .19)], N); }
  ferro(M, .2, .8); for (const w of [-.38, .38]) for (const g of [0, 1]) { const l = Math.sqrt(1.19 - w * w), q = u => { const y = .10 + (g ? .26 : .30) * (1 - u * u); return V.add(c, R((g ? [u * l, y, w] : [w, y, u * l]).map(x => x * r))); }; M.tubo([q(-1), q(-.5), q(.5), q(1)], r * .046, 4, { aperto: true }); } M.mm = em; M.col = ec;
}
/** Frusta da dune: tondino d'acciaio sulla sua molla, con uno straccio rosso in punta. Chi arriva dall'altra parte della duna vede quello. b base, l lunghezza, piega spostamento della punta [x, z] */
export function frusta(M, b, l, P0 = [.10, -.30]) {
  const P = t => V.add(b, [P0[0] * t * t, .085 + (l - .085) * t * (1 - .06 * t), P0[1] * t * t]), n = 10; ferro(M, .2); tornito(M, [[.026, 0], [.026, .010], [.015, .014], [.015, .030]], 9, b, Y); sabbiato(M, .2); M.tubo(Array.from({ length: 25 }, (_, k) => V.add(b, [Math.cos(k * 1.05) * .012, .030 + k * .0022, Math.sin(k * 1.05) * .012])), .0032, 4, { aperto: true }); ferro(M, .2, .9); M.tubo(Array.from({ length: n + 1 }, (_, k) => P(k / n)), t => .0052 - .0026 * t, 5);
  M.stoffa([.13, .026, .016], .95); const L = [1, .74, .93, .62], st = (i, j) => { const u = i / 5 * L[j], q = P(.985 - j * .055); return V.add(q, [.035 * Math.sin(u * 7) * u + .02 * u, -.10 * u * u - .015 * Math.sin(j * 5) * u, -.25 * u - .02 * Math.sin(j * 9) * u]); }; for (const g of [true, false]) M.griglia((i, j) => V.add(st(i, j), [g ? .0012 : -.0012, 0, 0]), 5, 3, { gira: g });
}
