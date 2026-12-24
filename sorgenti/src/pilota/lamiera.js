// Il corpo del pilota: uno che si è costruito tutto dai rottami. Casco di lamiera di carrozzeria con due corna di ariete legate col fil di ferro,
// giacca corta di cuoio col collo di pelo, imbracatura, segnali stradali e parafanghi al posto dell'armatura, tanica e bombola sulla schiena, falde di strisce.
// Ogni parte ha la sua funzione. Si modella il lato sinistro (+X) e, dove serve, lo specchio lo fa M.due.
import { V, mix, sm, lim, curvaPunti, morbida, TIPO } from '../attrezzi.js';
import { rum, caso } from '../rumore.js';
import { Pelle } from './pelle.js';

const GIRO = 6.28318, { sin, cos, abs, sign, hypot, PI } = Math;
/** I tipi in più che il materiale del pilota conosce (vedi materiale.js) */
const T = { CUOIO: .75, TELA: 1, PELO: 1.5, LENTE: 1.75 };
/** Rumore in tre dimensioni alla buona: f = quante gobbe al metro */
const onda3 = (p, f, s = 0) => rum(p[0] * f + p[2] * f * .73 + s, p[1] * f - p[2] * f * .41 + s * 1.7);
const pot = (x, e) => sign(x) * Math.pow(abs(x), e); // per le sezioni un po' squadrate

// ---- colori (lineari)
const C = {
  giacca: [.036, .019, .012], cinghia: [.030, .019, .013], bretella: [.120, .064, .031], cuoioChiaro: [.155, .078, .034], guanto: [.270, .155, .068], stivale: [.040, .025, .017],
  calzoni: [.170, .142, .100], tela: [.360, .285, .190], telaScura: [.130, .108, .082], acqua: [.030, .125, .120], nero: [.016, .015, .014],
  crema: [.46, .40, .28], rosso: [.250, .016, .010], giallo: [.50, .26, .020], ferro: [.13, .12, .11], verdino: [.060, .135, .125],
};

/** Una Pelle che sa anche cucire: cuoio e tela portano, al posto di ruvidità e metallo, la misura lungo il pezzo (m) e quanto si è vicini al bordo:
 *  0 dentro, +1 bordo cucito, -1 bordo sfilacciato. Il materiale ci disegna cuciture e fili. */
class Sarto extends Pelle {
  /** I triangoli con un lato più corto di mezzo millimetro (le punte dei tornii) non si vedono: si saltano */
  tri(a, b, c) { const P = this.p, d = (i, j) => (P[i * 3] - P[j * 3]) ** 2 + (P[i * 3 + 1] - P[j * 3 + 1]) ** 2 + (P[i * 3 + 2] - P[j * 3 + 2]) ** 2; if (d(a, b) > 2.5e-7 && d(b, c) > 2.5e-7 && d(c, a) > 2.5e-7) super.tri(a, b, c); }
  cuoio(col, usura = .4) { return this.mat(col, 0, 0, usura, T.CUOIO); }
  tela(col, usura = .4) { return this.mat(col, 0, 0, usura, T.TELA); }
  pelo(col) { return this.mat(col, 1, 0, 0, T.PELO); }
  /** Come griglia, ma bordo(i, j) -> [misura, bordo] */
  panno(f, ni, nj, bordo, op = {}) { const m = this.mm, c = this.col; this.griglia(f, ni, nj, { ...op, colore: (i, j) => { const [s, b] = bordo(i, j); this.mm = [s, b, m[2], m[3]]; return op.colore ? op.colore(i, j) : c; } }); this.mm = m; }
  /** Tubo di stoffa o pelle lungo pt: raggio R(angolo, t, metri, i). ref = dove guarda l'angolo zero. op.bordi = [inizio, fine] */
  loft(pt, ref, R, na, op = {}) {
    const n = pt.length - 1, L = [0]; for (let k = 1; k <= n; k++) L.push(L[k - 1] + V.l(V.sub(pt[k], pt[k - 1])));
    const A = pt.map((p, k) => { const t = V.n(V.sub(pt[Math.min(n, k + 1)], pt[Math.max(0, k - 1)])), u = V.n(V.add(ref, t, -V.p(ref, t))); return { p, u, v: V.x(t, u) }; });
    const f = (i, j) => { const a = (i % na) / na * GIRO, { p, u, v } = A[j], r = R(a, L[j] / L[n], L[j], j), [x, y] = Array.isArray(r) ? r : [r * cos(a), r * sin(a)]; return V.add(V.add(p, u, x), v, y); }, [b0, b1] = op.bordi || [0, 0];
    this.panno(f, na, n, (i, j) => [i / na * L[n] * 2, j === 0 ? b0 : j === n ? b1 : 0], { chiusa: true, colore: op.colore });
  }
  /** Cinghia: P punti, N normali (dove guarda la faccia), w larghezza, sp spessore */
  cinghia(P, N, w, sp = .004, op = {}) {
    const n = P.length - 1, L = [0]; for (let k = 1; k <= n; k++) L.push(L[k - 1] + V.l(V.sub(P[k], P[k - 1]))); const ch = op.chiusa, cu = op.cucita ? 1 : .55; // .55 = bordo consumato ma senza filo
    const A = P.map((p, k) => { const t = V.n(V.sub(P[ch ? (k + 1) % n : Math.min(n, k + 1)], P[ch ? (k - 1 + n) % n : Math.max(0, k - 1)])); return { p, t, n: N[k], b: V.n(V.x(t, N[k])) }; }), q = (k, v, h) => V.add(V.add(A[k].p, A[k].b, v * w / 2), A[k].n, h);
    if (op.sottile) return this.panno((k, j) => q(k, 1 - j, j === 1 ? sp : 0), n, 2, (k, j) => [L[k], abs(j - 1) * cu]); // bombata, senza fianchi: metà dei triangoli
    this.panno((k, j) => q(k, 1 - j, sp - (j === 1 ? 0 : sp * .25)), n, 2, (k, j) => [L[k], abs(j - 1) * cu]);
    for (const v of [1, -1]) this.panno((k, j) => q(k, v, j ? sp * .75 : -sp), n, 1, k => [L[k], 1], { gira: v < 0 });
  }
  /** Lamiera piegata con spessore: f(u, v, h) con u, v in 0..1 e h = altezza sopra il corpo. Il verso buono è (d/du) x (d/dv). colore(i, j) per riquadro, se c'è, fa le tinte nette */
  lastra(f, ni, nj, sp, op = {}) {
    const U = op.u || (i => i / ni), W = op.v || (j => j / nj), P = (i, j, h) => f(U(i), W(j), h);
    if (op.colore) { const col = this.col, nm = (i, j) => { const e = .02, a = f(lim(U(i) - e, 0, 1), W(j), sp), b = f(lim(U(i) + e, 0, 1), W(j), sp), c = f(U(i), lim(W(j) - e, 0, 1), sp), d = f(U(i), lim(W(j) + e, 0, 1), sp); return V.n(V.x(V.sub(b, a), V.sub(d, c))); };
      for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { this.col = op.colore(i, j); const v = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => this.vert(P(a, b, sp), nm(a, b))); this.tri(v[0], v[1], v[2]); this.tri(v[0], v[2], v[3]); } this.col = op.taglio || col;
    } else this.griglia((i, j) => P(i, j, sp), ni, nj);
    for (let i = 0; i < ni; i++) { this.poli([P(i, 0, sp), P(i, 0, 0), P(i + 1, 0, 0), P(i + 1, 0, sp)]); this.poli([P(i + 1, nj, sp), P(i + 1, nj, 0), P(i, nj, 0), P(i, nj, sp)]); }
    for (let j = 0; j < nj; j++) { this.poli([P(0, j, sp), P(0, j + 1, sp), P(0, j + 1, 0), P(0, j, 0)]); this.poli([P(ni, j + 1, sp), P(ni, j, sp), P(ni, j, 0), P(ni, j + 1, 0)]); }
  }
  /** Ribattino basso: pochi triangoli */
  ribattino(p, n, r = .005) { this.tornio([[r, 0], [.0002, r * .75]], 6, p, V.n(n)); }
  /** Dado esagonale a spigoli vivi */
  dado(p, n, r = .006) { n = V.n(n); const u = V.n(V.x(abs(n[1]) > .9 ? [1, 0, 0] : [0, 1, 0], n)), v = V.x(n, u), q = (k, h) => V.add(V.add(V.add(p, u, cos(k * 1.0472 + .3) * r * 1.45), v, sin(k * 1.0472 + .3) * r * 1.45), n, h), S = [0, 1, 2, 3, 4, 5]; for (const k of S) this.poli([q(k, -.001), q(k + 1, -.001), q(k + 1, r), q(k, r)], V.add(V.per(u, cos(k * 1.0472 + .82)), v, sin(k * 1.0472 + .82))); this.poli(S.map(k => q(k, r)), n); }
  /** Fibbia di ferro: c centro, t lungo la cinghia, n in fuori */
  fibbia(c, t, n, w = .034, h = .028) { const e = this.mm, k = this.col; t = V.n(t); n = V.n(n); const b = V.x(n, t), q = (x, y, z = .004) => V.add(V.add(V.add(c, t, x * h / 2), b, y * w / 2), n, z); this.ferro(.25, [.34, .32, .29], .38); this.tubo([q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), q(-1, -1)], .0034, 3, { aperto: true }); this.tubo([q(-1, 0, .005), q(1.25, .06, .008)], .0026, 3, { aperto: true }); this.mm = e; this.col = k; }
  /** Catena di maglie leggere (circa 40 triangoli l'una) */
  catenella(pt, r = .0036, passo = .042) {
    const m = morbida(pt, 8), L = [0]; for (let i = 1; i < m.length; i++) L.push(L[i - 1] + V.l(V.sub(m[i], m[i - 1]))); const tot = L[L.length - 1], n = Math.round(tot / (passo * .78)), dove = s => { let k = 1; while (k < m.length - 1 && L[k] < s) k++; return V.mix(m[k - 1], m[k], lim((s - L[k - 1]) / (L[k] - L[k - 1] || 1), 0, 1)); };
    for (let k = 0; k < n; k++) { const p = dove((k + .5) / n * tot), d = V.n(V.sub(dove((k + .8) / n * tot), dove((k + .2) / n * tot))), u = V.n(V.x(abs(d[2]) > .9 ? [1, 0, 0] : [0, 0, 1], d)), v = V.x(d, u), z = k % 2 ? V.n(V.add(u, v, .5)) : V.n(V.add(v, u, -.5)), c = []; for (let j = 0; j <= 5; j++) { const a = j / 5 * GIRO; c.push(V.add(V.add(p, d, cos(a) * passo * .52), z, sin(a) * passo * .34)); } this.tubo(c, r, 3, { aperto: true }); }
  }
}

