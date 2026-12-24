// Attrezzi propri dello Scorpione: tubi alla curvatubi, lamiere con lo spessore, solidi a spigoli vivi, dadi, fasciature, attacchi.
import { TIPO, V, lim, mix, sm, morbida, ruota, versoY } from '../attrezzi.js';
import { caso } from '../rumore.js';

const GIRO = 6.28318;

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

/** Lamiera curva con lo spessore vero: f(u, v), u e v da 0 a 1. La faccia buona guarda verso (d/du) x (d/dv), op.gira la volta.
 *  op.buco(i, j): caselle tagliate via; op.dentro(): fa anche il rovescio, dopo aver cambiato materiale (senza, da dietro si vede il ferro sporco);
 *  op.filo: raggio del tondino sul bordo, op.lati: dove metterlo ('u0', 'u1', 'v0', 'v1', oppure 'giro'); op.colore(i, j) */
export function lamiera(M, f, ni, nj, sp = .004, op = {}) {
  const P = [], N = [], s = op.gira ? -1 : 1, col = M.col, pieno = (i, j) => i >= 0 && j >= 0 && i < ni && j < nj && !(op.buco && op.buco(i, j));
  for (let i = 0; i <= ni; i++) { P.push([]); for (let j = 0; j <= nj; j++) P[i].push(f(i / ni, j / nj)); }
  for (let i = 0; i <= ni; i++) { N.push([]); for (let j = 0; j <= nj; j++) N[i].push(V.per(V.n(V.x(V.sub(P[Math.min(ni, i + 1)][j], P[Math.max(0, i - 1)][j]), V.sub(P[i][Math.min(nj, j + 1)], P[i][Math.max(0, j - 1)]))), s)); }
  const Q = (i, j) => V.add(P[i][j], N[i][j], -sp), faccia = (g, p) => {
    const id = P.map((r, i) => r.map((_, j) => { if (op.colore) M.col = op.colore(i, j); return M.vert(p(i, j), g > 0 ? N[i][j] : V.per(N[i][j], -1)); }));
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) if (pieno(i, j)) { const a = id[i][j], b = id[i + 1][j], c = id[i + 1][j + 1], d = id[i][j + 1]; if (s * g > 0) { M.tri(a, b, c); M.tri(a, c, d); } else { M.tri(a, c, b); M.tri(a, d, c); } } M.col = col; };
  faccia(1, (i, j) => P[i][j]);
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
  for (let i = 0; i < m - 1; i++) M.poli([P[i][0], P[i][1], P[i + 1][1], P[i + 1][0]].map(q => V.add(S(...q), n, .0016)), n);
}

/** Fanalino piccolo: c = centro della lente, d = direzione, r = raggio; tipo = TIPO.FARO o TIPO.STOP */
export function fanalino(M, c, d, r, tipo, vetro = [.36, .34, .28], lati = 12) {
  const n = V.n(d), em = M.mm, ec = M.col; M.tornio([[r * .30, -r * 1.25], [r * .86, -r * .85], [r * 1.04, 0], [r * 1.16, r * .06], [r * 1.12, r * .20], [r * .96, r * .14]], lati, c, n);
  M.mat(vetro, .12, .4, 0, tipo); M.tornio([[r * .97, r * .10], [r * .62, r * .30], [.0003, r * .38]], lati, c, n); M.mm = em; M.col = ec;
}

/** Faro tondo leggero: guscio, cornice, vetro e quattro tondini di protezione (meno della metà dei triangoli di M.faro). staffa = punto dove è fissato */
export function occhio(M, c, d, r, guscio, staffa) {
  const n = V.n(d), em = M.mm, ec = M.col, R = versoY(n); M.vernice(guscio, .5); M.tornio([[.0003, -r * 1.12], [r * .62, -r], [r * .98, -r * .30], [r * 1.04, 0]], 14, c, n); M.cromo(.4); M.tornio([[r * 1.03, -r * .07], [r * 1.14, -r * .01], [r * 1.12, r * .11], [r * .94, r * .05]], 16, c, n);
  M.mat([.36, .35, .31], .10, .55, 0, TIPO.FARO); M.tornio([[r * .95, r * .02], [r * .62, r * .16], [.0003, r * .22]], 14, c, n);
  M.ferro(.6, [.10, .095, .09]); for (const w of [-.36, .36]) for (const g of [0, 1]) { const l = Math.sqrt(1.16 - w * w), P = u => { const y = .14 + (g ? .20 : .24) * (1 - u * u); return V.add(c, R((g ? [u * l, y, w] : [w, y, u * l]).map(x => x * r))); }; M.tubo([P(-1), P(-.45), P(.45), P(1)], r * .042, 4, { aperto: true }); }
  if (staffa) { M.ferro(.6); M.tubo([V.add(c, n, -r * .6), staffa], r * .15, 6); } M.mm = em; M.col = ec;
}