// ==== misure del corpo, usate da chi ci appoggia sopra qualcosa ====
const tab = (t, y) => curvaPunti(t, y);
const LARGO = [[.92, .176], [.95, .172], [1.05, .150], [1.16, .162], [1.28, .186], [1.37, .194], [1.42, .184], [1.455, .142], [1.485, .092], [1.52, .070]];
const DAVANTI = [[.92, .126], [.95, .122], [1.05, .104], [1.20, .120], [1.31, .124], [1.41, .106], [1.47, .076], [1.52, .062]], DIETRO = [[.92, .138], [.95, .134], [1.05, .112], [1.20, .124], [1.33, .138], [1.42, .120], [1.47, .088], [1.52, .066]];
const asseZ = y => mix(0, -.018, sm(.95, 1.5, y));
/** Punto sulla giacca: a = 0 davanti, cresce verso la sua sinistra; h = quanto fuori */
function busto(a, y, h = 0, pieghe = 1) {
  const s = sin(a), c = cos(a), lato = V.n([s / .17, 0, c / .12]), su = sm(1.40, 1.50, y) * .8, n = V.n([lato[0], su, lato[2]]);
  // pieghe: strizzate in vita e sotto le ascelle, stirate sulle scapole
  const vita = Math.exp(-(((y - 1.045) / .06) ** 2)), asc = Math.exp(-(((y - 1.29) / .10) ** 2)) * sm(.45, .95, abs(s)), g = vita * .0095 * sin(y * 118 + sin(a * 2 + .7) * 2.6 + rum(a * 1.7, y * 9) * 3) + asc * .0085 * sin(y * 78 - abs(c) * 6 * sign(c) + rum(a, 3) * 2) + .0045 * sin(a * 6 + y * 14 + 2 * rum(a, y * 4)) * sm(1.1, .95, y) + rum(a * 1.5 + 7, y * 11) * .0105 - (c < 0 ? .006 * Math.exp(-((s / .16) ** 2)) * sm(1.05, 1.25, y) : 0);
  return V.add([pot(s, .88) * tab(LARGO, y), y, asseZ(y) + pot(c, .90) * tab(c > 0 ? DAVANTI : DIETRO, y)], n, h + g * pieghe * (1 - sm(1.42, 1.48, y)));
}
const normaleBusto = (a, y) => { const e = .02, u = V.sub(busto(a + e, y), busto(a - e, y)), v = V.sub(busto(a, y + e), busto(a, y - e)); return V.n(V.x(u, v)); };
/** L'angolo che sulla giacca, a quell'altezza, dà quella x (davanti o dietro) */
const angoloDi = (x, y, dietro) => { const k = Math.asin(lim(pot(x / tab(LARGO, y), 1 / .88), -1, 1)); return dietro ? PI - k : k; };
/** Punto e normale sulla giacca partendo da x e y */
const suGiacca = (x, y, dietro, h) => { const a = angoloDi(x, y, dietro); return [busto(a, y, h, .35), normaleBusto(a, y)]; };

const BR = V.n([1, -1, 0]); // verso delle braccia nella posa di costruzione
/** Come segue le ossa la giacca (e tutto ciò che ci sta sopra) */
const pesiBusto = p => { const y = p[1], b = 1 - sm(.97, 1.09, y), t = sm(1.12, 1.27, y), l = p[0] > 0 ? 'S' : 'D', k = sm(.11, .19, abs(p[0])) * sm(1.30, 1.42, y), c = sm(1.47, 1.54, y) * .5; return [['bacino', b], ['vita', (1 - b) * (1 - t)], ['petto', t * (1 - k * .75) * (1 - c)], k > 0 ? ['spalla' + l, t * k * .5] : ['collo', t * c], ['braccio' + l, t * k * .25]]; };
const pesiBraccio = p => { const l = p[0] > 0 ? 'S' : 'D', q = [abs(p[0]), p[1], 0], d = (x, y) => (q[0] - x) * BR[0] + (q[1] - y) * BR[1], m = sm(-.022, .018, d(.565, 1.055)), g = sm(-.045, .045, d(.385, 1.235)), b = sm(-.055, .070, d(.185, 1.435)), s = sm(.05, .16, q[0]); return [['mano' + l, m], ['gomito' + l, g * (1 - m)], ['braccio' + l, b * (1 - g)], ['spalla' + l, (1 - b) * s], ['petto', (1 - b) * (1 - s)]]; };
const pesiGamba = p => { const y = p[1], l = p[0] > 0 ? 'S' : 'D', b = sm(.84, 1.0, y), g = 1 - sm(.455, .555, y), c = 1 - sm(.075, .135, y); return [['bacino', b], ['coscia' + l, (1 - b) * (1 - g)], ['ginocchio' + l, g * (1 - c)], ['caviglia' + l, c]]; };
const pesiPiede = p => { const l = p[0] > 0 ? 'S' : 'D', g = sm(.075, .135, p[1]), t = sm(.075, .130, p[2]) * (1 - g); return [['ginocchio' + l, g], ['punta' + l, t], ['caviglia' + l, (1 - g) * (1 - t)]]; };
/** Falde (dietro) e lembi (davanti): fr = 0 dietro, 1 davanti */
const pesiFalda = fr => p => { const y = p[1], b = sm(.85, .955, y), g = 1 - sm(.56, .72, y), s = sm(-.06, .06, p[0]), n = fr > .5 ? 'lembo' : 'falda'; return s > .02 && s < .98 && b < .9 ? [[n + 'S', s * (1 - b) * (1 - g)], [n + 'D', (1 - s) * (1 - b) * (1 - g)], [n + '2S', s * (1 - b) * g], [n + '2D', (1 - s) * (1 - b) * g], ['bacino', b]] : [['bacino', b], [n + (s > .5 ? 'S' : 'D'), (1 - b) * (1 - g)], [n + '2' + (s > .5 ? 'S' : 'D'), (1 - b) * g]]; };

// ==== gambe ====
const GAMBA = [[.090, .955, -.008], [.097, .80, .000], [.103, .62, .014], [.105, .505, .018], [.107, .42, .004], [.110, .31, -.014]];
const assGamba = y => { const t = GAMBA.map(p => [p[1], p]).reverse(), k = c => curvaPunti(t.map(([q, p]) => [q, p[c]]), y); return [k(0), y, k(2)]; };
function calzoni(M) {
  M.pesi(pesiGamba); M.tela(C.calzoni, .55);
  // il cavallo: una conca che chiude fra le gambe
  M.panno((i, j) => { const a = i / 14 * GIRO, y = [1.00, .90, .845, .820][j], w = [.150, .165, .120, .02][j], d = [.105, .100, .066, .015][j]; return [pot(sin(a), .85) * w, y, -.006 + cos(a) * d]; }, 14, 3, () => [0, 0], { chiusa: true, gira: true });
  const Y = [.955, .89, .82, .75, .685, .63, .59, .56, .53, .50, .47, .44, .41, .385, .36, .33], r = [[.31, .056], [.345, .074], [.385, .078], [.44, .070], [.505, .072], [.60, .080], [.72, .090], [.86, .097], [.955, .096]];
  M.due(s => M.loft(Y.map(assGamba), [0, 0, 1], (a, t, m, j) => {
    const y = Y[j], c = cos(a), e = s * 5.3, gin = Math.exp(-(((y - .505) / .085) ** 2)), giu = sm(.47, .39, y), su = sm(.70, .90, y);
    // dietro al ginocchio la tela si accartoccia, sul davanti si tende; sopra lo stivale si ammucchia, sulla coscia cade in pieghe di traverso
    const g = gin * (.55 - .45 * c) * .0115 * sin(y * 112 + e + sin(a) * .8) + giu * .0110 * sin(y * 118 + sin(a + e) * 1.7) + su * .0065 * sin(y * 62 + a * 2 + e) + (1 - giu) * .0045 * sin(a * 3 + y * 17 + e) + rum(a * 1.3 + e, y * 13) * .0085;
    return tab(r, y) * (1 + .08 * su * (c < 0 ? -c : .25 * c) + gin * .05 * max0(c)) + g;
  }, 12));
  // toppa di cuoio sul ginocchio destro, cucita larga
  M.cuoio(C.cuoioChiaro, .6); M.panno((i, j) => { const u = i / 5 * 2 - 1, y = mix(.448, .605, j / 4), p = assGamba(y), a = u * .95, q = tab(r, y) * (1 + .06 * cos(a)) + (i % 5 && j % 4 ? .011 : .006); return [-(p[0] - sin(a) * q), y + u * .012, p[2] + cos(a) * q]; }, 5, 4, (i, j) => [j * .04 + i * .025, i === 0 || i === 5 || j === 0 || j === 4 ? 1 : 0]);
  // tascone sulla coscia sinistra, di fuori, con la patta
  const tasca = (a0, a1, y0, y1, h, bo) => M.panno((i, j) => { const u = i / 4, v = j / 3, y = mix(y0, y1, v) + .006 * sin(u * 3), a = -mix(a0, a1, u), p = assGamba(y), b = i % 4 && j % 3 ? 1 : 0, q = tab(r, y) * 1.03 + h * (b ? 1 : .45); return [p[0] - sin(a) * q, y, p[2] + cos(a) * q]; }, 4, 3, (i, j) => [i * .035 + j * .04, b0(i % 4 === 0 || j % 3 === 0)], {});
  const b0 = x => x ? 1 : 0; M.tela(V.per(C.calzoni, .85), .6); tasca(.75, 2.25, .625, .765, .020); M.tela(V.per(C.calzoni, 1.1), .6); tasca(.70, 2.30, .735, .790, .026);
}
const max0 = x => Math.max(0, x);