/** Blocchetto a cinque facce, per fermacavi e targhette: p = centro della base, n = verso in cui sporge, u = verso della lunghezza, h = [mezza lunghezza, mezza larghezza, altezza] */
export function tacca(M, p, n, u, h) {
  n = V.n(n); u = V.n(V.add(u, n, -V.p(u, n))); const w = V.x(n, u), q = (a, b, c) => V.add(V.add(V.add(p, u, a * h[0]), w, b * h[1]), n, c * h[2]); M.poli([q(-.8, -.8, 1), q(.8, -.8, 1), q(.8, .8, 1), q(-.8, .8, 1)], n);
  for (const g of [1, -1]) { M.poli([q(g, -1, 0), q(g, 1, 0), q(g * .8, .8, 1), q(g * .8, -.8, 1)], V.per(u, g)); M.poli([q(-1, g, 0), q(1, g, 0), q(.8, g * .8, 1), q(-.8, g * .8, 1)], V.per(w, g)); }
}

/** Testa di bullone esagonale, a facce piane: costa poco e sembra vera. */
export function dado(M, p, n, r = .010, giro = .3) {
  const R = versoY(n), h = r * .85, q = (a, k, y) => V.add(p, R([Math.cos(a) * k, y, Math.sin(a) * k])), su = [];
  for (let k = 0; k < 6; k++) { const a = giro + k * 1.0472, b = a + 1.0472, m = a + .5236; M.poli([q(a, r, 0), q(b, r, 0), q(b, r, h), q(a, r, h)], R([Math.cos(m), 0, Math.sin(m)])); su.push(q(a, r, h)); }
  M.poli(su, n);
}

/** Fasciatura di stoffa, cuoio o nastro attorno a un tubo, da a a b: una striscia che gira a spirale, ogni giro con il bordo rialzato sul successivo. */
export function fascia(M, a, b, r, giri = 6, seg = 8, gonfia = .13) {
  const d = V.sub(b, a), R = versoY(d), p = V.l(d) / (giri + 1), P = (i, y, alto) => { const w = i / seg * GIRO, m = i + y * seg, q = r * (alto ? 1.16 + gonfia * (.8 + .2 * Math.sin(i * 1.7)) : 1.13); return V.add(a, R([Math.cos(w) * q, (m / seg + .07 * Math.sin(m * 2.3)) * p, Math.sin(w) * q])); };
  M.griglia((i, j) => P(i, j, j), seg * giri, 1, { gira: true }); M.griglia((i, j) => P(i, 1, 1 - j), seg * giri, 1, { gira: true });
}