// ==== stivali e parastinchi ====
const PIEDE = [[-.104, .030, .095], [-.094, .040, .116], [-.055, .046, .140], [.000, .048, .148], [.050, .052, .124], [.100, .057, .101], [.145, .056, .089], [.178, .050, .080], [.196, .040, .068], [.205, .022, .052]]; // quota lungo il piede, mezza larghezza, altezza
const sulPiede = (a, z, h = 0) => { const w = curvaPunti(PIEDE.map(p => [p[0], p[1]]), z), t = curvaPunti(PIEDE.map(p => [p[0], p[2]]), z), y0 = .022, x = pot(sin(a), cos(a) < 0 ? .45 : .8), y = pot(cos(a), .8); return [.112 + max0(z) * .06 - x * (w + h), y0 + (t - y0) * (.5 + .5 * y) + h * y, z + h * sm(.12, .19, z)]; };
function stivali(M) {
  M.due(s => {
    M.pesi(pesiPiede); M.cuoio(C.stivale, .75); const Z = PIEDE.map(p => p[0]), SP = { sottile: true };
    M.panno((i, j) => { const a = i / 10 * GIRO; return sulPiede(a, Z[j], onda3([Z[j], sin(a), s], 21) * .004 + .003 * sin(Z[j] * 160) * sm(.03, .07, Z[j]) * max0(cos(a))); }, 10, 9, () => [0, 0], { chiusa: true }); for (const j of [0, 9]) M.poli([...Array(10).keys()].map(i => sulPiede(i / 10 * GIRO, Z[j])), [0, .2, j ? 1 : -1]);
    // gambale: pieghe alla caviglia, bordo rivoltato in alto
    const Y = [.085, .118, .148, .180, .225, .285, .335, .372, .350], r = [[.085, .052], [.12, .0535], [.17, .055], [.25, .063], [.33, .0705], [.37, .074]];
    M.loft(Y.map(y => [.110, y, mix(-.022, -.016, sm(.1, .35, y))]), [0, 0, -1], (a, t, m, j) => { const y = Y[j], c = cos(a), q = tab(r, y) - (j === 8 ? .011 : 0) + Math.exp(-(((y - .148) / .04) ** 2)) * (j % 2 ? .0055 : -.0055) + rum(a + s * 4, y * 14) * .005, k = 1 + .10 * abs(c) * sm(.30, .12, y); return q * k; }, 11);
    // suola ritagliata da un battistrada: tasselli lungo il bordo
    M.gomma(.026, .92); const n = 20, B = []; for (let k = 0; k < n; k++) { const a = k / n * GIRO, z = .050 - cos(a) * .160, w = curvaPunti(PIEDE.map(p => [p[0], p[1]]), lim(z, -.102, .190)) * mix(.60, 1, Math.sqrt(abs(sin(a)))) + .005, d = k % 2 ? .005 : 0, cx = .112 + max0(z) * .06; B.push([cx + sin(a) * (w + d), z + (cos(a) > 0 ? -d : d), z > -.045 && z < .015 ? .012 : 0, cx + sin(a) * (w - .010), z + cos(a) * .010]); }
    for (let k = 0; k < n; k++) { const a = B[k], b = B[(k + 1) % n]; M.poli([[a[3], .054, a[4]], [a[0], .040, a[1]], [b[0], .040, b[1]], [b[3], .054, b[4]]], [a[0] - .11, .06, a[1] - .05]); M.poli([[a[0], .040, a[1]], [b[0], .040, b[1]], [b[0], b[2], b[1]], [a[0], a[2], a[1]]], [a[1] - b[1], 0, b[0] - a[0]].map(x => -x)); M.poli([[.112, .010, .045], [a[0], a[2], a[1]], [b[0], b[2], b[1]]], [0, -1, 0]); }
    // puntale di lamiera
    M.ferro(s > 0 ? .50 : .78, [.20, .18, .16], .42); const pun = (u, v, h) => { const a = mix(-2.0, 2.0, u) * (1 + .35 * v * v); return sulPiede(a, mix(s > 0 ? .122 : .136, .2075, v) - (1 - v) * .014 * cos(a), h + .002 + .003 * rum(u * 5 + s, v * 3)); }; M.lastra(pun, 6, 3, .004); M.poli([0, 1, 2, 3, 4, 5, 6].map(i => pun(i / 6, 1, .004)), [0, .2, 1]);
    for (const u of [.2, .5, .8]) M.ribattino(pun(u, .14, .004), [(.5 - u) * 1.6, 1, 0], .005);
    // cinghie con fibbia: collo del piede e caviglia
    M.cuoio(C.cinghia, .7); const giro = (y, inc, rr, w) => { const P = [], N = []; for (let k = 0; k <= 10; k++) { const a = -k / 10 * GIRO, q = curvaPunti(r, lim(y, .085, .36)) * rr + .004, d = [sin(a), 0, cos(a)]; P.push([.110 + d[0] * q, y - d[2] * inc, -.020 + d[2] * q * 1.08]); N.push(d); } M.cinghia(P, N, w, .005, { chiusa: true, ...SP }); };
    giro(.155, .034, 1.12, .024); giro(.245, .004, 1.07, .024); M.fibbia([.110 + .070, .245, .000], [0, 0, 1], [1, 0, .15], .032, .026);
  });
}
/** Un punto attorno allo stinco: a = 0 davanti (verso l'esterno se positivo), q = distanza dall'asse */
const stinco = (a, y, q) => { const p = y > .31 ? assGamba(y) : [.110, y, -.016]; return [p[0] + sin(a) * q, y, p[2] + cos(a) * q]; };
function parastinchi(M) {
  // sinistra: pezzo di segnale a frecce gialle e nere, piegato a mano e ammaccato
  M.rigido('ginocchioS'); M.vernice(C.giallo, .34, .5);
  const giallo = (u, v, h) => { const a = (u * 2 - 1), y = mix(.150, .430, v) + .045 * (1 - abs(a)) - .02; return stinco(a * mix(.95, 1.25, v) + .06, y, mix(.078, .094, sm(.1, 1, v)) + h + .012 * (1 - abs(a)) - .012 * Math.exp(-(((u - .3) / .16) ** 2) - ((v - .62) / .13) ** 2) + .008 * a * a); };
  M.lastra(giallo, 6, 7, .003, { colore: (i, j) => j % 2 ? C.nero : C.giallo, taglio: C.ferro }); M.ferro(.6); for (const [u, v] of [[.07, .1], [.07, .88], [.93, .1], [.93, .88]]) M.ribattino(giallo(u, v, .003), [u < .5 ? -1 : 1, 0, .4], .006);
  // coprimozzo sul ginocchio sinistro
  M.pesi(() => [['ginocchioS', .6], ['cosciaS', .4]]); M.cromo(.62); M.tornio([[.066, -.026], [.067, -.018], [.060, -.008], [.050, -.011], [.043, .006], [.022, .012], [.017, .019], [.0002, .021]], 14, [.108, .530, .113], V.n([.10, .22, 1]));
  M.ferro(.8); for (let k = 0; k < 5; k++) { const a = k / 5 * GIRO; M.ribattino([.108 + cos(a) * .031, .530 + sin(a) * .031 + .003, .124], [.1, .22, 1], .0045); }
  // destra: lamiera ondulata arrugginita, con uno squarcio in alto
  M.rigido('ginocchioD'); M.ferro(.95, [.17, .15, .13], .55);
  const on = (u, v, h) => { const a = (u * 2 - 1), top = .462 - .030 * a - .040 * Math.exp(-(((u - .72) / .10) ** 2)), y = mix(.135, top, v), p = stinco(a * 1.28 - .08, y, mix(.076, .094, sm(0, .9, v)) + h + .0070 * cos(u * 6 * GIRO) + .014 * v * v * a * a); return [-p[0], p[1], p[2]]; };
  M.lastra((u, v, h) => on(1 - u, v, h), 18, 2, .003);
  // cinghie dietro ai polpacci
  for (const [s, ys] of [[1, [.215, .370]], [-1, [.200, .345, .430]]]) for (const y of ys) { M.cuoio(C.cinghia, .6); M.rigido('ginocchio' + (s > 0 ? 'S' : 'D')); const P = [], N = []; for (let k = 0; k <= 7; k++) { const a = mix(1.05, GIRO - 1.05, k / 7), q = tab([[.15, .070], [.25, .074], [.36, .088], [.43, .082]], y), p = stinco(a, y + .006 * sin(k), q); P.push([s * p[0], p[1], p[2]]); N.push([s * sin(a), 0, cos(a)]); } if (s > 0) { P.reverse(); N.reverse(); } M.cinghia(P, N, .026, .005, { sottile: true }); }
}