/** Cordone di saldatura attorno a un tubo di raggio r che finisce in p arrivando con direzione d. */
export function cordone(M, p, d, r, filo = .0055) {
  const R = versoY(d), q = [], em = M.mm, ec = M.col; for (let k = 0; k <= 9; k++) { const a = k / 9 * GIRO; q.push(V.add(p, R([Math.cos(a) * r * 1.08, 0, Math.sin(a) * r * 1.08]))); }
  M.ferro(.45, [.22, .20, .18], .5); M.tubo(q, t => filo * (.8 + .4 * Math.abs(Math.sin(t * 29))), 3, { aperto: true }); M.mm = em; M.col = ec;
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

// ------------------------------------------------------------------ le parti da animale: chele, coda, corna
export const TURCHESE = [.020, .27, .235], ACQUA = [.055, .36, .30], CREMA = [.52, .44, .30], OCRA = [.40, .21, .035], ROSSO = [.34, .055, .022], TELA = [.30, .235, .145], CUOIO = [.105, .055, .030];

/** Un dito della chela: due guance a cuneo e, in mezzo, la lama dentata tagliata al cannello. est e int = bordo esterno e interno, h = mezzo spessore */
function dito(M, est, int, h, denti, r) {
  const E = morbida(est.map((p, i) => [p[0], p[1], h[i]]), 2), I = morbida(int.map(p => [p[0], p[1], 0]), 2), n = E.length - 1;
  solido(M, E.map((e, i) => { const o = [e[0], e[1], 0], q = I[i], a = V.mix(o, q, .16), z = e[2]; return [[a[0], a[1], z], [o[0], o[1], z * .45], [o[0], o[1], -z * .45], [a[0], a[1], -z], [q[0], q[1], -.008], [q[0], q[1], .008]]; }));
  const p = (L, t) => { const x = lim(t, 0, 1) * n, i = Math.min(n - 1, Math.floor(x)); return V.mix(L[i], L[i + 1], x - i); }, c = []; for (const t of [0, .33, .66, .95]) { const a = p(E, t), b = p(I, t); c.push([mix(b[0], a[0], .4), mix(b[1], a[1], .4)]); }
  for (let k = denti - 1; k >= 0; k--) { const t0 = (k + .02) / denti * .97, t1 = (k + .98) / denti * .97, tp = mix(t0, t1, .30), a = p(E, tp), b = p(I, tp), d = V.n([b[0] - a[0], b[1] - a[1], 0]), al = mix(.036, .015, tp) * (.75 + .5 * r()), i0 = p(I, t0), i1 = p(I, t1); c.push([i1[0], i1[1]], [b[0] + d[0] * al, b[1] + d[1] * al], [i0[0], i0[1]]); }
  M.ferro(.30, [.36, .34, .31], .38); M.piastra(c, .013, [0, 0, 0], [1, 0, 0], [0, 1, 0], { smusso: .005 });
  // bulloni che tengono insieme le guance
  M.ferro(.35, [.165, .155, .145]); for (const t of [.22, .42, .62]) for (const g of t === .42 ? [1] : [1, -1]) { const a = p(E, t), b = p(I, t), q = V.mix([a[0], a[1], 0], b, .30); dado(M, [q[0], q[1], g * mix(a[2], .008, .2)], [0, 0, g], .010); }
}
/** Una chela intera con il suo braccio, lato sinistro (s = 1) o destro (s = -1): sono sorelle, non gemelle. Alte e aperte, come lo scorpione che minaccia. */
export function chela(M, s) {
  const r = caso(s > 0 ? 41 : 87), sx = s > 0, spalla = [.18, .62, 1.44], gomito = [.53, .76, 1.73], polso = sx ? [.90, .90, 1.80] : [.89, .86, 1.81], col = sx ? TURCHESE : ACQUA;
  const OTT = [[1, .30], [.80, .86], [.44, .95], [.37, 1.07], [.30, .97], [-.30, .97], [-.37, 1.07], [-.44, .95], [-.80, .86], [-1, .30], [-1, -.30], [-.80, -.86], [-.44, -.95], [-.37, -1.07], [-.30, -.97], [.30, -.97], [.37, -1.07], [.44, -.95], [.80, -.86], [1, -.30]];
  // braccio scatolato, gomito con il perno, puntone e tubo dell'olio
  const st = { stazioni: [[0, 1], [.10, 1.14], [.5, .96], [.90, 1.12], [1, 1]] }; M.vernice(TURCHESE, .55); trave(M, spalla, gomito, [.036, .060], [.032, .048], undefined, st); trave(M, gomito, polso, [.032, .048], [.035, .044], undefined, st); M.ferro(.5, [.13, .12, .11]); trave(M, V.mix(spalla, gomito, .34), V.mix(spalla, gomito, .62), [.0385, .040], [.0365, .038]); { const d = V.n(V.sub(gomito, spalla)), n = V.n(V.x(d, [0, 1, 0])), v = V.x(n, d), g = n[2] > 0 ? 1 : -1; for (const k of [.37, .59]) for (const e of [1, -1]) dado(M, V.add(V.add(V.mix(spalla, gomito, k), n, g * .0375), v, e * .024), V.per(n, g), .008); }
  M.ferro(.5, [.22, .205, .19]); M.tubo(piega([[.16, .45, 1.45], [.44, .56, 1.70], [.53, .70, 1.73]], .09, 3), .016, 7);
  M.tornio([[.0003, -.080], [.052, -.080], [.058, -.072], [.058, .072], [.052, .080], [.0003, .080]], 14, gomito, [0, 1, 0]); dado(M, V.add(gomito, [0, .080, 0]), [0, 1, 0], .022); for (const g of [0, 1, 2, 3]) dado(M, V.add(gomito, [Math.cos(g * 1.57 + .5) * .041, .080, Math.sin(g * 1.57 + .5) * .041]), [0, 1, 0], .007);
  M.gomma(.03, .6); M.tubo(morbida([[.21, .72, 1.40], [.33, .84, 1.56], [.52, .90, 1.70], [.72, .97, 1.74], [polso[0] - .03, polso[1] + .06, 1.78]], 3), .010, 5);
  // U = verso in cui punta, W = faccia larga (in avanti, in fuori e in su), A = verso in cui si apre
  const U = V.n(sx ? [-.49, .15, .86] : [-.60, .13, .79]), F = sx ? [.52, .52, .66] : [.16, .66, .73], W = V.n(V.add(F, U, -V.p(F, U))), A = V.x(U, W), ap = sx ? -.14 : -.30;
  M.con(polso, q => V.add(V.add(V.per(A, q[0]), U, q[1]), W, q[2]), 1.22, () => {
    // polso con il soffietto, mano di lamiera a costole, cerchiatura alla bocca, tre pennellate
    M.gomma(.03, .75); M.tornio([[.040, -.045], [.050, -.034], [.040, -.022], [.050, -.010], [.040, .004]], 11, [0, 0, 0], [0, 1, 0]);
    const S = (y, hv, hw, c, q = OTT) => q.map(([a, b]) => [c + a * hv, y, b * hw]), OT2 = [[1.05, .34], [.80, .98], [-.80, .98], [-1.05, .34], [-1.05, -.34], [-.80, -.98], [.80, -.98], [1.05, -.34]];
    M.vernice(col, .40); solido(M, [[-.012, .046, .040, 0], [.03, .072, .055, 0], [.09, .106, .070, .002], [.17, .132, .077, .008], [.235, .131, .072, .010]].map(q => S(...q)));
    M.ferro(.45, [.165, .155, .145], .45); solido(M, [[.232, .131, .072, .010], [.236, .140, .081, .010], [.285, .136, .077, .010], [.292, .122, .066, .010]].map(q => S(...q, OT2)));
    for (const x of [-.085, -.03, .045, .10]) for (const g of [1, -1]) dado(M, [x, .262, g * .078], [0, 0, g], .0085);
    M.vernice(CREMA, .45); for (const y of sx ? [.085, .118, .151] : [.10, .14]) pennellata(M, [[-.030, y - .012], [.0, y + .004], [.032, y - .010]], .015, (a, b) => [a, b, .0655 + (b - .07) * .085], [0, -.1, 1]);
    // dito fisso (sotto) e dito mobile sul perno (sopra); quello di destra viene da un altro mezzo
    const h = [.042, .038, .033, .027, .018, .006]; M.vernice(col, .55); dito(M, [[-.10, .22], [-.130, .31], [-.126, .43], [-.092, .54], [-.038, .635], [.022, .69]], [[-.015, .25], [-.050, .33], [-.052, .43], [-.030, .53], [.004, .62], [.030, .688]], h, 9, r);
    const pp = [.078, .28], leva = [.200, .372], gira = p => [pp[0] + (p[0] - pp[0]) * Math.cos(ap) - (p[1] - pp[1]) * Math.sin(ap), pp[1] + (p[0] - pp[0]) * Math.sin(ap) + (p[1] - pp[1]) * Math.cos(ap)], g2 = p => [p[0] - pp[0], p[1] - pp[1]];
    M.con([...pp, 0], ruota(0, 0, ap), 1, () => {
      M.vernice(sx ? col : OCRA, .55); dito(M, [[.10, .22], [.147, .30], [.162, .40], [.144, .52], [.100, .62], [.045, .70]].map(g2), [[.040, .26], [.070, .33], [.082, .42], [.074, .52], [.056, .61], [.038, .692]].map(g2), h, 9, r);
      for (const z of [1, -1]) { M.ferro(.4, [.165, .155, .145]); M.tornio([[.036, .040], [.036, .074], [.030, .080], [.0003, .080]], 14, [0, 0, 0], [0, 0, z]); dado(M, [0, 0, z * .080], [0, 0, z], .018); trave(M, [...g2([.140, .362]), z * .016], [...g2(leva), z * .016], [.004, .024], [.004, .014], [0, 1, 0]); }
    });
    // martinetto sul dorso: apre e chiude la chela
    const a = [.156, .035], b = gira(leva), m = [mix(a[0], b[0], .56), mix(a[1], b[1], .56)]; M.ferro(.45, [.165, .155, .145]); for (const z of [1, -1]) trave(M, [.055, .050, z * .021], [.160, .035, z * .021], [.004, .026], [.004, .015], [0, 1, 0]); for (const p of [a, b]) M.tornio([[.0003, -.030], [.0115, -.030], [.0115, .030], [.0003, .030]], 8, [...p, 0], [0, 0, 1]);
    M.vernice(ROSSO, .35, .4); M.tubo([[...a, 0], [...m, 0]], .0185, 9); M.cromo(.15); M.tubo([[...m, 0], [...b, 0]], .0085, 7);
  });
}

// percorso della coda, dalla radice alla vescica: di lato fa una S, così da dietro non copre la strada
const VIA = [[-.02, .88, -1.50], [-.05, 1.01, -1.73], [-.13, 1.28, -1.90], [-.23, 1.62, -1.94], [-.28, 1.97, -1.80], [-.26, 2.26, -1.50], [-.18, 2.45, -1.12], [-.08, 2.50, -.72], [-.01, 2.41, -.33]];
// sezione di un anello, raggio 1: lamiera piegata con quattro costole; [fianco, dorso]. SEZ2 è la stessa senza costole
const SEZ = [[0, .91], [.37, .985], [.45, 1.10], [.53, .94], [.80, .69], [.93, .68], [.91, .52], [1, .02], [.82, -.60], [.42, -.93], [-.42, -.93], [-.82, -.60], [-1, .02], [-.91, .52], [-.93, .68], [-.80, .69], [-.53, .94], [-.45, 1.10], [-.37, .985]], SEZ2 = [[0, .95], [.47, 1.07], [.91, .67], [1.03, .02], [.84, -.62], [.43, -.95], [-.43, -.95], [-.84, -.62], [-1.03, .02], [-.91, .67], [-.47, 1.07]];

/** Un anello corazzato, in piedi lungo +Y e lungo l: soffietto, guscio a costole, cerchiatura imbullonata, cerniere, pinnette. +Z è il dorso */
function anello(M, l, r0, r1, k, rd, piega) {
  const col = [TURCHESE, TURCHESE, ACQUA, OCRA, TURCHESE, null, TURCHESE, TURCHESE][k], am = SEZ.map(() => 1 + (rd() - .5) * .045), R = y => mix(r0, r1, y / l), rug = .38 + .12 * rd();
  const S = (y, q, Z = SEZ) => Z.map(([x, z], i) => { const a = R(y) * q * (Z === SEZ ? am[i] : 1); return [x * a, y, z * a]; }), pelle = () => col ? M.vernice(col, rug) : M.ferro(.6, [.22, .205, .19]);
  M.gomma(.028, .75); M.tornio([[.60, -.035], [.73, -.018], [.60, .000], [.73, .018], [.60, .034], [.72, .058]].map(([q, y]) => [q * r0, y]), 10, [0, 0, 0], [0, 1, 0]);
  pelle(); solido(M, [[.045, .82], [.080, .95], [.15, .97], [l * .5, 1], [l * .785, 1.035], [l * .93, 1.07], [l * .97, 1.09]].map(([y, q]) => S(y, q)), { tappi: false }); M.poli(S(.045, .82, SEZ2), [0, -1, 0]);
  M.gomma(.014, .95); M.poli(S(l * .935, 1.02, SEZ2), [0, 1, 0]); if (k === 2 || k === 6) { M.vernice(CREMA, .5); solido(M, [[.44, 1.020], [.60, 1.030]].map(([y, q]) => S(l * y, q)), { tappi: false }); }
  M.ferro(.45, [.165, .155, .145], .45); solido(M, [[.80, 1.03], [.805, 1.12], [.905, 1.145], [.91, 1.05]].map(([y, q]) => S(l * y, q, SEZ2)), { tappi: false });
  for (const i of k < 5 ? [0, 1, 9, 10, 2, 8] : [0, 1, 9, 10]) { const a = SEZ2[i], b = SEZ2[(i + 1) % 11], q = R(l * .85) * 1.135, n = V.n([b[1] - a[1], 0, a[0] - b[0]]); dado(M, [(a[0] + b[0]) / 2 * q, l * .855, (a[1] + b[1]) / 2 * q], V.p(n, [a[0], 0, a[1]]) < 0 ? V.per(n, -1) : n, .0085); }
  // scaglia a punta sul dorso: copre il giunto, da dietro si vede lamiera e non il buco
  const cala = 1.14 - (.97 * Math.cos(piega) - .085 * Math.sin(piega) / r1 + .10); pelle(); lamiera(M, (u, v) => { const w = mix(-1.05, 1.05, u), q = R(l) * (1.14 - cala * v * v + .015 * Math.sin(u * 12.57)); return [Math.sin(w) * q * .97, l * .90 + v * (r0 * (.55 + 1.0 * piega) * (1 - .60 * Math.abs(w / 1.05) ** 1.6)), Math.cos(w) * q]; }, 6, 2, .006);
  // cerniere sui fianchi: un'orecchia su questo anello, una sul prossimo
  M.ferro(.5, [.165, .155, .145]); for (const g of [1, -1]) {
    const x = g * (r1 * 1.17 + .004); trave(M, [x, l * .82, 0], [x, l + .014, 0], [.005, .024], [.005, .017], [0, 0, 1]); dado(M, [x + g * .005, l, 0], [g, 0, 0], .013);
    if (k) trave(M, [g * (r0 * 1.17 - .007), -.014, 0], [g * r0 * .985, .125, 0], [.005, .016], [.005, .025], [0, 0, 1]);
    tacca(M, [g * R(l * .855) * 1.075, l * .855, R(l * .855) * .42], [g, 0, .10], [0, 1, 0], [.013, .012, .017]);
    // pinnette sulle costole del dorso
    const q = R(l * .8); if (k !== 4 || g > 0) M.piastra([[l * .60, -.012], [l * .92, -.012], [l * (.97 + .03 * rd()), .030 + .014 * rd()]], .008, [g * .47 * q * 1.07, 0, 1.08 * q * 1.07], [0, 1, 0], V.n([g * .30, 0, 1]));
  }
}
/** Tutta la coda: culla, otto anelli, vescica, pungiglione, faro in punta, tiranti */
export function coda(M) {
  const via = morbida(VIA, 10), L = [0]; for (let i = 1; i < via.length; i++) L.push(L[i - 1] + V.l(V.sub(via[i], via[i - 1])));
  const tot = L[L.length - 1], dove = s => { let k = 1; while (k < via.length - 1 && L[k] < s) k++; return V.mix(via[k - 1], via[k], (s - L[k - 1]) / (L[k] - L[k - 1])); };
  const N = 8, q = .955, l0 = tot * (1 - q) / (1 - q ** N), nodi = [via[0]], rd = caso(17); let s = 0; for (let k = 0; k < N; k++) { s += l0 * q ** k; nodi.push(dove(Math.min(s, tot))); }
  const r = k => mix(.158, .080, k / N), base = (a, p) => { const D0 = V.sub(p, [-.12, 1.50, -1.0]), D = V.n(V.add(D0, a, -V.p(D0, a))), S = V.x(a, D); return z => V.add(V.add(V.per(S, z[0]), a, z[1]), D, z[2]); }, B = [], tir = [[], []];
  for (let k = 0; k < N; k++) { const a = nodi[k], b = nodi[k + 1], ax = V.n(V.sub(b, a)), l = V.l(V.sub(b, a)), dopo = k < N - 1 ? V.n(V.sub(nodi[k + 2], b)) : V.n([.01, -.30, .95]); B[k] = base(ax, V.mix(a, b, .5)); M.con(a, B[k], 1, () => anello(M, l, r(k), r(k + 1), k, rd, Math.acos(lim(V.p(ax, dopo), -1, 1)))); for (const g of [0, 1]) tir[g].push(V.add(a, B[k]([(g ? -1 : 1) * (r(k + .855) * 1.09 + .010), l * .855, r(k + .855) * .42]))); }
  // tiranti d'acciaio lungo i fianchi: sono loro che la fanno piegare
  M.mat([.42, .40, .37], .35, .9, .25, TIPO.FERRO); for (const g of [0, 1]) M.tubo([V.add(nodi[0], [g ? -.17 : .17, .02, .10]), ...tir[g]], .0055, 5);
  // cavo elettrico del faro, legato alle cerchiature
  M.gomma(.022, .5); M.tubo([V.add(nodi[0], [.16, .10, .02]), ...B.flatMap((f, k) => { const l = V.l(V.sub(nodi[k + 1], nodi[k])), q = r(k + .4), w = r(k + .855); return [V.add(nodi[k], f([q * 1.06 + .012, l * .42, q * .72 + .010])), V.add(nodi[k], f([w * 1.06 + .004, l * .855, w * .79]))]; }), V.add(nodi[N], base(V.n([.01, -.30, .95]), nodi[N])([.09, .16, -.13]))], .0065, 4, { aperto: true });
  // vescica e pungiglione
  const e = nodi[N], ax = V.n([.01, -.30, .95]), Bv = base(ax, e); M.con(e, Bv, 1, () => {
    M.gomma(.028); M.tornio([[.050, -.03], [.060, -.015], [.050, 0], [.060, .015], [.050, .05]], 11, [0, 0, 0], [0, 1, 0]);
    const G = (w, t, a = 0) => { const q = .125 * Math.sin(Math.PI * Math.pow(mix(.10, .93, t), .85)) ** .72 + a, c = Math.cos(w), z = Math.sin(w); return [c * q, .03 + t * .29, z * q * (z < 0 ? 1.12 : .92) - .012 * Math.sin(t * 3.14)]; };
    M.vernice(TURCHESE, .5); M.griglia((i, j) => G(i / 14 * 6.28318, j / 9), 14, 9, { chiusa: true, gira: true }); M.ferro(.35, [.30, .28, .25]); for (const w of [.55, 2.6, 4.1, 5.32]) M.tubo([.08, .22, .36, .5, .64, .78, .92].map(t => G(w, t, .001)), t => .0055 + .0012 * Math.sin(t * 50), 4, { aperto: true });
    M.ferro(.45, [.165, .155, .145]); M.tornio([[.050, .285], [.066, .285], [.066, .305], [.052, .325], [.046, .33]], 12, [0, 0, -.004], [0, 1, 0]);
    M.mat([.46, .44, .41], .24, 1, .25, TIPO.FERRO); M.tubo(morbida([[0, .30, -.004], [0, .40, .006], [0, .50, -.012], [0, .59, -.075], [0, .645, -.175]], 4), t => .050 * (1 - t) ** .75 + .0015, 10);
  });
  // faro sotto la vescica, con la gabbietta
  const f = V.add(e, Bv([0, .20, -.215])); occhio(M, f, [.02, -.16, .98], .080, OCRA, V.add(e, Bv([0, .10, -.10])));
  // culla alla radice: flangia imbullonata e sei tubi saldati al telaio
  const a0 = V.n(V.sub(nodi[1], nodi[0])), c = nodi[0]; M.ferro(.55, [.22, .20, .185]); M.tornio([[.0003, -.034], [.186, -.034], [.192, -.028], [.192, -.008], [.186, -.002], [.0003, -.002]], 20, c, a0); const Q = versoY(a0); for (let k = 0; k < 8; k++) { const w = k / 8 * 6.28318 + .2; dado(M, V.add(c, Q([Math.cos(w) * .172, -.002, Math.sin(w) * .172])), a0, .012); }
  M.vernice(TURCHESE, .5); for (const g of [1, -1]) { M.tubo([[g * .33, .86, -1.39], V.add(c, [g * .15, -.02, .03])], .021, 8); M.tubo([[g * .27, .43, -1.42], V.add(c, [g * .11, -.13, .0])], .021, 8); M.tubo([[g * .388, 1.25, -1.03], V.add(c, [g * .11, .11, .08])], .018, 8); }
  return { nodi, B, r };
}

/** Corno a lira, da gazzella: creste ad anello fitte e vive, un po' oblique, qualcuna scheggiata, con lo sporco nelle gole; la punta è liscia e scura. */
function lira(M, P, r0, seg = 10, N = 19) {
  const C = morbida(P, 10), n = C.length - 1, L = [0], A = [], r = caso(77), R = [[0, 0, .7], [.125, 0, .7]]; let su = [0, 1, 0]; for (let i = 1; i <= n; i++) L.push(L[i - 1] + V.l(V.sub(C[i], C[i - 1])));
  for (let i = 0; i <= n; i++) { const t = V.n(V.sub(C[Math.min(n, i + 1)], C[Math.max(0, i - 1)])), u = V.n(V.x(su, t)); su = V.x(t, u); A.push([u, su, t]); }
  // righe [posto lungo il corno, altezza della cresta, chiaro-scuro, dente scheggiato]: quattro per anello, poi la punta
  for (let k = 0; k < N; k++) { const q = j => mix(.145, .70, (j / N) ** .94), via = 1 - sm(.62, 1.04, k / N), h = .23 * via * (.8 + .4 * r()), sch = r() < .45 ? Math.floor(r() * seg) : -1; for (const [f, e, g] of [[0, 0, .42], [.40, .06, .56], [.54, 1, 1.18], [.80, .90, 1.02]]) R.push([mix(q(k), q(k + 1), f), h * e, mix(1, g, Math.min(1, via * 1.3)), sch]); }
  for (const t of [.70, .76, .82, .88, .94, 1]) R.push([t, 0, 1, -1]);
  const F = R.map(([t, h, g, sch]) => { let k = 1; while (k < n && L[k] < t * L[n]) k++; const f = lim((t * L[n] - L[k - 1]) / (L[k] - L[k - 1]), 0, 1), [u, v, w] = [0, 1, 2].map(q => V.n(V.mix(A[k - 1][q], A[k][q], f))); return { t, h, g, sch, u, v, w, c: V.mix(C[k - 1], C[k], f), r: r0 * ((1 - t) ** .62 * .985 + .015) }; });
  M.osso(); M.griglia((i, j) => { const o = F[j], a = -(i % seg) / seg * 6.28318, h = o.h * (o.sch === i % seg ? .25 : 1) * (1 + .18 * Math.sin(a * 2 + j)), x = Math.cos(a), y = Math.sin(a), q = o.r * (1 + h + .02 * Math.sin(i % seg * 2.4 + o.t * 31)); return V.add(V.add(V.add(o.c, o.u, x * q), o.v, y * q * .95), o.w, o.r * .20 * x * Math.min(1, o.t * 9)); }, seg, F.length - 1,
    { chiusa: true, gira: true, colore: (i, j) => { const o = F[j]; return V.per(V.mix([.40, .32, .215], [.040, .030, .024], sm(.50, .95, o.t + .04 * Math.sin(i % seg * 1.9))), o.g * (1 + .06 * Math.sin(i % seg * 3.1 + j))); } });
}

/** Corna a lira, sottili e altissime, piantate in due bicchieri saldati agli angoli del tetto */
export function corna(M) {
  M.due(() => {
    const P = [[.345, 1.52, .20], [.505, 1.665, .17], [.725, 1.85, .125], [.855, 2.10, .105], [.835, 2.39, .145], [.725, 2.66, .235], [.655, 2.905, .385]], d = V.n(V.sub(P[1], P[0])), c = V.add(P[0], d, -.027); lira(M, P, .0545);
    M.ferro(.5, [.22, .205, .19]); M.tornio([[.050, -.05], [.060, -.045], [.064, .115], [.071, .118], [.071, .135], [.060, .137]], 13, c, d); const Q = versoY(d); for (const w of [.4, 1.97, 3.54, 5.11]) dado(M, V.add(c, Q([Math.cos(w) * .063, .07, Math.sin(w) * .063])), Q([Math.cos(w), 0, Math.sin(w)]), .010);
    M.stoffa(CUOIO, .8); fascia(M, V.add(c, d, .134), V.add(c, d, .232), .0555, 4, 9);
  });
}