// ==== giacca ====
function giacca(M) {
  M.pesi(pesiBusto); M.cuoio(C.giacca, .5);
  const Y = [.900, .894, .922, .965, 1.010, 1.035, 1.06, 1.09, 1.14, 1.20, 1.255, 1.31, 1.365, 1.412, 1.447, 1.475, 1.505], na = 24;
  M.panno((i, j) => { const a = i / na * GIRO, y = Y[j]; return busto(a, y + (j < 3 ? (.010 * cos(a) - .008 * sin(a * 2 + 1)) * (1 - j / 3) : 0), j === 0 ? -.012 : (1 - sm(.89, .925, y)) * .010); }, na, Y.length - 1, (i, j) => [i / na * 1.0, j < 2 ? 1 : 0], { chiusa: true });
  // patta sul davanti: chiude di traverso, con tre ganci diversi
  M.cuoio(C.giacca, .75); const P = [], N = []; for (let k = 0; k <= 9; k++) { const y = mix(.915, 1.43, k / 9), [p, n] = suGiacca(mix(-.035, .030, k / 9), y, false, .004); P.push(p); N.push(n); } M.cinghia(P, N, .062, .008, { cucita: true });
  for (const [y, x] of [[1.14, -.013], [1.24, .004]]) { const P = [], N = []; for (const d of [-.052, 0, .052]) { const [p, n] = suGiacca(x + d, y + d * .1, false, d ? .006 : .013); P.push(p); N.push(n); } M.cuoio(C.bretella, .7); M.cinghia(P, N, .024, .005, { sottile: true }); M.fibbia(V.add(P[1], N[1], .003), [1, .1, 0], N[1], .034, .034); }
  // maniche
  const L = morbida([[.105, 1.415, -.018], [.168, 1.420, -.020], [.222, 1.388, -.022], [.300, 1.318, -.024], [.385, 1.235, -.026], [.470, 1.148, -.016], [.530, 1.088, -.006]], 3).filter((_, k) => ![1, 3, 15, 17].includes(k)), rr = [[0, .074], [.10, .082], [.18, .080], [.30, .072], [.44, .066], [.55, .065], [.66, .062], [.76, .052], [.86, .045], [1, .036]];
  M.pesi(pesiBraccio); M.due(s => { M.cuoio(C.giacca, .5); const e = s * 3.1;
    M.loft(L, [0, 0, 1], (a, t, m) => { const gom = Math.exp(-(((t - .55) / .13) ** 2)), sp = Math.exp(-(((t - .24) / .09) ** 2)), dent = .5 + .5 * cos(a - .9); // dentro al gomito si accartoccia, in giù
      return tab(rr, t) * (1 + .05 * sin(a) * sm(.4, 0, t)) + gom * (.25 + dent) * .0130 * sin(m * 118 + e + a * .6) + sp * .0085 * sin(m * 88 + a * 2 + e) + rum(a * 1.3 + e, m * 13) * .0110 * sm(.80, .66, t); }, 11);
    // toppa sul gomito e cucitura della spalla
    if (s < 0) { M.cuoio(C.cuoioChiaro, .55); M.panno((i, j) => { const u = (i / 5 * 2 - 1) * 1.25, t = mix(.40, .63, j / 4), k = t * (L.length - 1), q = Math.floor(k), p = V.mix(L[q], L[q + 1], k - q), a = PI + u * .85, r = tab(rr, t) + (i % 5 && j % 4 ? .012 : .004); return V.add(V.add(p, [0, 0, 1], cos(a) * r), [-.707, -.707, 0], sin(a) * r); }, 5, 4, (i, j) => [i * .03 + j * .03, i === 0 || i === 5 || j === 0 || j === 4 ? 1 : 0]); }
  });
}
/** Collo di pelo: una ciambella irregolare e tante ciocche piatte che scappano da tutte le parti */
function colloDiPelo(M) {
  const r = caso(77); M.pesi(p => { const k = sm(1.47, 1.57, p[1]) * .45, l = p[0] > 0 ? 'S' : 'D', s = sm(.10, .18, abs(p[0])) * .35; return [['petto', (1 - k) * (1 - s)], ['collo', k], ['spalla' + l, (1 - k) * s]]; });
  const A = .50, centro = a => { const s = sin(a), c = cos(a), d = max0(-c); return [s * .110, 1.490 + .018 * d - .070 * max0(c) ** 2, -.026 + c * (c > 0 ? .112 : .098)]; }, gr = a => .038 + .014 * max0(-cos(a)) + .010 * rum(a * 2.6, 5) - .012 * sm(1.1, .5, Math.min(a, GIRO - a));
  const f = (a, b, h = 0) => { const p = centro(a), d = V.n([sin(a) / 1.04, 0, cos(a)]), q = gr(a) + h; return [p[0] + d[0] * q * 1.3 * cos(b), p[1] + q * sin(b) - max0(cos(b)) * .014, p[2] + d[2] * q * 1.3 * cos(b)]; };
  M.pelo([.090, .064, .043]); M.griglia((i, j) => f(mix(A, GIRO - A, i / 20), -1.3 + j / 5 * 4.0, .016 * rum(i * 1.7, j * 2.1)), 20, 5);
  // ciocche: tante punte strette, a file sovrapposte, pettinate in fuori e in giù; una ogni tanto più chiara
  for (let k = 0; k < 620; k++) { const a = mix(A - .05, GIRO - A + .05, r()), b = mix(-1.2, 2.3, r()), p = f(a, b, -.004), n = V.n(V.sub(f(a, b, .01), p)), g = V.n(V.add(V.add(V.per(n, .75), [0, -1, 0], .85 + r() * .5), [r() - .5, r() - .5, r() - .5], .9)), l = .028 + r() * .030, w = .0030 + r() * .0032, t = V.n(V.x(g, n)), k2 = .6 + r() * .7; if (abs(p[0]) > .145) continue;
    M.pelo(V.per(r() < .28 ? [.200, .150, .098] : [.115, .081, .053], k2)); const q = [V.add(p, t, w), V.add(p, t, -w), V.add(p, g, l)], nn = V.n(V.add(n, [0, .25, 0])), id = q.map((x, i) => { if (i === 2) M.col = V.per(M.col, 1.35); return M.vert(x, nn); }); V.p(V.x(V.sub(q[1], q[0]), V.sub(q[2], q[0])), nn) > 0 ? M.tri(id[0], id[1], id[2]) : M.tri(id[0], id[2], id[1]); }
}

// ==== sciarpa ====
function sciarpa(M) {
  const na = 17, Y = [1.450, 1.480, 1.500, 1.522, 1.545, 1.566, 1.600], R = [.082, .110, .114, .100, .110, .098, .070];
  M.tela(C.acqua, .45); M.pesi(p => { const t = sm(1.52, 1.60, p[1]), b = 1 - sm(1.44, 1.51, p[1]); return [['testa', t], ['petto', b * (1 - t)], ['collo', (1 - b) * (1 - t)]]; });
  // due giri attorno al collo, uno di traverso sull'altro
  M.panno((i, j) => { const a = i / na * GIRO, y = Y[j], q = R[j] + .006 * sin(a * 5 + j * 1.3) + .007 * rum(a * 1.5, j * .9); return [sin(a) * q * .96, y + (.012 * sin(a + .8) + .007 * sin(a * 2 + 1)) * (j > 0 && j < 6 ? 1 : 0), -.012 + (y - 1.48) * .16 + cos(a) * q * 1.04]; }, na, 6, (i, j) => [i * .03, 0], { chiusa: true });
  // davanti: la punta della sciarpa, di traverso, infilata sotto l'imbracatura
  M.pesi(pesiBusto); M.panno((i, j) => { const u = i / 6 * 2 - 1, v = j / 4, lar = mix(.030, .118, v ** .8), y = mix(1.335, 1.500, v) + .012 * abs(u) * (1 - v), p = busto(angoloDi(lim(u * lar - .012 * (1 - v), -.12, .12), Math.min(y, 1.43)), Math.min(y, 1.47), .016 + .024 * v * (1.25 - v), 0); return [p[0], y, p[2] + .014 * v + .008 * sin(u * 5.5 + v * 2.5) * (.4 + v * .6)]; }, 6, 4, (i, j) => [i * .03 + j * .04, i === 0 || i === 6 || j === 0 ? 1 : 0]);
  // dietro: i due capi che volano
  const capo = (P, w, fase) => { const m = morbida(P, 2), n = m.length - 1; M.tela(C.acqua, .55); M.pesi(p => { const g = 1 - sm(1.20, 1.36, p[1]), b = sm(1.42, 1.50, p[1]); return [['petto', b * (1 - g)], ['sciarpa', (1 - b) * (1 - g)], ['sciarpa2', g]]; });
    M.panno((i, j) => { const u = [-1, -.55, .1, .6, 1][i], t = 1 - j / n, k = n - j, p = m[k], l = w * mix(.6, 1, sm(0, .35, t)) * (1 + .1 * sin(t * 9 + fase)); return [p[0] + u * l * .95 * cos(fase * .3), p[1] + u * .012 * sin(t * 7 + fase) + (k === n ? .018 * sin(u * 5 + fase) : 0), p[2] - .012 * sin(u * 2.6 + t * 6 + fase) - .006 * cos(u * 6 + fase)]; }, 4, n, (i, j) => [(n - j) * .05 + i * .013, i === 0 || i === 4 || j === 0 ? -1 : 0], { gira: true }); };
  capo([[-.075, 1.505, -.115], [-.110, 1.495, -.185], [-.140, 1.40, -.210], [-.150, 1.28, -.208], [-.158, 1.13, -.215]], .050, 1.1); capo([[-.060, 1.510, -.112], [-.075, 1.505, -.190], [-.100, 1.42, -.216], [-.108, 1.335, -.220]], .040, 2.7);
}

// ==== casco ====
const CY = 1.668;
/** Punto sul casco: a = 0 davanti, e = alzata (0 = occhi, PI/2 = cima, -1 = mento) */
function casco(a, e, h = 0) {
  const s = sin(a), c = cos(a), y = e >= 0 ? CY + .138 * sin(e) : CY + .118 * e, k = e >= 0 ? Math.pow(Math.max(0, cos(e)), .82) : 1 + .01 * e - .075 * e * e, zr = c > 0 ? .116 : .124, x = pot(s, .92) * .0965 * k, z = pot(c, .92) * zr * k, n = V.n([x / .0093, e > 0 ? (y - CY) / .019 : .0, z / (zr * zr)]);
  return V.add([x, y, .006 + z], n, h);
}
function guscio(M) {
  M.rigido('testa'); M.ferro(.72, [.15, .135, .12], .5); const fuori = (f, u, v) => V.n(V.sub(f(u, v, .03), f(u, v, 0)));
  const E = [-.62, -.2, .20, .62, 1.05, 1.40, 1.5705]; M.griglia((i, j) => casco(i / 16 * GIRO, E[j], .003 * rum(i * .9, j * 1.3)), 16, 6, { chiusa: true });
  // pezzi di parafango: verde sbiadito a sinistra, crema a destra, con le ammaccature e i bordi che non combaciano
  const pezzo = (a0, a1, e0, e1, col, rug, bu, sg) => { M.vernice(col, rug, .42); const f = (u, v, h) => casco(mix(a0, a1, u) + sg * v * .12, mix(e0, e1, v) + .05 * sin(u * 5 + sg), h + .003 + .003 * rum(u * 4 + bu[0] * 9, v * 4) - bu[2] * Math.exp(-(((u - bu[0]) / .17) ** 2) - ((v - bu[1]) / .2) ** 2)); M.lastra(f, 8, 4, .005); M.ferro(.7); for (const [u, v] of [[.05, .12], [.05, .88], [.5, .07], [.95, .12], [.95, .88]]) M.ribattino(f(u, v, .005), fuori(f, u, v), .0050); };
  pezzo(.34, 2.95, .26, 1.18, C.verdino, .33, [.72, .5, .010], 1); pezzo(-2.95, -.18, .14, 1.06, C.crema, .46, [.30, .55, .012], -1);
  // grondaia di un tetto saldata di traverso, dalla fronte alla nuca
  M.ferro(.55, [.20, .185, .17], .42); const cr = (u, v, h) => { const t = mix(.62, PI + .05, v), d = t > PI / 2, p = casco(d ? PI : 0, d ? PI - t : t, h + .011); return [p[0] + (u * 2 - 1) * .013 + .018 * (.5 - v), p[1], p[2]]; };
  M.lastra((u, v, h) => cr(u, v, h), 1, 10, .006); for (const v of [.05, .35, .65, .93]) M.dado(cr(.5, v, .006), fuori(cr, .5, v), .0060);
  // paranuca: strisce di gomma e lamiera sovrapposte, una diversa dall'altra
  for (const [a0, a1, y0, y1, q, tinta] of [[1.75, 2.75, 1.625, 1.545, .003, 0], [3.55, 4.55, 1.628, 1.552, .003, 1], [2.55, 3.80, 1.632, 1.535, .010, 2]]) { if (tinta === 0) M.ferro(.85, [.16, .14, .12]); else if (tinta === 1) M.vernice(C.crema, .62, .5); else M.vernice(C.verdino, .52, .5); const f = (u, v, h) => { const p = casco(mix(a0, a1, u), (mix(y1, y0, v) - CY) / .118, h + q + (1 - v) * .020 + .003 * rum(u * 4 + a0, 1)); return [p[0], p[1] + .010 * (1 - v) * sin(u * 4 + a0), p[2]]; }; M.lastra(f, 5, 2, .003); M.ferro(.6); for (const u of [.15, .85]) M.ribattino(f(u, .82, .003), fuori(f, u, .8), .0048); }
}
function maschera(M) {
  M.rigido('testa'); const fuori = (f, q, e) => V.n(V.sub(f(q, e, .03), f(q, e, 0)));
  // la piastra davanti: ricavata da un paraurti, si stringe verso il mento ed è tagliata storta
  const f = (u, e, h) => { const larg = mix(1.30, .95, sm(-.25, -1.0, e)), k = Math.exp(-((u * 1.9) ** 2)), p = casco(u * larg, e, h + .006); return [p[0], p[1], p[2] + k * (.010 + .015 * sm(-.05, -.5, e)) - .012 * sm(-.7, -1.05, e)]; }, SU = .10, GIU = -.13, sp = .005;
  M.ferro(.66, [.125, .115, .11], .46);
  M.lastra((a, v, h) => { const q = a * 2 - 1; return f(q, mix(SU, .34 - .08 * q * q + .05 * q, v), h); }, 8, 1, sp);
  M.lastra((a, v, h) => { const q = a * 2 - 1; return f(q, mix(-.98 + .20 * abs(q) ** 1.5 + .07 * q, GIU, v), h + .002 * rum(q * 5, v * 4)); }, 8, 3, sp);
  for (const s of [-1, 1]) M.lastra((a, v, h) => f(s > 0 ? mix(.74, 1, a) : mix(-1, -.74, a), mix(GIU, SU, v), h), 1, 1, sp);
  // la visiera: una scatola di lamiera saldata che sporge, come quella delle maschere da saldatore, con la lente scura in fondo
  M.ferro(.42, [.21, .195, .18], .4); const LV = .70, box = (q0, q1, e0, e1, n) => M.lastra((a, v, h) => f(mix(q0, q1, a), mix(e0, e1, v), .004 + h), n, 1, .019);
  box(-LV - .07, LV + .07, .085, .165, 6); box(-LV - .07, LV + .07, -.195, -.115, 6); box(-LV - .07, -LV + .02, -.115, .085, 1); box(LV - .02, LV + .07, -.115, .085, 1);
  M.mat([.085, .062, .042], .07, .9, 0, T.LENTE); M.griglia((i, j) => { const q = mix(-LV, LV, i / 8); return f(q, mix(-.13, .10, j / 2), .009 + .003 * (j === 1 ? 1 : 0)); }, 8, 2);
  M.ferro(.55, [.24, .22, .20]); for (const [q, e] of [[-LV - .02, .125], [LV + .02, .125], [-LV - .02, -.155], [LV + .02, -.155]]) M.dado(f(q, e, .023), fuori(f, q, e), .0042);
  M.saldatura([-.90, -.62, -.40, -.24].map(e => f(-.06, e, sp)), .0030); M.due(() => M.dado(f(.90, .20, sp), [1, .1, .25], .0085));
  // fori per respirare: solo dalla sua parte destra, fatti col trapano, storti
  M.mat([.008, .007, .006], .95, 0, 0, TIPO.GOMMA); for (const [q, e] of [[-.26, -.46], [-.38, -.42], [-.50, -.39], [-.27, -.60], [-.39, -.57], [-.28, -.74]]) M.tornio([[.0040, 0], [.0002, .0002]], 7, f(q, e, sp + .0008), fuori(f, q, e));
  // una toppa di lamiera color crema sulla guancia sinistra
  M.vernice(C.crema, .52, .5); const tp = (a, v, h) => f(mix(.24, .78, a) + v * .05, mix(-.62, -.30, v) + a * .09, h + sp); M.lastra(tp, 2, 1, .003); M.ferro(.7); for (const [u, v] of [[.1, .15], [.9, .15], [.1, .85], [.9, .85]]) M.ribattino(tp(u, v, .003), fuori(f, .5, -.4), .0042);
}
/** Corna d'ariete: partono dalle tempie, girano indietro, in giù e tornano avanti aprendosi. La destra ha la punta rotta */
function corna(M) { // il secondo numero di aMat dice al materiale a che punto del corno siamo: gli anelli li disegna lui
  M.rigido('testa'); const r = caso(9);
  const asse = t => { const th = mix(1.05, 1.05 + GIRO * 1.16, t), R = mix(.090, .058, sm(0, 1, t)); return [.032 + .070 * sm(0, .17, t) + .135 * Math.pow(max0(t), 1.25), 1.700 + R * sin(th) - .010 * t, -.030 + R * cos(th) * 1.05 + .020 * t]; };
  M.due(s => { const fine = s > 0 ? 1 : .87, n = 22, seg = 8, ce = s > 0 ? 0 : 5;
    const A = []; let su = [1, 0, 0]; for (let j = 0; j <= n; j++) { const t = j / n * fine, d = V.n(V.sub(asse(t + .01), asse(t - .01))), u = V.n(V.add(su, d, -V.p(su, d))); su = u; A.push({ p: asse(t), u, v: V.x(d, u), t }); }
    const raggio = (t, j) => .0385 * (Math.pow(1 - t, .62) * .97 + .03) * (1 + (j % 2 ? .035 : -.035) * sm(.96, .5, t)) * (j === n && s < 0 ? .72 : 1);
    M.osso([.40, .30, .20], .50); const f = (i, j) => { const a = i / seg * GIRO, { p, u, v, t } = A[j], q = raggio(t, j) * (1 + .10 * cos(2 * a + .4) + .035 * rum(i * 2 + ce, j * .35)); return V.add(V.add(p, u, cos(a) * q * .94), v, sin(a) * q * 1.08); };
    M.griglia(f, seg, n, { chiusa: true, colore: (i, j) => { const t = A[j].t; M.mm = [.50, t, .3, TIPO.OSSO]; const k = sm(.55, 1.02, t + .04 * sin(i * 1.9)); return V.per(V.mix([.360, .265, .170], [.050, .036, .028], k), 1 + .22 * rum(i * 1.3, j * .7)); } });
    if (s < 0) { M.osso([.20, .15, .10], .8); const c = A[n].p, b = []; for (let i = 0; i < seg; i++) b.push(f(i, n)); const d = V.n(V.sub(A[n].p, A[n - 1].p)); for (let i = 0; i < seg; i++) M.poli([V.add(c, d, -.004), b[i], b[(i + 1) % seg]], d); } // la punta spezzata
    // base: un collare di lamiera saldato al casco
    M.ferro(.7, [.19, .175, .16]); M.tubo([asse(.075), asse(.105)], t => t ? .0405 : .0450, 9);
    // fil di ferro: spire attorno alla base e giro attorno al corno più avanti
    M.ferro(.35, [.30, .28, .25], .35); for (const [t0, t1, g] of [[.125, .185, 3], [s > 0 ? .30 : .36, s > 0 ? .33 : .40, 2]]) { const W = [], m = g * 8; for (let k = 0; k <= m; k++) { const t = mix(t0, t1, k / m), j = Math.round(t / fine * n), a = k / 8 * GIRO, { u, v } = A[j], q = raggio(t, 0) + .0030; W.push(V.add(V.add(asse(t + .004 * (r() - .5)), u, cos(a) * q * (1 + .10 * cos(2 * a + .4)) * .94), v, sin(a) * q * (1 + .10 * cos(2 * a + .4)) * 1.08)); } M.tubo(W, .0018, 3, { aperto: true }); }
  });
  // il fil di ferro che passa da un corno all'altro, sopra e dietro al casco
  M.ferro(.35, [.30, .28, .25], .35); for (const [e, d, h] of [[1.12, 0, .020], [1.00, .05, .018]]) { const W = []; for (let k = 0; k <= 10; k++) { const u = k / 10 * 2 - 1, a = PI + u * -1.5; W.push(casco(a, e - abs(u) * (.42 - d), h + .006 * abs(u) + (abs(u) < .15 ? .008 : 0))); } M.tubo(W, .0018, 3); }
}

// ==== spallacci ====
function spallacci(M) {
  const N = V.n([.55, .835, 0]), D = [N[1], -N[0], 0];
  // sinistra: un segnale di divieto piegato sulla spalla. o1 lungo Z, o2 lungo il braccio
  const pieg = (o, o1, o2, R, k, h) => { const w = o1 / R, q = R + h; return V.add(V.add(V.add(o, [0, 0, 1], q * sin(w)), N, q * cos(w) - R - o2 * o2 * k), D, o2); };
  M.pesi(() => [['spallaS', .42], ['braccioS', .58]]); const vv = [-.985, -.86, -.62, -.40, -.19, .03, .25, .47, .70, .88, .985], uu = [-1, -.80, -.62, -.3, 0, .3, .62, .80, 1], RS = .145;
  const segn = (u, v, h) => { const y = vv[Math.round(v * 10)] ?? 0, yy = v * 10 % 1 ? mix(vv[Math.floor(v * 10)], vv[Math.min(10, Math.ceil(v * 10))], v * 10 % 1) : y, i = u * 8, x = i % 1 ? mix(uu[Math.floor(i)], uu[Math.min(8, Math.ceil(i))], i % 1) : uu[Math.round(i)], w = Math.sqrt(1 - yy * yy), a = x * w * RS, b = yy * RS; return pieg([.264, 1.474, -.018], a, b, .122, 1.5, h + .010 * rum(a * 16 + 3, b * 16) - .012 * Math.exp(-(((a - .05) / .035) ** 2) - ((b + .02) / .04) ** 2) + .02 * sm(.6, 1, x) * sm(.2, .8, yy)); };
  M.vernice(C.rosso, .26, .42); M.lastra(segn, 8, 10, .0035, { colore: (i, j) => j >= 4 && j <= 5 && i > 0 && i < 7 ? C.crema : C.rosso, taglio: C.ferro }); M.ferro(.6); for (const [u, v] of [[.5, .12], [.5, .9], [.15, .5], [.85, .5]]) { const p = segn(u, v, .004); M.dado(p, V.sub(segn(u, v, .03), segn(u, v, 0)), .0062); }
  M.mat([.008, .007, .006], .95, 0, 0, TIPO.GOMMA); for (const [u, v] of [[.70, .28], [.28, .74]]) { const p = segn(u, v, .0042); M.tornio([[.0058, 0], [.0002, .0002]], 7, p, V.sub(segn(u, v, .03), segn(u, v, 0))); }
  // destra: tre lame di parafango una sull'altra, con tre bulloni appuntiti
  const lama = (q0, q1, R, lar, col, rug, k) => { M.pesi(() => [['spallaD', k], ['braccioD', 1 - k]]); M.vernice(col, rug, .45); const f = (u, v, h) => { const w = (u * 2 - 1) * lar, o2 = mix(q0, q1, v) + .010 * w * w, p = pieg([.240, 1.455, -.018], w * R, o2, R, .9, h + .004 * rum(u * 5 + k * 20, v * 3) + .007 * sm(.65, 1, v)); return [-p[0], p[1], p[2]]; }; M.lastra((u, v, h) => f(1 - u, v, h), 8, 2, .0035); M.ferro(.6); for (const u of [.06, .94]) M.dado(f(u, .35, .0035), V.sub(f(u, .35, .03), f(u, .35, 0)), .0062); return f; };
  lama(.078, .155, .098, 1.15, C.ferro, .9, .25); const f = lama(.010, .100, .108, 1.22, C.crema, .58, .40); lama(-.108, .034, .118, 1.20, C.ferro, .75, .55);
  M.pesi(() => [['spallaD', .40], ['braccioD', .60]]); M.ferro(.5, [.22, .20, .18], .4); for (const u of [.27, .5, .73]) { const p = f(u, .72, .003), n = V.n(V.add(V.n(V.sub(f(u, .72, .03), f(u, .72, 0))), [-.25, .15, 0])); M.dado(p, n, .0095); M.tornio([[.0085, .006], [.0065, .028], [.0002, .050]], 6, p, n); }
}

// ==== guanti ====
function guanti(M) {
  const O = [.565, 1.055, 0], D = V.n([.110, -.110, .028]), N = V.n(V.add([.707, .707, 0], D, -V.p([.707, .707, 0], D))), F = V.x(D, N), P = (d, t, n) => V.add(V.add(V.add(O, D, d), F, t), N, n);
  M.due(s => { const e = s * 2.3; M.pesi(pesiBraccio); M.cuoio(C.guanto, .55);
    // manichetta larga da saldatore, con lo spessore del bordo
    const q = [[.440, 1.180, -.018], [.442, 1.178, -.018], [.462, 1.158, -.016], [.490, 1.130, -.012], [.518, 1.102, -.008], [.545, 1.075, -.003], [.580, 1.040, .004]], r = [.058, .0665, .0655, .0600, .0550, .0480, .0390];
    M.loft(q, [0, 0, 1], (a, t, m, j) => { const k = r[j] + .0040 * sin(m * 130 + a + e) * (j > 1 ? 1 : 0) + .004 * rum(a * 1.5 + e, m * 14), g = sm(4, 6, j); return [cos(a) * k * mix(1, 1.05, g), sin(a) * k * mix(1, .72, g)]; }, 11, { bordi: [1, 0] });
    M.rigido('mano' + (s > 0 ? 'S' : 'D')); // palmo
    const pt = [-.004, .022, .048, .074, .098, .104].map(d => P(d, 0, 0)), w = [.0385, .042, .046, .0475, .044, .036], h = [.028, .0265, .0245, .0215, .0175, .010]; M.loft(pt, N, (a, t, m, j) => [pot(cos(a), .8) * (h[j] + .0015 * rum(a * 2 + e, j)), pot(sin(a), .85) * w[j]], 10);
    // dita: tre pieghe verso il palmo, ognuna un po' diversa
    const dito = (b, d, l, r, pie) => { const p = [b]; let v = V.n(d); const L = [.40, .33, .20, .07]; for (let k = 0; k < 4; k++) { const c = cos(pie[k]), z = sin(pie[k]), as = V.x(v, N), g = V.n(V.x(as, v)); v = V.n(V.add(V.per(v, c), g, -z)); p.push(V.add(p[k], v, l * L[k])); } M.tubo(p, t => r * [1, 1.02, .98, .92, .45][Math.round(t * 4)], 5); };
    const cu = s > 0 ? 0 : .12; [[.0345, .080, .0128], [.0115, .088, .0132], [-.0120, .083, .0128], [-.0345, .066, .0118]].forEach(([t, l, r], k) => dito(P(.090 - abs(t) * .14, t, -.002), V.add(D, F, t * 1.6), l, r, [.16 + k * .05 + cu, .42 + k * .06 + cu, .42 + cu, .2]));
    dito(P(.022, .034, -.008), V.add(V.add(V.per(D, .80), F, .52), N, -.30), .082, .0148, [.05, .18, .22, .1]);
    // rinforzo cucito sul dorso e tre borchie sulle nocche
    M.cuoio(s > 0 ? C.cinghia : C.cuoioChiaro, .7); M.panno((i, j) => { const t = mix(-.034, .034, i / 4), d = mix(.012, .084, j / 3); return P(d, t, mix(.0275, .0215, sm(.02, .09, d)) * Math.pow(max0(1 - (t / .052) ** 2), .5) + .004); }, 4, 3, (i, j) => [i * .017 + j * .024, i % 4 === 0 || j % 3 === 0 ? 1 : 0]);
    if (s > 0) { M.ferro(.5); for (const t of [.026, .006, -.014]) M.ribattino(P(.078, t, .0235), N, .0060); }
    // cinghietta al polso
    M.pesi(pesiBraccio); M.cuoio(C.cinghia, .6); const CP = [], CN = []; for (let k = 0; k <= 10; k++) { const a = k / 10 * GIRO, d = V.add(V.per(F, cos(a)), N, -sin(a)); CP.push(V.add(V.add(V.add(O, D, -.016), F, cos(a) * .0500), N, -sin(a) * .0415)); CN.push(d); } M.cinghia(CP, CN, .020, .005, { chiusa: true, sottile: true });
  });
}

// ==== cinture, imbracatura, catene ====
const fianchi = (a, y, h = 0) => { const s = sin(a), c = cos(a); return V.add([pot(s, .9) * .179, y, -.002 + pot(c, .92) * (c > 0 ? .128 : .136)], V.n([s, 0, c]), h); };
function cinture(M) {
  // cintura bassa, quella che regge le falde: pende da una parte
  const yB = a => .942 + .010 * sin(a) + .006 * cos(a * 2), giro = (f, n, w, sp, op = {}) => { const P = [], N = []; for (let k = 0; k <= n; k++) { const a = -k / n * GIRO; P.push(f(a)); N.push(V.n([sin(a) / .17, 0, cos(a) / .125])); } M.cinghia(P, N, w, sp, { chiusa: true, ...op }); };
  M.rigido('bacino'); M.cuoio(C.cinghia, .75); giro(a => fianchi(a, yB(a), .012), 22, .052, .007, { cucita: true });
  // fibbia: un anello di ferro grosso, due linguette
  M.ferro(.4, [.30, .28, .25], .38); const c = fianchi(.05, yB(0), .024); M.con(c, null, 1, () => { const q = []; for (let k = 0; k <= 12; k++) { const a = k / 12 * GIRO; q.push([cos(a) * .033, sin(a) * .033, 0]); } M.tubo(q, .0052, 4, { aperto: true }); }); M.ferro(.7); for (let k = 0; k < 9; k++) { const a = .55 + k * .62; M.ribattino(fianchi(a, yB(a) + .013, .019), [sin(a), 0, cos(a)], .0048); }
  // cintura alta sopra la giacca: strizza la vita
  M.pesi(pesiBusto); M.cuoio(C.cuoioChiaro, .7); giro(a => busto(a, 1.062 + .004 * sin(a * 2), .017, .2), 22, .036, .006, { sottile: true }); { const [p, n] = suGiacca(.050, 1.062, false, .024); M.fibbia(p, [1, 0, 0], n, .044, .036); }
  // bretelle: dal davanti, sopra le spalle, fino in fondo alla schiena
  M.pesi(pesiBusto); for (const [s, w, col] of [[1, .038, C.bretella], [-1, .034, C.bretella]]) { M.cuoio(col, .65); const P = [], N = [], agg = (x, y, d) => { const [p, n] = suGiacca(x * s, y, d, .005); P.push(p); N.push(n); };
    for (let k = 0; k <= 6; k++) agg(mix(.085, .112, k / 6), mix(1.075, 1.435, k / 6), false); { const p = [s * .114, 1.4765, -.018]; P.push(p); N.push(V.n([s * .25, 1, 0])); } for (let k = 5; k >= 0; k--) agg(mix(.060, .112, k / 5), mix(1.075, 1.435, k / 5), true); M.cinghia(P, N, w, .007, { sottile: true, cucita: s > 0 });
    const [p, n] = suGiacca(.100 * s, 1.20, false, .010); M.fibbia(p, [.05 * s, 1, 0], n, .044, .032); }
  // cinghia di petto con il manometro
  { M.cuoio(C.cinghia, .6); const P = [], N = []; for (let k = 0; k <= 8; k++) { const [p, n] = suGiacca(mix(-.105, .105, k / 8), 1.305 + .012 * sin(k), false, .0115); P.push(p); N.push(n); } M.cinghia(P, N, .026, .005, { sottile: true }); }
  { const [p, n] = suGiacca(-.070, 1.300, false, .016); M.cromo(.35); M.tornio([[.0265, -.008], [.0265, .010], [.0235, .012], [.022, .007]], 12, p, n); M.mat([.50, .46, .36], .30, 0, .1, TIPO.GOMMA); M.tornio([[.0225, .0072], [.0002, .0074]], 12, p, n); M.vernice(C.rosso, 0, .4); const R = V.n(V.x([0, 1, 0], n)), q = (x, y, z) => V.add(V.add(V.add(p, R, x), [0, 1, 0], y), n, z); M.tubo([q(.004, -.005, .0085), q(-.011, .013, .0085)], .0011, 3); }
}
/** Moschettone: anello allungato con la leva */
function moschettone(M, c, d, n, col) { d = V.n(d); n = V.n(V.add(n, d, -V.p(n, d))); const b = V.x(d, n), q = (x, y) => V.add(V.add(c, d, y), b, x); M.vernice(col, .15, .35); M.tubo([q(-.013, .022), q(-.004, .034), q(.008, .031), q(.014, .018), q(.009, -.024), q(-.001, -.032), q(-.011, -.024), q(-.013, .022)], .0040, 4, { aperto: true }); M.ferro(.3, [.34, .32, .3]); M.tubo([q(-.0128, .014), q(-.0112, -.014)], .0060, 5, { aperto: true }); }
function catene(M) {
  M.pesi(pesiBusto); M.ferro(.42, [.27, .25, .23], .40); const g = (x, y, d, h) => suGiacca(x, y, d, h)[0];
  M.catenella([g(.096, 1.255, false, .020), g(.050, 1.150, false, .024), g(-.030, 1.090, false, .026), g(-.095, 1.115, false, .024), g(-.145, 1.02, false, .022), fianchi(-1.10, .955, .024)]);
  moschettone(M, g(.098, 1.285, false, .024), [.1, 1, 0], [.3, 0, 1], C.rosso);
  // dietro: dalla tanica al fianco sinistro
  M.ferro(.42, [.27, .25, .23], .40); M.rigido('bacino'); M.catenella([fianchi(1.75, .93, .036), fianchi(2.05, .855, .062), fianchi(2.40, .825, .075), fianchi(2.75, .860, .066), fianchi(2.95, .930, .040)]);
}

// ==== falde ====
function falde(M) {
  const r = caso(31);
  /** a = posizione attorno ai fianchi (PI = dietro), w larghezza, L lunghezza, h distanza dal corpo, ap quanto si apre in basso, st quanto si stringe, tor quanto si torce */
  const striscia = (a, w, L, h, ap, tipo, col, us, st = .1, tor = 0) => {
    const fr = cos(a) > .12 ? 1 : 0, f0 = r() * 6, f1 = r() * 6, U = [-1, -.52, .52, 1], nu = 3, nv = L > .45 ? 7 : 5, C0 = fianchi(a, .955, h), n = V.n([sin(a) / .17, 0, cos(a) / .13]), t = V.n(V.x([0, 1, 0], n)), der = (r() - .5) * .07, tag = U.map(() => r()), pu = r() - .5;
    M.pesi(pesiFalda(fr)); if (tipo === 'tela') M.tela(col, us); else M.cuoio(col, us); const orlo = tipo === 'tela' ? -1 : r() < .6 ? 1 : -.8;
    M.panno((i, j) => { const v = 1 - j / nv, u = U[i], lar = w / 2 * (1 - st * v + .08 * sin(v * 9 + f1) * v), k = sm(0, .5, v);
      const y = .960 - v * L - (j === 0 ? (tag[i] - .4) * .07 + u * pu * .05 : 0) + .012 * sin(v * 7 + f0) * u * v, fuori = ap * Math.pow(v, 1.2) + k * (.016 * sin(v * 9 + f1) + u * (tor * v + .018 * sin(v * 6 + f0)) + .020 * u * u * sin(f0 + v * 3)) + .005 * rum(u * 2 + f0, v * 6), p = V.add(V.add(C0, t, u * lar + der * v * v), n, fuori); return [p[0], y, p[2]]; }, nu, nv, (i, j) => [(nv - j) / nv * L + i * w / 3, i === 0 || i === nu || j === 0 ? orlo : 0]);
  };
  // sotto: teli lunghi e strappati, di lunghezze diverse
  for (const [a, w, L, ap, sc, st] of [[1.92, .120, .47, .050, 1, .25], [2.36, .135, .63, .085, 0, .05], [2.86, .105, .50, .110, 1, .30], [3.30, .140, .66, .105, 0, .12], [3.82, .110, .42, .075, 0, .35], [4.22, .125, .60, .070, 1, .15]]) striscia(a, w, L, .004, ap, 'tela', V.per(sc ? C.telaScura : C.tela, .8 + r() * .35), .5 + r() * .4, st, (r() - .5) * .10);
  // sopra: strisce di cuoio, strette e larghe, con dei vuoti in mezzo; e una di telone verde acqua
  for (const [a, w, L, ap, c, st, tor] of [[1.66, .060, .34, .055, C.cinghia, 0, .03], [2.12, .085, .52, .105, C.giacca, .2, -.05], [2.60, .042, .40, .140, C.cuoioChiaro, 0, .06], [2.98, .080, .30, .110, C.cinghia, .35, .04], [3.52, .050, .55, .150, C.giacca, .1, -.06], [4.58, .078, .46, .060, C.giacca, .25, .05]]) striscia(a, w, L, .012, ap, 'cuoio', c, .55 + r() * .4, st, tor);
  for (const [a, w, L, ap, c, st, tor] of [[2.78, .070, .57, .090, C.giacca, .1, .04], [3.22, .062, .44, .130, C.cuoioChiaro, .2, -.03]]) striscia(a, w, L, .009, ap, 'cuoio', c, .7, st, tor);
  striscia(3.98, .092, .59, .013, .125, 'tela', C.acqua, .5, .15, .05);
  striscia(.95, .085, .30, .008, .030, 'cuoio', C.cinghia, .7, .2, .03); striscia(5.36, .100, .44, .006, .035, 'tela', C.tela, .7, .3, -.04); striscia(5.02, .060, .33, .012, .040, 'cuoio', C.giacca, .6, 0, .03); striscia(.18, .110, .25, .002, .020, 'tela', C.telaScura, .8, .35, .02);
}

// ==== schiena ====
function schiena(M) {
  M.pesi(() => [['petto', .82], ['vita', .18]]);
  // telaio di tondino saldato
  M.ferro(.7, [.17, .16, .15]); for (const s of [1, -1]) M.tubo(morbida([[s * .085 + .01, 1.095, -.150], [s * .085 + .01, 1.24, -.168], [s * .080 + .01, 1.375, -.158], [s * .055 + .01, 1.395, -.215]], 1), .0065, 4); M.tubo([[-.085, 1.115, -.152], [.105, 1.115, -.152]], .006, 5);
  // tanichetta ammaccata: rettangolo smussato, più stretta in alto
  const c = [.034, 0, -.215], Y = [1.103, 1.108, 1.124, 1.20, 1.27, 1.335, 1.358, 1.366], k = [.55, .92, 1, 1, 1, .97, .80, .02];
  M.vernice(C.rosso, .46, .45); M.griglia((i, j) => { const a = i / 16 * GIRO, y = Y[j], bu = .010 * Math.exp(-(((y - 1.235) / .05) ** 2)) * max0(-cos(a)); return [c[0] + pot(sin(a), .38) * .098 * k[j], y + (j > 5 ? .010 * sin(a) : 0), c[2] + pot(cos(a), .42) * (.046 * k[j] - bu)]; }, 16, 7, { chiusa: true });
  for (const [x0, y0, x1, y1] of [[-.07, 1.135, .07, 1.315], [-.07, 1.315, .07, 1.135]]) M.tubo([[c[0] + x0, y0, c[2] - .044], [c[0] + (x0 + x1) / 2, (y0 + y1) / 2, c[2] - .043], [c[0] + x1, y1, c[2] - .044]], .0065, 4);
  M.ferro(.5, [.20, .19, .17]); M.tubo(morbida([[c[0] - .055, 1.355, c[2]], [c[0] - .045, 1.392, c[2]], [c[0] + .015, 1.394, c[2]], [c[0] + .025, 1.362, c[2]]], 1), .0065, 5); M.gomma(.03); M.tornio([[.019, 0], [.021, .020], [.0002, .024]], 9, [c[0] + .066, 1.355, c[2]], [0.15, 1, 0]);
  // due cinghie che la tengono al telaio
  for (const [y, s] of [[1.155, 1], [1.290, -1]]) { M.cuoio(C.cinghia, .7); const P = [], N = []; for (const [x, z, nx, nz] of [[-.075, -.150, -1, .1], [-.105, -.180, -1, 0], [-.105, -.235, -1, -.3], [-.080, -.262, -.4, -1], [0, -.258, 0, -1], [.080, -.262, .4, -1], [.105, -.235, 1, -.3], [.105, -.180, 1, 0], [.080, -.150, 1, .1]]) { P.push([c[0] + x, y + .004 * s * x * 30, z - .004]); N.push(V.n([nx, 0, nz])); } P.reverse(); N.reverse(); M.cinghia(P, N, .026, .005, { sottile: true }); M.fibbia([c[0] + .035 * s, y, -.270], [1, 0, 0], [0, 0, -1], .031, .028); }
  // bomboletta d'aria a sinistra, con valvola e tubo che va al manometro sul petto
  const b = [.158, 1.10, -.170]; M.vernice(C.crema, .5, .4); M.tornio([[.0003, 0], [.024, .002], [.034, .014], [.0345, .10], [.0345, .175], [.031, .200], [.014, .216], [.012, .226]], 10, b, V.n([.06, 1, 0]));
  const val = V.add(b, V.n([.06, 1, 0]), .238); M.mat([.42, .27, .09], .35, .9, .25, TIPO.FERRO); M.tornio([[.012, -.014], [.013, .012], [.006, .014], [.015, .021], [.015, .027], [.0002, .028]], 7, val, [0, 1, 0]);
  M.cuoio(C.cinghia, .6); { const P = [], N = []; for (let j = 0; j <= 10; j++) { const a = -j / 10 * GIRO, d = [sin(a), 0, cos(a)]; P.push(V.add([b[0] + .004, 1.165, b[2]], d, .0345)); N.push(d); } M.cinghia(P, N, .022, .005, { chiusa: true, sottile: true }); }
  M.pesi(p => { const l = sm(.10, .19, abs(p[0])) * sm(1.38, 1.47, p[1]) * .35, q = p[0] > 0 ? 'S' : 'D'; return [['petto', 1 - l], ['spalla' + q, l]]; });
  M.gomma(.026, .55); M.tubo(morbida([V.add(val, [0, .008, -.008]), [.170, 1.392, -.198], [.140, 1.455, -.180], [.128, 1.500, -.105], [.128, 1.505, -.010], [.118, 1.455, .085], [.055, 1.360, .128], [-.030, 1.325, .134], suGiacca(-.052, 1.315, false, .018)[0]], 2), .0072, 5); M.mat([.40, .20, .10], .4, .85, .2, TIPO.FERRO); M.tubo([[.055, 1.360, .128], [.030, 1.348, .131]], .0085, 6);
  // rotolo di tela sotto la tanica
  M.pesi(() => [['petto', .35], ['vita', .65]]); M.tela(C.tela, .7); const rx = [-.185, -.180, -.12, -.06, 0, .06, .12, .172, .177], q = (i, j) => { const a = i / 10 * GIRO, x = rx[j], rr = [.012, .046, .048, .042, .049, .042, .048, .046, .012][j] * (1 + .05 * sin(a * 3 + x * 30)) + (i === 7 ? .006 : 0); return [x + (j % 8 ? 0 : .004), 1.052 + cos(a) * rr, -.182 + sin(a) * rr]; };
  M.panno(q, 10, 8, (i, j) => [i * .02, 0], { chiusa: true }); for (const x of [-.06, .06]) { M.cuoio(C.cuoioChiaro, .7); const P = [], N = []; for (let j = 0; j <= 9; j++) { const a = -j / 9 * GIRO, d = [0, cos(a), sin(a)]; P.push([x, 1.052 + d[1] * .0455, -.182 + d[2] * .0455]); N.push(d); } M.cinghia(P, N, .024, .005, { chiusa: true, sottile: true }); }
}
function attrezziAppesi(M) {
  // chiave inglese al fianco destro
  M.pesi(() => [['bacino', .55], ['lemboD', .45]]); M.ferro(.45, [.27, .25, .23], .36); const c = fianchi(4.42, .80, .062), K = [[-.008, -.075], [.008, -.075], [.010, .055], [.022, .070], [.024, .095], [.012, .106], [.010, .086], [-.006, .080], [-.012, .098], [-.022, .088], [-.021, .068], [-.009, .055]];
  M.piastra(K.map(([x, y]) => [x * 1.15, -y * 1.15]), .008, c, [.05, .03, -1], [0, 1, .05], { smusso: .002 }); M.con(V.add(c, [0, .092, 0]), null, 1, () => { const q = []; for (let k = 0; k <= 8; k++) { const a = k / 8 * GIRO; q.push([0, cos(a) * .015, sin(a) * .015]); } M.tubo(q, .0045, 4, { aperto: true }); }); M.cuoio(C.cinghia, .7); M.cinghia([V.add(c, [.012, .150, 0]), V.add(c, [.002, .125, 0]), V.add(c, [-.001, .095, 0])], [[-1, 0, 0], [-1, 0, 0], [-1, 0, 0]], .020, .003);
  // borsello di cuoio sul fianco sinistro, un po' avanti
  M.pesi(() => [['bacino', .7], ['lemboS', .3]]); M.cuoio(C.cuoioChiaro, .8); M.con(fianchi(1.28, .872, .040), p => { const a = 1.28; return [p[0] * cos(a) + p[2] * sin(a), p[1], -p[0] * sin(a) + p[2] * cos(a)]; }, 1, () => {
    M.panno((i, j) => { const a = i / 10 * GIRO, y = [-.058, -.054, -.020, .035, .052][j], k = [.3, .88, 1.05, .97, .5][j]; return [pot(sin(a), .5) * .046 * k, y, pot(cos(a), .55) * .024 * k]; }, 10, 4, () => [0, 0], { chiusa: true }); M.cuoio(C.giacca, .8); M.panno((i, j) => { const x = (i / 4 * 2 - 1) * .049, v = j / 4; return [x * (1 - .12 * (1 - v)), mix(-.012, .056, v) - .010 * (1 - abs(i / 2 - 1)) * (1 - v), v > .9 ? -.018 : .029 - .004 * v]; }, 4, 4, (i, j) => [i * .024 + j * .02, i % 4 === 0 || j === 0 ? 1 : 0]); M.ferro(.4, [.36, .30, .18]); M.ribattino([0, -.010, .029], [0, 0, 1], .006); });
}

/** Tutto il pilota. Dà { p, n, c, m, i, o, w } */
export function corpo() {
  const M = new Sarto();
  for (const f of [calzoni, stivali, parastinchi, giacca, colloDiPelo, sciarpa, guscio, maschera, corna, spallacci, guanti, cinture, catene, falde, schiena, attrezziAppesi]) { M.zaino = f === schiena ? 1 : 0; f(M); }
  return M.fine();
}
