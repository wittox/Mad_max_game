// Lamiera taglia i relitti di mestiere: il ferro buono è chiuso dentro le macchine morte, lui lo tira fuori con la fiamma e poi lo risalda. Si è vestito con quello che ha smontato.
// - Il casco: due pezzi della fiancata di un autobus di linea, con la vernice rimasta a chiazze. Davanti il vetro scuro di una maschera da saldatore; ai lati due piastre di ferro con le cerniere, foderate di cuoio.
// - La lampada ad acetilene di un minatore della cava, sulla fronte: è l'unica luce che ha. Prende il gas dalla sua bombola, con un tubicino.
// - Sulla schiena due bombole spaiate, ossigeno e acetilene, in piedi nel fondo tagliato di una tanica e legate al telaio di un sedile. Due manometri d'ottone; due tubi di gomma scendono al cannello da taglio appeso dietro al fianco destro.
// - Il grembiule è il cuoio di un sedile, bruciato dalle scintille; l'imbracatura sono cinture di sicurezza; gli spallacci cartelli stradali e un battistrada; la sciarpa una tendina dell'autobus; il collare stracci d'officina.
// - Per tagliare ci si inginocchia: su un ginocchio c'è una coppa di ruota, sull'altro un pezzo di copertone.
// Quasi un colore solo: ferro, cuoio, tela, fuliggine e polvere. Si modella il lato sinistro (+X) e, dove serve, lo specchio lo fa M.due.
import { V, mix, sm, lim, curvaPunti, morbida, TIPO } from '../attrezzi.js';
import { trave } from '../grandi.js';
import { rum, caso } from '../rumore.js';
import { Pelle } from './pelle.js';

const GIRO = 6.28318, { sin, cos, abs, sign, PI } = Math;
/** I tipi in più che il materiale di Lamiera conosce (vedi lamiera_materiale.js) */
const T = { CUOIO: .75, TELA: 1, LENTE: 1.25, OTTONE: 1.5, FIAMMA: 1.75 };
/** Rumore in tre dimensioni alla buona: f = quante gobbe al metro */
const onda3 = (p, f, s = 0) => rum(p[0] * f + p[2] * f * .73 + s, p[1] * f - p[2] * f * .41 + s * 1.7);
const pot = (x, e) => sign(x) * Math.pow(abs(x), e); // per le sezioni un po' squadrate

// ---- colori (lineari). Le vernici sono quelle di una volta, bruciate dal sole: il materiale ne lascia solo delle chiazze
const C = {
  giacca: [.034, .021, .014], cinghia: [.030, .020, .014], cuoioChiaro: [.105, .064, .036], guanto: [.150, .098, .055], stivale: [.036, .025, .018], sedile: [.076, .046, .029],
  calzoni: [.116, .097, .069], tela: [.205, .164, .113], telaScura: [.080, .066, .050], tendina: [.058, .088, .080], nastro: [.064, .058, .048], nero: [.018, .017, .015],
  crema: [.235, .200, .142], rosso: [.150, .034, .020], giallo: [.215, .138, .045], ferro: [.105, .098, .090], autobus: [.050, .100, .090], ottone: [.250, .172, .078], rame: [.200, .105, .062],
};

/** Una Pelle che sa anche cucire: cuoio e tela portano, al posto di ruvidità e metallo, la misura lungo il pezzo (m) e quanto si è vicini al bordo:
 *  0 dentro, +1 bordo cucito, -1 bordo sfilacciato. Il materiale ci disegna cuciture e fili. Cuoio con usura 1.x: bruciato dalle scintille; 2.x: anche a cannelloni, come nei sedili. */
class Sarto extends Pelle {
  /** I triangoli con un lato più corto di mezzo millimetro (le punte dei tornii, che finiscono a raggio 1e-5) non si vedono: si saltano */
  tri(a, b, c) { const P = this.p, d = (i, j) => (P[i * 3] - P[j * 3]) ** 2 + (P[i * 3 + 1] - P[j * 3 + 1]) ** 2 + (P[i * 3 + 2] - P[j * 3 + 2]) ** 2; if (d(a, b) > 2.5e-7 && d(b, c) > 2.5e-7 && d(c, a) > 2.5e-7) super.tri(a, b, c); }
  cuoio(col, usura = .4) { return this.mat(col, 0, 0, usura, T.CUOIO); }
  tela(col, usura = .4) { return this.mat(col, 0, 0, usura, T.TELA); }
  /** Ottone o rame: non arrugginisce, annerisce. sporco: 0 lucidato, 1 nero */
  ottone(col = C.ottone, ruv = .30, sporco = .35) { return this.mat(col, ruv, .95, sporco, T.OTTONE); }
  /** Cassa: una scatola con lo smusso grosso. attrezzi.js lascia aperti gli otto angoli, qui si chiudono */
  cassa(c, h, s) { this.scatola(c, h, s); for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { const S = [x, y, z], q = k => V.add(c, h.map((v, i) => S[i] * (i === k ? v : v - s))); this.poli([q(0), q(1), q(2)], S); } }
  /** Quadrante di manometro: un disco d'avorio. Tacche e lancetta le disegna il materiale; quanto: da 0 vuoto a 1 pieno */
  quadrante(c, n, r, quanto) { n = V.n(n); const X = V.n(V.x([0, 1, 0], n)), Y = V.x(n, X), id = []; for (let k = 0; k < 12; k++) { const x = cos(k / 12 * GIRO), y = sin(k / 12 * GIRO); this.mat([.40, .345, .245], x, y, 1 + quanto * .98, T.LENTE); id.push(this.vert(V.add(V.add(c, X, x * r), Y, y * r), n)); } for (let k = 2; k < 12; k++) this.tri(id[0], id[k - 1], id[k]); }
  /** Pezzo di copertone tagliato e piegato: f(u, v, h) come in lastra. Sopra, i tasselli del battistrada, una riga sfalsata dall'altra */
  copertone(f, nu, nv, colonne, righe, alto = .008) {
    this.gomma(.032, .88); this.lastra(f, nu, nv, .005); const p = colonne + .5;
    for (let j = 0; j < righe; j++) for (let i = 0; i < colonne; i++) { const u0 = (i + (j % 2 ? .54 : .06)) / p, u1 = u0 + .82 / p, v0 = (j + .09) / righe, v1 = (j + .89) / righe, a = .10 / p, b = .10 / righe, B = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => f(u, v, .004)), A = [[u0 + a, v0 + b], [u1 - a, v0 + b], [u1 - a, v1 - b], [u0 + a, v1 - b]].map(([u, v]) => f(u, v, .005 + alto)); this.poli(A); for (let k = 0; k < 4; k++) { const q = (k + 1) % 4; this.poli([B[k], B[q], A[q], A[k]]); } }
  }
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
  ribattino(p, n, r = .005) { this.tornio([[r, 0], [1e-5, r * .75]], 6, p, V.n(n)); }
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
    M.cuoio(C.cinghia, .7); const giro = (y, inc, rr, w) => { const P = [], N = []; for (let k = 0; k <= 8; k++) { const a = -k / 8 * GIRO, q = curvaPunti(r, lim(y, .085, .36)) * rr + .004, d = [sin(a), 0, cos(a)]; P.push([.110 + d[0] * q, y - d[2] * inc, -.020 + d[2] * q * 1.08]); N.push(d); } M.cinghia(P, N, w, .005, { chiusa: true, ...SP }); };
    giro(.155, .034, 1.12, .024); giro(.245, .004, 1.07, .024); M.fibbia([.110 + .070, .245, .000], [0, 0, 1], [1, 0, .15], .032, .026);
  });
}
/** Un punto attorno allo stinco: a = 0 davanti (verso l'esterno se positivo), q = distanza dall'asse */
const stinco = (a, y, q) => { const p = y > .31 ? assGamba(y) : [.110, y, -.016]; return [p[0] + sin(a) * q, y, p[2] + cos(a) * q]; };
function parastinchi(M) {
  // sinistra: pezzo di segnale a frecce gialle e nere, piegato a mano e ammaccato
  M.rigido('ginocchioS'); M.vernice(C.giallo, .52, .6);
  const giallo = (u, v, h) => { const a = (u * 2 - 1), y = mix(.150, .430, v) + .045 * (1 - abs(a)) - .02; return stinco(a * mix(.95, 1.25, v) + .06, y, mix(.078, .094, sm(.1, 1, v)) + h + .012 * (1 - abs(a)) - .012 * Math.exp(-(((u - .3) / .16) ** 2) - ((v - .62) / .13) ** 2) + .008 * a * a); };
  M.lastra(giallo, 6, 7, .003, { colore: (i, j) => j % 2 ? C.nero : C.giallo, taglio: C.ferro }); M.ferro(.6); for (const [u, v] of [[.07, .1], [.07, .88], [.93, .1], [.93, .88]]) M.ribattino(giallo(u, v, .003), [u < .5 ? -1 : 1, 0, .4], .006);
  // coprimozzo sul ginocchio sinistro
  M.pesi(() => [['ginocchioS', .6], ['cosciaS', .4]]); M.ferro(.50, [.230, .215, .195], .34); M.tornio([[.066, -.026], [.067, -.018], [.060, -.008], [.050, -.011], [.043, .006], [.022, .012], [.017, .019], [1e-5, .021]], 14, [.108, .530, .113], V.n([.10, .22, 1]));
  M.ferro(.8); for (let k = 0; k < 5; k++) { const a = k / 5 * GIRO; M.ribattino([.108 + cos(a) * .031, .530 + sin(a) * .031 + .003, .124], [.1, .22, 1], .0045); }
  // ginocchio destro: un pezzo di copertone. Per tagliare in basso ci si inginocchia, sulla sabbia rovente e sulle gocce di ferro
  M.pesi(() => [['ginocchioD', .6], ['cosciaD', .4]]); const gin = (u, v, h) => { const a = (.5 - u) * 2.1, y = mix(.462, .598, v), p = assGamba(y), q = .083 + h + .010 * cos(a) - .004 * (2 * v - 1) ** 2; return [-(p[0] + sin(a) * q), y + .008 * sin(a), p[2] + cos(a) * q]; }; M.copertone(gin, 5, 3, 3, 4);
  for (const y of [.480, .580]) { M.cuoio(C.cinghia, .6); const P = [], N = []; for (let k = 0; k <= 6; k++) { const a = mix(1.0, GIRO - 1.0, k / 6), p = assGamba(y), q = y > .5 ? .088 : .083; P.push([-(p[0] + sin(a) * q), y - .010 * sin(k * 1.05), p[2] + cos(a) * q]); N.push([-sin(a), 0, cos(a)]); } M.cinghia(P, N, .022, .004, { sottile: true }); }
  // sotto: lamiera ondulata arrugginita, con uno squarcio in alto
  M.rigido('ginocchioD'); M.ferro(.95, [.17, .15, .13], .55);
  const on = (u, v, h) => { const a = (u * 2 - 1), top = .462 - .030 * a - .040 * Math.exp(-(((u - .72) / .10) ** 2)), y = mix(.135, top, v), p = stinco(a * 1.28 - .08, y, mix(.076, .094, sm(0, .9, v)) + h + .0070 * cos(u * 6 * GIRO) + .014 * v * v * a * a); return [-p[0], p[1], p[2]]; };
  M.lastra((u, v, h) => on(1 - u, v, h), 18, 2, .003);
  // cinghie dietro ai polpacci
  for (const [s, ys] of [[1, [.215, .370]], [-1, [.200, .345, .430]]]) for (const y of ys) { M.cuoio(C.cinghia, .6); M.rigido('ginocchio' + (s > 0 ? 'S' : 'D')); const P = [], N = []; for (let k = 0; k <= 7; k++) { const a = mix(1.05, GIRO - 1.05, k / 7), q = tab([[.15, .070], [.25, .074], [.36, .088], [.43, .082]], y), p = stinco(a, y + .006 * sin(k), q); P.push([s * p[0], p[1], p[2]]); N.push([s * sin(a), 0, cos(a)]); } if (s > 0) { P.reverse(); N.reverse(); } M.cinghia(P, N, .026, .005, { sottile: true }); }
}

// ==== giacca ====
function giacca(M) {
  M.pesi(pesiBusto); M.cuoio(C.giacca, .5); // davanti è liscia: ci preme sopra il grembiule
  const Y = [.900, .894, .922, .965, 1.010, 1.035, 1.06, 1.09, 1.14, 1.20, 1.255, 1.31, 1.365, 1.412, 1.447, 1.475, 1.505], na = 24;
  M.panno((i, j) => { const a = i / na * GIRO, y = Y[j]; return busto(a, y + (j < 3 ? (.010 * cos(a) - .008 * sin(a * 2 + 1)) * (1 - j / 3) : 0), j === 0 ? -.012 : (1 - sm(.89, .925, y)) * .010, 1 - .75 * sm(.45, .75, cos(a)) * sm(1.42, 1.36, y)); }, na, Y.length - 1, (i, j) => [i / na * 1.0, j < 2 ? 1 : 0], { chiusa: true });
  // maniche
  const L = morbida([[.105, 1.415, -.018], [.168, 1.420, -.020], [.222, 1.388, -.022], [.300, 1.318, -.024], [.385, 1.235, -.026], [.470, 1.148, -.016], [.530, 1.088, -.006]], 3).filter((_, k) => ![1, 3, 15, 17].includes(k)), rr = [[0, .074], [.10, .082], [.18, .080], [.30, .072], [.44, .066], [.55, .065], [.66, .062], [.76, .052], [.86, .045], [1, .036]];
  M.pesi(pesiBraccio); M.due(s => { M.cuoio(C.giacca, .5); const e = s * 3.1;
    M.loft(L, [0, 0, 1], (a, t, m) => { const gom = Math.exp(-(((t - .55) / .13) ** 2)), sp = Math.exp(-(((t - .24) / .09) ** 2)), dent = .5 + .5 * cos(a - .9); // dentro al gomito si accartoccia, in giù
      return tab(rr, t) * (1 + .05 * sin(a) * sm(.4, 0, t)) + gom * (.25 + dent) * .0130 * sin(m * 118 + e + a * .6) + sp * .0085 * sin(m * 88 + a * 2 + e) + rum(a * 1.3 + e, m * 13) * .0110 * sm(.80, .66, t); }, 11);
    // toppa sul gomito e cucitura della spalla
    if (s < 0) { M.cuoio(C.cuoioChiaro, .55); M.panno((i, j) => { const u = (i / 5 * 2 - 1) * 1.25, t = mix(.40, .63, j / 4), k = t * (L.length - 1), q = Math.floor(k), p = V.mix(L[q], L[q + 1], k - q), a = PI + u * .85, r = tab(rr, t) + (i % 5 && j % 4 ? .012 : .004); return V.add(V.add(p, [0, 0, 1], cos(a) * r), [-.707, -.707, 0], sin(a) * r); }, 5, 4, (i, j) => [i * .03 + j * .03, i === 0 || i === 5 || j === 0 || j === 4 ? 1 : 0]); }
  });
}

/** Il casco saldato pesa: lo regge un rotolo di stracci d'officina unti, legato col fil di ferro. I capi sfilacciati spuntano da tutte le parti */
function collare(M) {
  const r = caso(77), PEZZE = [[.145, .118, .083], [.058, .056, .050], [.098, .056, .040], [.108, .092, .070]], A = .50, n = 24;
  M.pesi(p => { const k = sm(1.47, 1.57, p[1]) * .45, l = p[0] > 0 ? 'S' : 'D', s = sm(.10, .18, abs(p[0])) * .35; return [['petto', (1 - k) * (1 - s)], ['collo', k], ['spalla' + l, (1 - k) * s]]; });
  const centro = a => { const s = sin(a), c = cos(a), d = max0(-c); return [s * .110, 1.490 + .018 * d - .070 * max0(c) ** 2, -.026 + c * (c > 0 ? .112 : .098)]; }, gr = a => .036 + .012 * max0(-cos(a)) + .010 * rum(a * 2.6, 5) - .012 * sm(1.1, .5, Math.min(a, GIRO - a));
  const f = (a, b, h = 0) => { const p = centro(a), d = V.n([sin(a) / 1.04, 0, cos(a)]), q = gr(a) + h; return [p[0] + d[0] * q * 1.3 * cos(b), p[1] + q * sin(b) - max0(cos(b)) * .014, p[2] + d[2] * q * 1.3 * cos(b)]; };
  // sei pezze diverse avvolte in fila, strozzate dove passa il filo
  M.tela(PEZZE[0], .55); M.panno((i, j) => f(mix(A, GIRO - A, i / n), -1.3 + j / 5 * 4.0, (i % 4 ? .004 : -.010) + .005 * sin(i * 2.1 + j * 1.9) + .010 * rum(i * 1.1, j * 1.3)), n, 5, (i, j) => [j * .035 + i * .02, 0], { colore: i => PEZZE[Math.floor(i / 4.01) % 4] });
  M.ferro(.6, [.12, .11, .10], .5); for (const i of [4, 8, 12, 16, 20]) { const a = mix(A, GIRO - A, i / n); M.tubo([-.9, -.2, .6, 1.5, 2.4].map(b => f(a, b, -.006)), .0036, 3, { aperto: true }); }
  // i capi: sotto, larghi e pendenti; sopra, corti, piegati sul rotolo
  for (let k = 0; k < 34; k++) {
    const giu = k < 17, a = mix(A + .1, GIRO - A - .1, (k % 17 + (giu ? .2 : .55) + r() * .6) / 17.3), b = giu ? mix(-.9, .1, r()) : mix(.7, 1.5, r()), p = f(a, b, giu ? -.006 : .001), n0 = V.n(V.sub(f(a, b, .01), p)), caso3 = [r() - .5, r() - .5, r() - .5];
    const g = V.n(V.add(giu ? V.add(V.per(n0, .55), [0, -1, 0], .9 + r() * .6) : V.add(V.n(V.sub(f(a, b - .15), p)), n0, .10), caso3, giu ? .8 : .7)), t = V.n(V.x(g, n0)), q = V.n(V.x(t, g)), l = giu ? .060 + r() * .055 : .050 + r() * .030, w = .019 + r() * .014, st = (r() - .5) * .5;
    if (abs(p[0]) > .152) continue; M.tela(V.per(PEZZE[Math.floor(r() * 3.99)], .75 + r() * .5), .4 + r() * .5);
    M.panno((i, j) => { const u = i - 1, v = j / 2; return V.add(V.add(V.add(p, t, u * w * (1 - .15 * v) + st * v * w), g, l * v * (1 + .18 * u * st)), q, (giu ? .007 : .004) * sin(v * 2.6 + k) - (giu ? .006 : .004) * u * u - (giu ? 0 : .016 * v * v)); }, 2, 2, (i, j) => [i * .017 + j * .008, j === 2 ? -1 : i % 2 ? 0 : -.7]);
  }
}

// ==== sciarpa ====
/** La tendina di un finestrino dell'autobus, scolorita: copre bocca e collo quando si alza la sabbia */
function sciarpa(M) {
  const na = 17, Y = [1.450, 1.480, 1.500, 1.522, 1.545, 1.566, 1.600], R = [.082, .110, .114, .100, .110, .098, .070];
  M.tela(C.tendina, .85); M.pesi(p => { const t = sm(1.52, 1.60, p[1]), b = 1 - sm(1.44, 1.51, p[1]); return [['testa', t], ['petto', b * (1 - t)], ['collo', (1 - b) * (1 - t)]]; });
  // due giri attorno al collo, uno di traverso sull'altro
  M.panno((i, j) => { const a = i / na * GIRO, y = Y[j], q = R[j] + .006 * sin(a * 5 + j * 1.3) + .007 * rum(a * 1.5, j * .9); return [sin(a) * q * .96, y + (.012 * sin(a + .8) + .007 * sin(a * 2 + 1)) * (j > 0 && j < 6 ? 1 : 0), -.012 + (y - 1.48) * .16 + cos(a) * q * 1.04]; }, na, 6, (i, j) => [i * .03, 0], { chiusa: true });
  // davanti: la punta della sciarpa, di traverso, infilata sotto l'imbracatura
  M.pesi(pesiBusto); M.panno((i, j) => { const u = i / 6 * 2 - 1, v = j / 4, lar = mix(.030, .118, v ** .8), y = mix(1.335, 1.500, v) + .012 * abs(u) * (1 - v), p = busto(angoloDi(lim(u * lar - .012 * (1 - v), -.12, .12), Math.min(y, 1.43)), Math.min(y, 1.47), .016 + .024 * v * (1.25 - v), 0); return [p[0], y, p[2] + .014 * v + .008 * sin(u * 5.5 + v * 2.5) * (.4 + v * .6)]; }, 6, 4, (i, j) => [i * .03 + j * .04, i === 0 || i === 6 || j === 0 ? 1 : 0]);
  // dietro: i due capi che volano. Al volante li infila nella giacca: passerebbero attraverso lo schienale
  M.zaino = 1;
  const capo = (P, w, fase) => { const m = morbida(P, 2), n = m.length - 1; M.tela(C.tendina, .95); M.pesi(p => { const g = 1 - sm(1.20, 1.36, p[1]), b = sm(1.42, 1.50, p[1]); return [['petto', b * (1 - g)], ['sciarpa', (1 - b) * (1 - g)], ['sciarpa2', g]]; });
    M.panno((i, j) => { const u = [-1, -.55, .1, .6, 1][i], t = 1 - j / n, k = n - j, p = m[k], l = w * mix(.6, 1, sm(0, .35, t)) * (1 + .1 * sin(t * 9 + fase)); return [p[0] + u * l * .95 * cos(fase * .3), p[1] + u * .012 * sin(t * 7 + fase) + (k === n ? .018 * sin(u * 5 + fase) : 0), p[2] - .012 * sin(u * 2.6 + t * 6 + fase) - .006 * cos(u * 6 + fase)]; }, 4, n, (i, j) => [(n - j) * .05 + i * .013, i === 0 || i === 4 || j === 0 ? -1 : 0], { gira: true }); };
  capo([[-.075, 1.505, -.115], [-.115, 1.495, -.185], [-.152, 1.40, -.212], [-.166, 1.28, -.212], [-.174, 1.13, -.220]], .050, 1.1); capo([[-.060, 1.510, -.112], [-.085, 1.505, -.190], [-.118, 1.42, -.222], [-.130, 1.335, -.228]], .040, 2.7); M.zaino = 0;
}

// ==== casco ====
const CY = 1.668;
/** Punto sul casco: a = 0 davanti, e = alzata (0 = occhi, PI/2 = cima, -1 = mento) */
function casco(a, e, h = 0) {
  const s = sin(a), c = cos(a), y = e >= 0 ? CY + .138 * sin(e) : CY + .118 * e, k = e >= 0 ? Math.pow(Math.max(0, cos(e)), .82) : 1 + .01 * e - .075 * e * e, zr = c > 0 ? .116 : .124, x = pot(s, .92) * .0965 * k, z = pot(c, .92) * zr * k, n = V.n([x / .0093, e > 0 ? (y - CY) / .019 : .0, z / (zr * zr)]);
  return V.add([x, y, .006 + z], n, h);
}
/** Punto sulla piastra davanti: u = -1..1 da una guancia all'altra, e = alzata come sul casco */
function faccia(u, e, h) { const larg = mix(1.30, .95, sm(-.25, -1.0, e)), k = Math.exp(-((u * 1.9) ** 2)), p = casco(u * larg, e, h + .006); return [p[0], p[1], p[2] + k * (.010 + .015 * sm(-.05, -.5, e)) - .012 * sm(-.7, -1.05, e)]; }
/** Da che parte guarda una superficie f(u, v, h) */
const fuori = (f, u, v) => V.n(V.sub(f(u, v, .03), f(u, v, 0)));

function guscio(M) {
  M.rigido('testa'); M.ferro(.62, [.100, .092, .083], .5);
  const E = [-.62, -.2, .20, .62, 1.05, 1.40, 1.5705]; M.griglia((i, j) => casco(i / 16 * GIRO, E[j], .003 * rum(i * .9, j * 1.3)), 16, 6, { chiusa: true });
  // due pezzi della fiancata dell'autobus: verde acqua a sinistra, crema con la striscia verde a destra. Le ammaccature sono sue, i bordi non combaciano
  const pezzo = (a0, a1, e0, e1, col, rug, bu, sg, banda) => { M.vernice(col, rug, .58); const f = (u, v, h) => casco(mix(a0, a1, u) + sg * v * .12, mix(e0, e1, v) + .05 * sin(u * 5 + sg), h + .003 + .003 * rum(u * 4 + bu[0] * 9, v * 4) - bu[2] * Math.exp(-(((u - bu[0]) / .17) ** 2) - ((v - bu[1]) / .2) ** 2)); M.lastra(f, 8, 4, .005, banda && { colore: (i, j) => j ? col : banda, taglio: col }); M.ferro(.6); for (const [u, v] of [[.05, .12], [.05, .88], [.5, .07], [.95, .12], [.95, .88]]) M.ribattino(f(u, v, .005), fuori(f, u, v), .0050); return f; };
  const verde = pezzo(.34, 2.95, .26, 1.18, C.autobus, .54, [.72, .5, .006], 1); pezzo(-2.95, -.18, .14, 1.06, C.crema, .58, [.30, .55, .006], -1, C.autobus);
  // sul verde si legge ancora, a fatica, il numero di linea: 71
  M.vernice(C.crema, .50, .6); for (const [u0, v0, u1, v1, w] of [[.605, .66, .705, .66, .045], [.690, .66, .640, .20, .019], [.770, .70, .770, .20, .019]]) M.griglia((i, j) => { const t = i / 2, s = (j * 2 - 1) * w, piano = v0 === v1; return verde(mix(u0, u1, t) + (piano ? 0 : -s), mix(v0, v1, t) + (piano ? s : 0), .0068); }, 2, 1, { gira: v0 !== v1 });
  // il gocciolatoio del tetto dell'autobus, imbullonato sulla giunta dalla fronte alla nuca
  M.ferro(.45, [.165, .155, .140], .45); const cr = (u, v, h) => { const t = mix(.62, PI + .05, v), d = t > PI / 2, p = casco(d ? PI : 0, d ? PI - t : t, h + .011); return [p[0] + (u * 2 - 1) * .013 + .018 * (.5 - v), p[1], p[2]]; };
  M.lastra((u, v, h) => cr(u, v, h), 1, 10, .006); for (const v of [.05, .28, .50, .72, .93]) M.dado(cr(.5, v, .006), fuori(cr, .5, v), .0060);
  // paranuca: una striscia di copertone e due di lamiera, sovrapposte
  for (const [a0, a1, y0, y1, q, tinta] of [[1.75, 2.75, 1.625, 1.545, .003, 0], [3.55, 4.55, 1.628, 1.552, .003, 1], [2.55, 3.80, 1.632, 1.535, .010, 2]]) { if (tinta === 0) M.gomma(.034, .9); else if (tinta === 1) M.vernice(C.crema, .74, .6); else M.vernice(C.autobus, .62, .6); const f = (u, v, h) => { const p = casco(mix(a0, a1, u), (mix(y1, y0, v) - CY) / .118, h + q + (1 - v) * .020 + .003 * rum(u * 4 + a0, 1)); return [p[0], p[1] + .010 * (1 - v) * sin(u * 4 + a0), p[2]]; }; M.lastra(f, 5, 2, .003); M.ferro(.6); for (const u of [.15, .85]) M.ribattino(f(u, .82, .003), fuori(f, u, .8), .0048); }
}
function maschera(M) {
  M.rigido('testa'); const f = faccia, SU = .10, GIU = -.13, sp = .005;
  // la piastra davanti: ricavata da un paraurti, si stringe verso il mento ed è tagliata storta
  M.ferro(.50, [.120, .112, .102], .48);
  M.lastra((a, v, h) => { const q = a * 2 - 1; return f(q, mix(SU, .34 - .08 * q * q + .05 * q, v), h); }, 8, 1, sp);
  M.lastra((a, v, h) => { const q = a * 2 - 1; return f(q, mix(-.98 + .20 * abs(q) ** 1.5 + .07 * q, GIU, v), h + .002 * rum(q * 5, v * 4)); }, 8, 3, sp);
  for (const s of [-1, 1]) M.lastra((a, v, h) => f(s > 0 ? mix(.74, 1, a) : mix(-1, -.74, a), mix(GIU, SU, v), h), 1, 1, sp);
  // la visiera: una scatola di lamiera saldata che sporge, come quella delle maschere da saldatore. Il bordo di sopra è una tesa: tiene il sole lontano dal vetro
  M.ferro(.50, [.130, .120, .106], .48); const LV = .70, box = (q0, q1, e0, e1, n, s = .019) => M.lastra((a, v, h) => f(mix(q0, q1, a), mix(e0, e1, v), .004 + h), n, 1, s);
  box(-LV - .09, LV + .09, .085, .165, 6, .031); box(-LV - .07, LV + .07, -.195, -.115, 6); box(-LV - .07, -LV + .02, -.115, .085, 1); box(LV - .02, LV + .07, -.115, .085, 1);
  // il vetro: verde scuro, quello con cui si guarda la fiamma. Un angolo è crepato
  M.mat([.028, .036, .024], .08, .9, 0, T.LENTE); M.griglia((i, j) => { const q = mix(-LV, LV, i / 8); return f(q, mix(-.13, .10, j / 2), .009 + .003 * (j === 1 ? 1 : 0)); }, 8, 2);
  M.ferro(.45, [.20, .19, .17]); for (const [q, e] of [[-LV - .02, .125], [LV + .02, .125], [-LV - .02, -.155], [LV + .02, -.155]]) M.dado(f(q, e, e > 0 ? .035 : .023), fuori(f, q, e), .0042);
  M.ferro(.35, [.15, .14, .125], .45); M.tubo([-.90, -.66, -.44, -.24].map(e => f(-.06, e, sp)), .0036, 3, { aperto: true });
  // il filtro dell'olio di un'auto avvitato sulla guancia destra: è da lì che respira quando si alza la sabbia
  const u0 = -.46, e0 = -.52, c = f(u0, e0, sp), N = fuori(f, u0, e0), X = V.n(V.x([0, 1, 0], N)), Y = V.x(N, X), PR = [[.0265, -.006], [.0265, .017], [.0285, .018], [.0285, .022], [.0245, .029], [.014, .0325], [1e-5, .033]];
  M.vernice([.050, .052, .052], .46, .5); M.griglia((i, j) => { const a = i / 12 * GIRO, r = PR[j][0] * (j > 3 && i % 2 ? .90 : 1); return V.add(V.add(V.add(c, X, cos(a) * r), Y, sin(a) * r), N, PR[j][1]); }, 12, 6, { chiusa: true });
  M.mat([.008, .007, .006], .95, 0, 0, TIPO.GOMMA); for (let k = 0; k < 5; k++) { const a = k / 5 * GIRO + .4; M.tornio([[.0032, 0], [1e-5, .0002]], 5, V.add(V.add(V.add(c, X, cos(a) * .0165), Y, sin(a) * .0165), N, .0322), N); }
  // una toppa di lamiera sulla guancia sinistra
  M.vernice(C.crema, .64, .6); const tp = (a, v, h) => f(mix(.24, .72, a) + v * .05, mix(-.62, -.30, v) + a * .09, h + sp); M.lastra(tp, 2, 1, .003); M.ferro(.6); for (const [u, v] of [[.1, .15], [.9, .15], [.1, .85], [.9, .85]]) M.ribattino(tp(u, v, .003), fuori(f, .5, -.4), .0042);
}
/** Due piastre ai lati, fuori ferro e dentro cuoio: riparano orecchie e collo dalle gocce roventi. La cerniera è di una portiera: si alzano per sentire chi arriva.
 *  A sinistra un pezzo di predellino d'autobus, legato alla maschera con una cinghietta; a destra una lamiera con tre tagli per l'orecchio, e la cinghietta slacciata */
function piastre(M) {
  M.rigido('testa'); M.due(s => {
    const apre = s > 0 ? .010 : .027, giu = s > 0 ? -1.00 : -.90, f = (u, v, h) => { const q = u * 2 - 1; return casco(1.60 + q * mix(.47, .52, v), mix(giu + .20 * abs(q) ** 3 + .06 * q, .27, v), .0185 + h + apre * (1 - v) ** 1.5); };
    M.cuoio(C.cuoioChiaro, .75); M.panno((i, j) => f(i / 5 * 1.14 - .07, j / 4 * 1.09 - .09, -.004 + .002 * sin(i * 2.6 + j)), 5, 4, (i, j) => [i * .02 + j * .024, i % 5 === 0 || j === 0 ? 1 : 0]);
    M.ferro(s > 0 ? .42 : .60, s > 0 ? [.135, .128, .116] : [.110, .098, .086], .46); M.lastra(f, 4, 4, .004);
    if (s > 0) { const L = (u, v, g) => { const q = (a, b) => f(u + a * cos(g) - b * sin(g), v + (a * sin(g) + b * cos(g)) * .92, .0038), A = [q(-.085, 0), q(0, -.030), q(.085, 0), q(0, .030)], t = f(u, v, .0066); for (let k = 0; k < 4; k++) M.poli([A[k], A[(k + 1) % 4], t]); }; for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) if (i || j) L(.20 + i * .30, .17 + j * .22, (i + j) % 2 ? .78 : -.78); }
    else { M.mat([.008, .007, .006], .95, 0, 0, TIPO.GOMMA); for (const v of [.42, .56, .70]) M.poli([[.26, v], [.74, v + .02], [.74, v + .085], [.26, v + .065]].map(([u, w]) => f(u, w, .0044))); }
    // cerniera: tre anelli infilati su un perno, e la foglia imbullonata al casco
    M.ferro(.35, [.185, .172, .155], .42); M.tornio([[1e-5, -.044], [.0066, -.044], [.0066, -.0175], [.0042, -.016], [.0066, -.0145], [.0066, .0145], [.0042, .016], [.0066, .0175], [.0066, .044], [1e-5, .044]], 5, [.1140, 1.7090, .006], [0, 0, 1]);
    const g = (u, v, h) => casco(1.60 + (u - .5) * .74, mix(.33, .56, v), .0135 + h); M.lastra(g, 2, 1, .003); for (const u of [.18, .82]) M.dado(g(u, .55, .003), fuori(g, u, .55), .0046);
    // cinghietta: a sinistra chiusa sulla maschera, a destra penzola
    M.cuoio(C.cinghia, .7); if (s > 0) { const P = [f(.34, .30, .006), f(.12, .30, .0068), f(-.03, .30, .004), faccia(.88, -.50, .0125), faccia(.76, -.50, .0085)], N = P.map(p => V.n([p[0], 0, p[2] * .72])); M.cinghia(P, N, .015, .003, { sottile: true }); M.fibbia(V.add(P[1], N[1], .001), V.sub(P[2], P[1]), N[1], .022, .017); }
    else { const p = f(.14, .26, .006), q = f(-.02, .22, .012), P = [p, q, V.add(q, [.004, -.030, .012]), V.add(q, [.001, -.066, .010])]; M.cinghia(P, [fuori(f, .1, .3), V.n([.7, .2, .7]), V.n([.75, 0, .65]), V.n([.8, 0, .6])], .015, .003, { sottile: true }); }
  });
}
/** La lampada: centro del riflettore, dove guarda, e il becco da cui esce la fiamma. Li usa anche il materiale, per sapere che cosa rischiara */
const LAMPADA = [.008, 1.774, .186], VERSO = V.n([.03, -.12, 1]);
export const BECCO = V.add(LAMPADA, VERSO, .008), GUARDA = VERSO;
/** Lampada ad acetilene da minatore, d'ottone, trovata alla cava. Una volta il gas lo faceva lei, con l'acqua e il carburo: adesso glielo dà la bombola. Il riflettore è lucidato ogni sera. Accesa solo di notte */
function lampada(M) {
  M.rigido('testa'); const [x, y, z] = LAMPADA, o = [x - .003, y, z - .032], su = [0, 1, 0];
  // il serbatoio di sotto è zigrinato, per svitarlo coi guanti; sopra c'era l'acqua, con il tappo e la levetta
  M.ottone(C.ottone, .34, .42); M.griglia((i, j) => { const [r, h] = [[.0165, -.052], [.0205, -.050], [.0222, -.046], [.0222, -.020], [.0205, -.017]][j], a = i / 12 * GIRO, q = r * (i % 2 && j > 1 && j < 4 ? .93 : 1); return [o[0] + sin(a) * q, o[1] + h, o[2] + cos(a) * q]; }, 12, 4, { chiusa: true });
  M.tornio([[.0205, -.018], [.0245, -.0165], [.0245, -.0115], [.0205, -.010], [.0200, .012], [.0165, .020], [.0095, .022], [.0095, .029], [1e-5, .0295]], 8, o, su); M.poli(Array.from({ length: 7 }, (_, k) => [o[0] + cos(k / 7 * GIRO) * .0168, o[1] - .0515, o[2] + sin(k / 7 * GIRO) * .0168]), [0, -1, 0]);
  M.ottone(C.ottone, .30, .2); trave(M, [o[0], o[1] + .0255, o[2]], [o[0] + .014, o[1] + .031, o[2] - .020], .006, .003, su);
  // riflettore: dentro lucido, fuori nero
  M.ottone([.36, .31, .225], .22, .22); M.tornio([[.0385, .0190], [.0330, .0085], [.0190, .0010], [.0050, -.0010]], 12, LAMPADA, VERSO); M.ottone(C.ottone, .40, .62); M.tornio([[.0060, -.0045], [.0225, -.0030], [.0355, .0060], [.0405, .0195], [.0385, .0192]], 12, LAMPADA, VERSO);
  // becco di ceramica; la staffa che la tiene alla foglia della cerniera
  M.mat([.42, .38, .30], .6, 0, 0, TIPO.GOMMA); M.tornio([[.0062, -.0010], [.0050, .0060], [.0024, .0078], [1e-5, .0080]], 6, LAMPADA, VERSO); M.ferro(.45, [.15, .14, .125]); trave(M, [0, 1.764, .104], [o[0], o[1] - .006, o[2] - .019], .022, .0045, su); trave(M, [0, 1.712, .128], [o[0], o[1] - .034, o[2] - .019], .016, .004, su); for (const x of [-.006, .008]) M.dado([x, 1.7655, .119], su, .0040);
  // la fiamma: il primo numero del materiale dice a che punto siamo, da 0 al becco a 1 in punta
  const F = V.n(V.add(VERSO, [0, .62, 0])); for (const s of [0, 1, 2, 3, 4]) { const q = (k, t) => { const g = k / 5 * GIRO, A = V.n(V.x(F, [1, 0, 0])), B = V.x(F, A), r = [.0016, .0050, .0040, .0001][t]; return V.add(V.add(V.add(BECCO, F, [0, .009, .019, .034][t]), A, cos(g) * r), B, sin(g) * r); }; for (let t = 0; t < 3; t++) { const id = [[s, t], [s + 1, t], [s + 1, t + 1], [s, t + 1]].map(([k, j]) => { M.mat([1, 1, 1], j / 3, 0, 0, T.FIAMMA); const p = q(k, j); return M.vert(p, V.n(V.sub(p, V.add(BECCO, F, [0, .009, .019, .030][j])))); }); M.tri(id[0], id[1], id[2]); M.tri(id[0], id[2], id[3]); } }
}

// ==== spallacci: cartelli stradali e un battistrada ====
function spallacci(M) {
  const N = V.n([.55, .835, 0]), D = [N[1], -N[0], 0];
  // piega una lamiera sulla spalla: o1 lungo Z, o2 lungo il braccio
  const pieg = (o, o1, o2, R, k, h) => { const w = o1 / R, q = R + h; return V.add(V.add(V.add(o, [0, 0, 1], q * sin(w)), N, q * cos(w) - R - o2 * o2 * k), D, o2); };
  // sinistra: un divieto d'accesso intero, piegato a martellate. Il sole gli ha mangiato il rosso, qualcuno ci ha tirato a segno
  M.pesi(() => [['spallaS', .15], ['braccioS', .85]]); const vv = [-.985, -.86, -.62, -.40, -.19, .03, .25, .47, .70, .88, .985], uu = [-1, -.80, -.62, -.3, 0, .3, .62, .80, 1], RS = .145;
  const segn = (u, v, h) => { const y = vv[Math.round(v * 10)] ?? 0, yy = v * 10 % 1 ? mix(vv[Math.floor(v * 10)], vv[Math.min(10, Math.ceil(v * 10))], v * 10 % 1) : y, i = u * 8, x = i % 1 ? mix(uu[Math.floor(i)], uu[Math.min(8, Math.ceil(i))], i % 1) : uu[Math.round(i)], w = Math.sqrt(1 - yy * yy), a = x * w * RS, b = yy * RS; return pieg([.264, 1.474, -.018], a, b, .122, 1.5, h + .010 * rum(a * 16 + 3, b * 16) - .012 * Math.exp(-(((a - .05) / .035) ** 2) - ((b + .02) / .04) ** 2) + .02 * sm(.6, 1, x) * sm(.2, .8, yy)); };
  M.vernice(C.rosso, .47, .6); M.lastra(segn, 8, 10, .0035, { colore: (i, j) => j >= 4 && j <= 5 && i > 0 && i < 7 ? C.crema : C.rosso, taglio: C.ferro }); M.ferro(.5); for (const [u, v] of [[.5, .12], [.5, .9], [.15, .5], [.85, .5]]) { const p = segn(u, v, .004); M.dado(p, V.sub(segn(u, v, .03), segn(u, v, 0)), .0062); }
  for (const [u, v] of [[.70, .28], [.28, .74]]) { const n = V.sub(segn(u, v, .03), segn(u, v, 0)); M.ferro(.2, [.24, .225, .20], .4); M.tornio([[.0088, 0], [.0062, .0022]], 7, segn(u, v, .0036), V.n(n)); M.mat([.008, .007, .006], .95, 0, 0, TIPO.GOMMA); M.tornio([[.0062, 0], [1e-5, .0002]], 7, segn(u, v, .0056), V.n(n)); }
  // destra: due lame tagliate dalle frecce di un cartello di curva; sotto, un pezzo di copertone di camion
  const f = (q0, q1, R, lar, k, fr) => (u, v, h) => { const w = (1 - u * 2 + (fr || 0) * (v - .5)) * lar, o2 = mix(q0, q1, v) + .010 * w * w, p = pieg([.250, 1.470, -.018], w * R, o2, R, .9, h + .004 * rum((1 - u) * 5 + k * 20, v * 3) + .007 * sm(.65, 1, v)); return [-p[0], p[1], p[2]]; }, pesi = k => M.pesi(() => [['spallaD', k], ['braccioD', 1 - k]]), bulloni = (g, h) => { M.ferro(.5); for (const u of [.06, .94]) M.dado(g(u, .35, h), V.sub(g(u, .35, .03), g(u, .35, 0)), .0062); };
  pesi(.25); const go = f(.074, .165, .097, 1.18, .25); M.copertone(go, 6, 1, 6, 1, .009);
  for (const [q0, q1, R, lar, rug, k, fr] of [[.010, .100, .112, 1.18, .55, .40, .34], [-.108, .034, .121, 1.14, .50, .55, -.42]]) { pesi(k); const g = f(q0, q1, R, lar, k, fr); M.vernice(C.crema, rug, .6); M.lastra(g, 8, 2, .0035, { colore: i => (i + (fr > 0 ? 1 : 0)) % 4 < 2 ? C.nero : C.crema, taglio: C.ferro }); bulloni(g, .0035); }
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
    // dita: tre pieghe verso il palmo, ognuna un po' diversa. Il cuoio è nero di fuliggine
    M.cuoio(V.per(C.guanto, .55), .5);
    const dito = (b, d, l, r, pie) => { const p = [b]; let v = V.n(d); const L = [.40, .33, .20, .07]; for (let k = 0; k < 4; k++) { const c = cos(pie[k]), z = sin(pie[k]), as = V.x(v, N), g = V.n(V.x(as, v)); v = V.n(V.add(V.per(v, c), g, -z)); p.push(V.add(p[k], v, l * L[k])); } M.tubo(p, t => r * [1, 1.02, .98, .92, .45][Math.round(t * 4)], 5); };
    const cu = s > 0 ? 0 : .12; [[.0345, .080, .0128], [.0115, .088, .0132], [-.0120, .083, .0128], [-.0345, .066, .0118]].forEach(([t, l, r], k) => dito(P(.090 - abs(t) * .14, t, -.002), V.add(D, F, t * 1.6), l, r, [.16 + k * .05 + cu, .42 + k * .06 + cu, .42 + cu, .2]));
    dito(P(.022, .034, -.008), V.add(V.add(V.per(D, .80), F, .52), N, -.30), .082, .0148, [.05, .18, .22, .1]);
    // rinforzo cucito sul dorso
    M.cuoio(s > 0 ? C.cinghia : C.cuoioChiaro, .7); M.panno((i, j) => { const t = mix(-.034, .034, i / 4), d = mix(.012, .084, j / 3); return P(d, t, mix(.0275, .0215, sm(.02, .09, d)) * Math.pow(max0(1 - (t / .052) ** 2), .5) + .004); }, 4, 3, (i, j) => [i * .017 + j * .024, i % 4 === 0 || j % 3 === 0 ? 1 : 0]);
    // cinghietta al polso
    M.pesi(pesiBraccio); M.cuoio(C.cinghia, .6); const CP = [], CN = []; for (let k = 0; k <= 8; k++) { const a = k / 8 * GIRO, d = V.add(V.per(F, cos(a)), N, -sin(a)); CP.push(V.add(V.add(V.add(O, D, -.016), F, cos(a) * .0500), N, -sin(a) * .0415)); CN.push(d); } M.cinghia(CP, CN, .020, .005, { chiusa: true, sottile: true });
  });
  // sull'avambraccio destro, quello che tiene il cannello, un pezzo di copertone legato con due cinghie
  M.pesi(pesiBraccio); M.destra(() => {
    const A = [.446, 1.174, -.018], B = [.524, 1.096, -.007], F = [.7071, .7071, 0], g = (a, v, q) => V.add(V.add(V.mix(A, B, v), F, cos(a) * q), [0, 0, 1], sin(a) * q), r = v => mix(.0725, .0610, v), f = (u, v, h) => g((u - .5) * 2.7, v, r(v) + h); M.copertone(f, 6, 2, 4, 2, .007);
    for (const v of [.20, .80]) { M.cuoio(C.cinghia, .7); const P = [], N = []; for (let k = 0; k <= 9; k++) { const a = k / 9 * GIRO; P.push(g(a, v, r(v) + (cos(a) > .2 ? .0135 : -.001))); N.push(V.sub(g(a, v, 1), g(a, v, 0))); } M.cinghia(P, N, .015, .003, { chiusa: true, sottile: true }); if (v < .5) M.fibbia(g(.25, v, r(v) + .016), [0, 0, 1], V.add(F, [0, 0, 1], .25), .021, .018); }
  });
  // sul braccio sinistro uno straccio unto, annodato: tappa uno strappo della manica
  { M.tela(C.telaScura, .5); const A = [.262, 1.352, -.023], B = [.318, 1.300, -.025], F = [.68, .733, 0], g = (a, v, q) => V.add(V.add(V.mix(A, B, v), F, cos(a) * q), [0, 0, 1], sin(a) * q), giro = (v0, s) => M.panno((i, j) => { const a = i / 11 * GIRO; return g(a, v0 + (j - 1) * .24 + .12 * sin(a + s), .0775 + (j === 1 ? .006 : 0) + .004 * sin(a * 3 + s * 2)); }, 11, 2, (i, j) => [i * .04 + j * .03, j === 1 ? 0 : -.6], { chiusa: true }); giro(.32, 0); giro(.62, 2.1);
    for (const [d, l] of [[-.5, .085], [.35, .060]]) M.panno((i, j) => { const u = i - 1, v = 1 - j / 2, p = g(-.9 + u * .12 + d * v * .2, .5 + d * .3, .086 + .012 * v); return [p[0] + .02 * v, p[1] - l * v, p[2] - .012 * v + .008 * sin(v * 3 + d)]; }, 2, 2, (i, j) => [i * .02 + j * .04, j === 0 ? -1 : i % 2 ? 0 : -.7]); }
}

// ==== grembiule, cinture, imbracatura ====
const fianchi = (a, y, h = 0) => { const s = sin(a), c = cos(a); return V.add([pot(s, .9) * .179, y, -.002 + pot(c, .92) * (c > 0 ? .128 : .136)], V.n([s, 0, c]), h); };
/** Il grembiule da saldatore: il cuoio di un sedile d'auto, scucito e ricucito. Sul petto ci sono ancora i cannelloni dello schienale; sotto la vita è spaccato in due, se no non si cammina.
 *  Usura del cuoio: 1.x = bruciato dalle scintille, 2.x = anche a cannelloni */
function grembiule(M) {
  const largo = [[1.03, .150], [1.10, .146], [1.20, .136], [1.28, .112], [1.35, .096]], petto = (k, y0, y1, h, nu, nv) => M.panno((i, j) => { const u = i / nu * 2 - 1, y = mix(y0, y1, j / nv) + .006 * sin(u * 4) * (j / nv), x = u * tab(largo, y) * k; return busto(angoloDi(x, y, false), y, h + .003 * rum(u * 3, j * .8), .35); }, nu, nv, (i, j) => [i * .045 + j * .052, i % nu === 0 || j % nv === 0 ? 1 : 0]);
  M.pesi(pesiBusto); M.cuoio(C.sedile, 1.6); petto(1, 1.035, 1.352, .012, 6, 6); M.cuoio(V.per(C.sedile, 1.12), 2.55); petto(.66, 1.085, 1.322, .0165, 4, 4);
  // l'orlo di sopra, rivoltato e chiaro
  M.cuoio(C.cuoioChiaro, .8); const P = [], N = []; for (let k = 0; k <= 6; k++) { const x = (k / 3 - 1) * .094, [p, n] = suGiacca(x, 1.340 + .006 * sin((k / 3 - 1) * 4), false, .0155); P.push(p); N.push(n); } M.cinghia(P, N, .030, .003, { sottile: true, cucita: true });
  // le due falde: quella sinistra è più lunga e copre l'altra; quella destra ha l'angolo bruciato
  for (const s of [1, -1]) {
    const l = s > 0 ? 'S' : 'D', nu = 6, nv = 6; M.pesi(p => { const b = sm(.85, .955, p[1]), g = 1 - sm(.56, .72, p[1]); return p[1] > 1.0 ? pesiBusto(p) : [['bacino', b], ['lembo' + l, (1 - b) * (1 - g)], ['lembo2' + l, (1 - b) * g]]; }); M.cuoio(C.sedile, s > 0 ? 1.55 : 1.75);
    M.panno((i, j) => { const u = s > 0 ? i / nu : 1 - i / nu, v = 1 - j / nv, giu = (s > 0 ? .605 : .650) + .030 * sin(u * 5 + s) + (s < 0 ? .085 * sm(.55, 1, u) : .02 * u), y = mix(1.045, giu, v), a = mix(s > 0 ? -.10 : .02, 1.16, u), h = (s > 0 ? .021 : .014) + .012 * v + sm(.15, 1, v) * (.017 * sin(u * 7.5 + s * 2) + .011 * sin(v * 6 + s + u * 2)); const p = y > .99 ? busto(a, y, h, .3) : fianchi(a, y, h); return [s * p[0], p[1], p[2] - .042 * sm(.96, .64, y) * cos(a)]; }, nu, nv, (i, j) => [i * .040 + j * .070, i % nu === 0 ? 1 : j === 0 ? -.8 : 0]);
  }
  // tasca sulla falda sinistra, con dentro le bacchette da saldatura
  M.pesi(p => { const g = 1 - sm(.56, .72, p[1]); return [['lemboS', 1 - g], ['lembo2S', g]]; }); M.cuoio(C.cuoioChiaro, .7); const t = (a, y, h) => V.add(fianchi(a, y, h), [0, 0, -.042 * sm(.96, .64, y) * cos(a)]);
  M.panno((i, j) => { const u = i / 4, v = j / 2; return t(mix(.34, .86, u), mix(.735, .850, v) + .005 * sin(u * 5), .040 + (i % 4 && j ? .012 : .002)); }, 4, 2, (i, j) => [i * .022 + j * .05, i % 4 === 0 || j !== 1 ? 1 : 0]);
  for (let k = 0; k < 4; k++) { const a = .46 + k * .075, y = .925 + (k * 7 % 4) * .012; M.ferro(k % 2 ? .3 : .6, k % 2 ? [.34, .32, .29] : [.20, .16, .13]); M.tubo([t(a, .80, .046), t(a + (k - 1.5) * .02, y, .050 + k * .002)], .0028, 3); }
}
function cinture(M) {
  // cintura bassa, quella che regge le falde e gli attrezzi: pende da una parte
  const yB = a => .942 + .010 * sin(a) + .006 * cos(a * 2), giro = (f, n, w, sp, op = {}) => { const P = [], N = []; for (let k = 0; k <= n; k++) { const a = -k / n * GIRO; P.push(f(a)); N.push(V.n([sin(a) / .17, 0, cos(a) / .125])); } M.cinghia(P, N, w, sp, { chiusa: true, ...op }); };
  const sopra = a => .012 + .024 * sm(.30, .50, cos(a)); // davanti passa sopra il grembiule
  M.rigido('bacino'); M.cuoio(C.cinghia, .75); giro(a => fianchi(a, yB(a), sopra(a)), 22, .052, .007, { cucita: true });
  // fibbia: un anello di ferro grosso
  M.ferro(.4, [.30, .28, .25], .38); const c = fianchi(.05, yB(0), .048); M.con(c, null, 1, () => { const q = []; for (let k = 0; k <= 10; k++) { const a = k / 10 * GIRO; q.push([cos(a) * .033, sin(a) * .033, 0]); } M.tubo(q, .0055, 3, { aperto: true }); }); M.ferro(.7); for (let k = 0; k < 5; k++) { const a = .75 + k * 1.24; M.ribattino(fianchi(a, yB(a) + .013, sopra(a) + .007), [sin(a), 0, cos(a)], .0048); }
  // cintura alta: chiude il grembiule in vita
  M.pesi(pesiBusto); M.cuoio(C.cuoioChiaro, .7); giro(a => busto(a, 1.062 + .004 * sin(a * 2), .017 + .010 * sm(.30, .50, cos(a)), .2), 22, .036, .006, { sottile: true }); { const [p, n] = suGiacca(.050, 1.062, false, .034); M.fibbia(p, [1, 0, 0], n, .044, .036); }
  // imbracatura: due cinture di sicurezza, dal davanti, sopra le spalle, fino in fondo alla schiena
  for (const s of [1, -1]) { M.tela(C.nastro, .35); const P = [], N = [], agg = (x, y, d, h = .005) => { const [p, n] = suGiacca(x * s, y, d, h); P.push(p); N.push(n); };
    for (let k = 0; k <= 6; k++) agg(mix(.088, .112, k / 6), mix(1.075, 1.435, k / 6), false, .013 - .008 * sm(4, 6, k)); { const p = [s * .114, 1.4765, -.018]; P.push(p); N.push(V.n([s * .25, 1, 0])); } for (let k = 5; k >= 0; k--) agg(mix(.060, .112, k / 5), mix(1.075, 1.435, k / 5), true); M.cinghia(P, N, .044, .006, { sottile: true, cucita: true });
    const [p, n] = suGiacca(.095 * s, 1.180, false, .020); M.fibbia(p, [.05 * s, 1, 0], n, .050, .030); }
  // la cinghia di petto, con l'aggancio della sua auto: scatola nera e tasto rosso
  { M.tela(C.nastro, .35); const P = [], N = []; for (let k = 0; k <= 8; k++) { const [p, n] = suGiacca(mix(-.108, .108, k / 8), 1.262 + .008 * sin(k), false, .021); P.push(p); N.push(n); } M.cinghia(P, N, .040, .004, { sottile: true });
    const [c, n] = suGiacca(.034, 1.262, false, .028), X = V.n(V.x([0, 1, 0], n)), q = (x, y, z) => V.add(V.add(V.add(c, X, x), [0, 1, 0], y), n, z); M.gomma(.024, .55); trave(M, q(-.028, 0, 0), q(.028, 0, 0), .044, .018, n); M.mat([.150, .022, .014], .6, 0, 0, TIPO.GOMMA); trave(M, q(-.025, 0, .003), q(-.005, 0, .003), .030, .0165, n); M.ferro(.25, [.36, .34, .31], .35); trave(M, q(-.050, 0, -.001), q(-.026, 0, -.001), .032, .004, n); }
  // il manometro dell'ossigeno: gli basta abbassare gli occhi per sapere quanto ne resta
  { const [p, n] = suGiacca(-.066, 1.262, false, .026); M.ottone(C.ottone, .26, .20); M.tornio([[.0290, -.008], [.0290, .010], [.0265, .0125], [.0245, .008]], 14, p, n); M.quadrante(V.add(p, n, .0082), n, .0250, .55); }
}

// ==== falde ====
/** Dietro, strisce di telone da camion e di pelle di sedile: ci si siede sulla lamiera rovente e le scintille non arrivano alle gambe */
function falde(M) {
  const r = caso(38);
  /** a = posizione attorno ai fianchi (PI = dietro), w larghezza, L lunghezza, h distanza dal corpo, ap quanto si apre in basso, st quanto si stringe, tor quanto si torce */
  const striscia = (a, w, L, h, ap, tipo, col, us, st = .1, tor = 0) => {
    const fr = cos(a) > .12 ? 1 : 0, f0 = r() * 6, f1 = r() * 6, U = [-1, -.52, .52, 1], nu = 3, nv = L > .45 ? 7 : 5, C0 = fianchi(a, .955, h), n = V.n([sin(a) / .17, 0, cos(a) / .13]), t = V.n(V.x([0, 1, 0], n)), der = (r() - .5) * .07, tag = U.map(() => r()), pu = r() - .5;
    M.pesi(pesiFalda(fr)); if (tipo === 'tela') M.tela(col, us); else M.cuoio(col, us); const orlo = tipo === 'tela' ? -1 : r() < .6 ? 1 : -.8;
    M.panno((i, j) => { const v = 1 - j / nv, u = U[i], lar = w / 2 * (1 - st * v + .08 * sin(v * 9 + f1) * v), k = sm(0, .5, v);
      const y = .960 - v * L - (j === 0 ? (tag[i] - .4) * .07 + u * pu * .05 : 0) + .012 * sin(v * 7 + f0) * u * v, fuori = ap * Math.pow(v, 1.2) + k * (.016 * sin(v * 9 + f1) + u * (tor * v + .018 * sin(v * 6 + f0)) + .020 * u * u * sin(f0 + v * 3)) + .005 * rum(u * 2 + f0, v * 6), p = V.add(V.add(C0, t, u * lar + der * v * v), n, fuori); return [p[0], y, p[2]]; }, nu, nv, (i, j) => [(nv - j) / nv * L + i * w / 3, i === 0 || i === nu || j === 0 ? orlo : 0]);
  };
  // sotto: teli lunghi e strappati, di lunghezze diverse
  for (const [a, w, L, ap, sc, st] of [[1.92, .120, .47, .050, 1, .25], [2.36, .135, .58, .085, 0, .05], [3.30, .140, .57, .105, 0, .12], [3.82, .110, .42, .075, 0, .35], [4.22, .125, .55, .070, 1, .15]]) striscia(a, w, L, .004, ap, 'tela', V.per(sc ? C.telaScura : C.tela, .8 + r() * .35), .5 + r() * .4, st, (r() - .5) * .10);
  // sopra: strisce di cuoio, strette e larghe, con dei vuoti in mezzo; e una di tendina
  for (const [a, w, L, ap, c, st, tor] of [[1.66, .060, .34, .055, C.cinghia, 0, .03], [2.12, .085, .52, .105, C.giacca, .2, -.05], [3.52, .050, .55, .150, C.giacca, .1, -.06], [4.58, .078, .46, .060, C.giacca, .25, .05]]) striscia(a, w, L, .012, ap, 'cuoio', c, .55 + r() * .4, st, tor);
  for (const [a, w, L, ap, c, st, tor] of [[3.22, .062, .44, .130, C.cuoioChiaro, .2, -.03]]) striscia(a, w, L, .009, ap, 'cuoio', c, .7, st, tor);
  striscia(3.98, .092, .59, .013, .125, 'tela', C.tendina, .5, .15, .05);
  // il paraspruzzi di un camion: gomma spessa, con il suo listello di ferro in fondo. Ci si inginocchia, ci si siede. Al volante lo stacca
  { const a = 2.74, w = .150, L = .50, n = V.n([sin(a) / .17, 0, cos(a) / .13]), t = V.n(V.x([0, 1, 0], n)), C0 = fianchi(a, .955, .020), P = (u, v, h) => { const p = V.add(V.add(C0, t, u * w / 2), n, .125 * Math.pow(v, 1.1) + .010 * sin(v * 7) + .012 * u * sin(v * 5 + 1) + h); return [p[0], .958 - v * L * (1 + .05 * u) + .004 * u - (v > .99 && u < -.4 ? -.045 : 0), p[2]]; }, f = (u, v, h) => P(u * 2 - 1, 1 - v, h);
    M.zaino = 1; M.pesi(pesiFalda(0)); M.gomma(.046, .9); M.lastra(f, 3, 7, .0045); M.ferro(.55, [.15, .14, .125]); for (const [v0, v1] of [[.075, .125], [.935, .985]]) M.lastra((u, v, h) => f(mix(.04, .96, u), mix(v0, v1, v), h + .0045), 3, 1, .003); for (const [u, v] of [[.12, .10], [.88, .10]]) M.dado(f(u, v, .0075), n, .0052); M.zaino = 0; }
}

// ==== schiena: ossigeno e acetilene ====
const pesiZaino = () => [['petto', .82], ['vita', .18]];
/** Un punto della bombola con base b e asse A: a = angolo (0 davanti, PI dietro), r = raggio, h = quota lungo l'asse */
const sullaBombola = (b, A) => { const R = V.n(V.x(A, [0, 0, 1])), F = V.x(R, A); return (a, r, h) => V.add(V.add(V.add(b, A, h), R, sin(a) * r), F, cos(a) * r); };
const OSSIGENO = { b: [.078, 1.070, -.228], A: V.n([.055, 1, -.030]), r: .061 }, ACETILENE = { b: [-.066, 1.070, -.238], A: V.n([-.035, 1, -.015]), r: .076 };
/** Lamiera di bombola: PR = [[raggio, quota, colore], ...], bot = botte [angolo, quota, quanto, larghezza] */
function fustoBombola(M, { b, A }, PR, bot, rug) {
  const q = sullaBombola(b, A), n = 14, f = (a, r, h) => { for (const [a0, h0, k, w] of bot) { const d = Math.atan2(sin(a - a0), cos(a - a0)); r -= k * Math.exp(-((d / .42) ** 2) - (((h - h0) / w) ** 2)); } return q(a, r, h); };
  M.vernice(PR[0][2], rug, .58); M.griglia((i, j) => f(i / n * GIRO, PR[j][0], PR[j][1]), n, PR.length - 1, { chiusa: true, colore: (i, j) => PR[j][2] }); return f;
}
/** Valvola d'ottone con il volantino, e davanti il riduttore con il suo manometro. Restituisce il centro del riduttore */
function valvola(M, { b, A }, h, verso, r, quanto, rv) {
  const p = V.add(b, A, h), D = V.n(verso), c = V.add(V.add(p, A, .024), D, .050);
  M.ottone(C.ottone, .36, .45); M.tornio([[.0165, -.004], [.0165, .006], [.0118, .008], [.0118, .040], [.0050, .056]], 6, p, A);
  M.ferro(.35, [.17, .155, .14], .45); M.tornio([[rv - .008, .0525], [rv + .002, .0515], [rv + .002, .0600], [rv - .008, .0590], [1e-5, .0570]], 9, p, A);
  M.ottone(C.ottone, .32, .30); M.tubo([V.add(p, A, .024), c], .0085, 6, { aperto: true }); M.tornio([[1e-5, -.028], [.0205, -.025], [.0215, .000], [.0130, .006]], 8, c, D);
  M.tornio([[.0125, .010], [.0135, .036], [1e-5, .038]], 6, V.add(c, D, -.010), V.n([.9 * sign(b[0]), -.35, 0]));
  M.ottone(V.per(C.ottone, 1.1), .24, .10); M.tornio([[r * .80, .004], [r, .006], [r, .0215], [r * .86, .0175]], 12, c, D); M.quadrante(V.add(c, D, .0178), D, r * .88, quanto);
  return c;
}
function schiena(M) {
  M.pesi(pesiZaino);
  // il telaio dello schienale di un sedile: un tubo solo, piegato, che segue la schiena
  M.ferro(.62, [.115, .105, .095], .5); M.tubo(morbida([[.112, 1.062, -.150], [.112, 1.240, -.176], [.104, 1.400, -.172], [.060, 1.446, -.166], [-.060, 1.446, -.166], [-.104, 1.400, -.172], [-.112, 1.240, -.176], [-.112, 1.062, -.150]], 1), .0085, 5);
  // il fondo di una tanica tagliata con la fiamma: ci stanno in piedi le due bombole
  const TN = 14, tan = (a, y, h = 0) => [.004 + pot(sin(a), .38) * (.152 + h), y, -.240 + pot(cos(a), .38) * (.084 + h)]; M.vernice(C.rosso, .60, .6);
  M.lastra((u, v, h) => tan(u * GIRO, mix(1.052, 1.128 + .013 * rum(u * 9, 3) + (abs(u - .56) < .05 ? -.022 : 0), v), h), TN, 1, .003); M.poli(Array.from({ length: TN }, (_, k) => tan(k / TN * GIRO, 1.054)), [0, -1, 0]);
  M.ferro(.5, [.13, .12, .11]); for (const [a, y0, a1, y1] of [[2.72, 1.066, 3.62, 1.112], [2.72, 1.112, 3.62, 1.066]]) M.tubo([tan(a, y0, .003), tan((a + a1) / 2, (y0 + y1) / 2, .003), tan(a1, y1, .003)], .0040, 3);
  // ossigeno: lunga e stretta, grigia, con la spalla che era bianca. Acetilene: corta e grassa, rosso mattone. Le botte sono di quando le ha tirate fuori
  const gr = [.100, .112, .104], cr = V.per(C.crema, .75), ro = [.140, .036, .023], fe = [.085, .066, .052];
  fustoBombola(M, OSSIGENO, [[.058, 0, gr], [.061, .012, gr], [.061, .075, gr], [.061, .150, gr], [.061, .190, gr], [.061, .285, gr], [.061, .340, gr], [.0612, .342, cr], [.0600, .372, cr], [.0520, .404, cr], [.0360, .430, cr], [.0195, .442, fe], [.0190, .462, fe]], [[3.75, .150, .013, .045], [2.35, .285, .010, .035]], .40);
  const fa = fustoBombola(M, ACETILENE, [[.070, 0, ro], [.076, .014, ro], [.076, .060, ro], [.076, .130, ro], [.076, .165, ro], [.076, .232, ro], [.0715, .262, ro], [.0560, .288, ro], [.0220, .308, fe], [.0215, .326, fe]], [[2.75, .165, .015, .040], [3.95, .080, .011, .040]], .40);
  // le tacche: una per ogni relitto aperto
  M.vernice(C.crema, .42, .7); const tac = (a0, h0, a1, h1) => { const w = .045; M.griglia((i, j) => { const t = i / 2, s = (j - .5) * w; return fa(mix(a0, a1, t) + s, .0775, mix(h0, h1, t)); }, 2, 1, { gira: h1 > h0 }); }; for (let k = 0; k < 4; k++) tac(3.30 + k * .15, .128 + (k % 2) * .004, 3.31 + k * .15, .186 + (k * 3 % 4) * .003); tac(3.20, .140, 3.86, .176);
  const RO = valvola(M, OSSIGENO, .460, [.10, .22, -1], .036, .62, .027), RA = valvola(M, ACETILENE, .324, [-.12, .26, -1], .032, .27, .024);
  // due cinghie da camion stringono le bombole al telaio
  const giro = (y, n) => { const P = [], N = []; for (let k = 0; k <= n; k++) { const a = -k / n * GIRO, d = [sin(a), 0, cos(a)], Q = [OSSIGENO, ACETILENE].map(({ b, A, r }) => V.add(V.add(b, A, (y - b[1]) / A[1]), d, r + .002)); P.push(V.p(Q[0], d) > V.p(Q[1], d) ? Q[0] : Q[1]); N.push(d); } return [P, N]; };
  for (const [y, x] of [[1.172, .030], [1.268, -.036]]) { M.tela([.060, .049, .035], .6); const [P, N] = giro(y, 14); M.cinghia(P, N, .030, .004, { chiusa: true, sottile: true }); const t = (x + .066) / .16, z = mix(-.318, -.297, t); M.fibbia([x, y, z - .004], [1, 0, .13], [.13, 0, -1], .038, .034); }
  tubiGas(M, RO, RA); coperta(M);
}
/** I tubi di gomma: due scendono al cannello, uno passa sopra la spalla fino al manometro sul petto, uno sottile porta l'acetilene alla lampada del casco */
function tubiGas(M, RO, RA) {
  const giu = p => { const t = sm(1.10, .97, p[1]); return [['petto', .82 * (1 - t)], ['vita', .18 * (1 - t)], ['bacino', t * .75], ['faldaD', t * .25]]; };
  M.pesi(giu); M.mat([.026, .034, .030], .7, 0, 0, TIPO.GOMMA); M.tubo(morbida([V.add(RO, [-.006, -.018, .004]), V.add(RO, [-.016, -.060, -.018]), [.046, 1.375, -.324], [.012, 1.250, -.332], [-.004, 1.110, -.342], [-.066, 1.010, -.326], [-.150, .940, -.255], [-.206, .936, -.165], [-.226, .985, -.112], [-.2275, .990, -.090], [-.2265, .964, -.078]], 2), .0088, 5);
  M.mat([.085, .030, .020], .7, 0, 0, TIPO.GOMMA); M.tubo(morbida([V.add(RA, [-.004, -.018, .004]), V.add(RA, [-.020, -.060, -.024]), [-.118, 1.230, -.336], [-.122, 1.105, -.344], [-.146, 1.000, -.318], [-.194, .926, -.230], [-.224, .925, -.152], [-.216, .975, -.112], [-.2125, .980, -.088], [-.2125, .964, -.078]], 2), .0088, 5);
  M.cuoio(C.cinghia, .5); for (const [p, n] of [[[-.108, .983, -.300], [-.3, -.3, -1]], [[-.204, .932, -.196], [-1, 0, -.6]]]) { const u = V.n([n[2], 0, -n[0]]); trave(M, V.add(p, u, -.016), V.add(p, u, .016), .030, .026, V.n(n)); }
  // sopra la spalla sinistra, fino al petto
  M.pesi(p => { const l = sm(.10, .19, abs(p[0])) * sm(1.38, 1.47, p[1]) * .35, q = p[0] > 0 ? 'S' : 'D'; return [['petto', 1 - l], ['spalla' + q, l]]; });
  M.gomma(.028, .6); M.tubo(morbida([V.add(RO, [.020, -.006, .010]), [.156, 1.535, -.248], [.166, 1.500, -.180], [.158, 1.508, -.110], [.134, 1.512, -.040], [.126, 1.482, .062], [.070, 1.380, .132], [-.030, 1.318, .150], suGiacca(-.056, 1.286, false, .030)[0]], 2), .0072, 4);
  // alla lampada: gira largo dietro la nuca, così la testa può voltarsi, e corre accanto alla giunta del casco
  M.pesi(p => { const t = sm(1.47, 1.615, p[1]); return [['testa', t], ['petto', (1 - t) * .92], ['vita', (1 - t) * .08]]; });
  const cresta = t => { const d = t > PI / 2, p = casco(d ? PI : 0, d ? PI - t : t, .0155); return [p[0] - .031, p[1] - .004, p[2]]; }; M.ottone(C.rame, .45, .75); M.tubo([V.add(ACETILENE.b, ACETILENE.A, .350), [-.058, 1.462, -.236], [-.040, 1.510, -.222], [-.028, 1.560, -.188], [-.029, 1.620, -.166], cresta(PI - .15), cresta(PI - .55), cresta(PI - 1), cresta(PI / 2), cresta(1.1), cresta(.72), [-.010, 1.772, .130], [.004, 1.774, .138]], .0040, 4);
  M.rigido('testa'); M.ferro(.5, [.14, .13, .115]); for (const t of [PI - .55, 1.35]) { const p = cresta(t), q = cresta(t + .05), u = V.n(V.sub(q, p)); trave(M, V.add(p, u, -.007), V.add(p, u, .007), .017, .0095, V.n(V.sub(p, [p[0], CY, .006]))); }
}
/** Un telo ignifugo arrotolato sotto le bombole: di giorno ripara dalle scintille quello che non deve bruciare, di notte ci dorme */
function coperta(M) {
  M.pesi(() => [['petto', .12], ['vita', .58], ['bacino', .30]]); M.tela(C.tela, .7); const rx = [-.187, -.182, -.12, -.06, 0, .06, .12, .174, .179], rr = [.042, .047, .048, .042, .049, .042, .048, .047, .042], q = (i, j) => { const a = i / 9 * GIRO, x = rx[j], R = rr[j] * (1 + .05 * sin(a * 3 + x * 30)) + (i === 7 ? .006 : 0); return [x, 1.004 + cos(a) * R, -.182 + sin(a) * R]; };
  M.panno(q, 9, 8, (i, j) => [i * .02, 0], { chiusa: true });
  // alle estremità si contano i giri: una chiocciola chiara sul buio delle pieghe
  for (const [x, s] of [[.176, 1], [-.184, -1]]) { M.tela(C.telaScura, .2); M.poli(Array.from({ length: 10 }, (_, k) => [x, 1.004 + cos(k / 10 * GIRO) * .044, -.182 + sin(k / 10 * GIRO) * .044]), [s, 0, 0]); M.tela(C.tela, .5); const c = k => { const a = k / 7 * GIRO, R = .041 - .0022 * k; return [a, R]; }; M.griglia((k, j) => { const [a, R] = c(k), w = R - (j ? .0065 : 0); return [x + s * .003, 1.004 + cos(a) * w, -.182 + sin(a) * w]; }, 15, 1, { gira: s < 0 }); }
  for (const x of [-.06, .06]) { M.cuoio(C.cuoioChiaro, .7); const P = [], N = []; for (let j = 0; j <= 8; j++) { const a = -j / 8 * GIRO, d = [0, cos(a), sin(a)]; P.push([x, 1.004 + d[1] * .0515, -.182 + d[2] * .0515]); N.push(d); } M.cinghia(P, N, .024, .004, { chiusa: true, sottile: true }); }
}

// ==== al fianco ====
/** Il cannello da taglio: corpo d'ottone con i due rubinetti, tre tubi fino alla testa, la leva dell'ossigeno e la punta di rame annerita. Appeso a destra con la testa voltata indietro */
function cannello(M) {
  M.pesi(() => [['bacino', .75], ['faldaD', .25]]); const Q = (x, y, z) => [-.220 + x, y, -.078 + z];
  M.ottone(C.ottone, .34, .42); for (const s of [1, -1]) { M.tornio([[.0125, -.018], [.0125, -.007], [.0095, -.006], [.0095, .014]], 6, Q(s * .0070, .946, 0), [0, 1, 0]); }
  M.tornio([[.0130, -.010], [.0190, -.006], [.0190, .010], [.0130, .014]], 7, Q(0, .915, .001), [0, 1, 0]);
  // rubinetti: uno di qua e uno di là
  for (const s of [1, -1]) { M.ottone(C.ottone, .30, .25); M.tubo([Q(s * .012, .916, .001), Q(s * .030, .916, .001)], .0045, 5, { aperto: true }); M.ottone(s > 0 ? C.ottone : C.rame, .30, .35); M.griglia((i, j) => { const a = i / 8 * GIRO, r = [1e-5, .0135, .0135, 1e-5][j] * (i % 2 ? .86 : 1); return Q(s * [.028, .028, .038, .038][j], .916 + (s > 0 ? cos(a) : sin(a)) * r, .001 + (s > 0 ? sin(a) : cos(a)) * r); }, 8, 3, { chiusa: true }); }
  // impugnatura fasciata di cuoio
  M.cuoio(C.cuoioChiaro, .9); M.loft([.908, .875, .840, .800].map(y => Q(0, y, .001)), [0, 0, 1], (a, t, m, j) => .0172 + .0014 * sin(m * 420 + a) + (j === 3 ? -.003 : 0), 7);
  M.ferro(.35, [.20, .185, .165], .4); M.tubo([Q(0, .905, -.019), Q(0, .896, -.036), Q(0, .820, -.034), Q(0, .790, -.017)], .0046, 4);
  // tre tubi: quello di dietro porta l'ossigeno che taglia
  M.ottone(C.rame, .38, .55); const T3 = [[.0085, .006], [-.0085, .006], [0, -.009]]; for (const [x, z] of T3) M.tubo([Q(x, .802, .001 + z), Q(x * .8, .735, z), Q(x * .7 - .001, .690, z - .002), Q(x * .5 - .003, .672, z * .5 - .010)], .0050, 4, { aperto: true });
  M.ottone(C.ottone, .32, .4); M.tornio([[.013, -.005], [.0170, .000], [.013, .007]], 7, Q(0, .800, .001), [0, 1, 0]);
  const o = Q(-.004, .667, -.014), d = V.n([-.24, -.42, -1]); M.tornio([[1e-5, -.017], [.0160, -.014], [.0165, .014], [.0130, .018]], 8, o, d); M.ottone(C.rame, .34, .35); M.tornio([[.0125, .016], [.0115, .038], [.0080, .062]], 8, o, d); M.ottone(C.rame, .6, 1); M.tornio([[.0080, .060], [.0058, .076], [1e-5, .0755]], 8, o, d);
  // passante di cuoio che lo regge alla cintura
  M.cuoio(C.cinghia, .7); const P = [], N = []; for (let k = 0; k <= 7; k++) { const a = -k / 7 * GIRO, n = [sin(a), 0, cos(a)]; P.push(V.add(Q(0, .874, .001), n, .0205)); N.push(n); } M.cinghia(P, N, .028, .003, { chiusa: true, sottile: true }); M.cinghia([Q(.036, .966, .016), Q(.026, .930, .012), Q(.020, .874, .006)], [[-1, .2, 0], [-1, .1, 0], [-1, 0, 0]], .030, .003, { sottile: true });
}
function attrezziAppesi(M) {
  // lo straccio rosso infilato nella cintura, davanti a destra, come fanno tutti i meccanici
  { const a = 5.46, n = V.n([sin(a) / .17, 0, cos(a) / .125]), t = V.n(V.x([0, 1, 0], n)), o = fianchi(a, .955, .042); M.pesi(pesiFalda(1)); M.tela([.165, .030, .018], .8); M.panno((i, j) => { const u = i / 4 * 2 - 1, v = 1 - j / 4, p = V.add(V.add(o, t, u * mix(.022, .046, sm(0, .7, v)) + .012 * v), n, .006 + .010 * v + (i % 2 ? .010 : -.004) * sm(0, .25, v)); return [p[0], .972 - v * (.215 + .035 * u + (i % 2 ? .02 : 0)), p[2]]; }, 4, 4, (i, j) => [i * .022 + (4 - j) * .05, i % 4 === 0 || j === 0 ? -1 : 0]); }
  // chiave inglese al fianco sinistro: la catena la tiene, perché quello che cade nella sabbia non si ritrova più
  M.pesi(() => [['bacino', .55], ['faldaS', .45]]); M.ferro(.45, [.27, .25, .23], .36); const c = fianchi(1.98, .775, .060), K = [[-.008, -.075], [.008, -.075], [.010, .055], [.022, .070], [.024, .095], [.012, .106], [.010, .086], [-.006, .080], [-.012, .098], [-.022, .088], [-.021, .068], [-.009, .055]];
  M.piastra(K.map(([x, y]) => [x * 1.15, -y * 1.15]), .008, c, [-.30, .03, -1], [0, 1, .05], { smusso: .002 }); M.ferro(.42, [.27, .25, .23], .40); M.catenella([fianchi(1.86, .925, .030), fianchi(1.93, .895, .048), V.add(c, [.002, .080, 0])], .0034, .036);
  // borsello di cuoio sul fianco sinistro, un po' avanti
  M.pesi(() => [['bacino', .7], ['lemboS', .3]]); M.cuoio(C.cuoioChiaro, .8); M.con(fianchi(1.34, .872, .046), p => { const a = 1.34; return [p[0] * cos(a) + p[2] * sin(a), p[1], -p[0] * sin(a) + p[2] * cos(a)]; }, 1, () => {
    M.panno((i, j) => { const a = i / 10 * GIRO, y = [-.058, -.054, -.020, .035, .052][j], k = [.3, .88, 1.05, .97, .5][j]; return [pot(sin(a), .5) * .046 * k, y, pot(cos(a), .55) * .024 * k]; }, 10, 4, () => [0, 0], { chiusa: true }); M.cuoio(C.giacca, .8); M.panno((i, j) => { const x = (i / 4 * 2 - 1) * .049, v = j / 4; return [x * (1 - .12 * (1 - v)), mix(-.012, .056, v) - .010 * (1 - abs(i / 2 - 1)) * (1 - v), v > .9 ? -.018 : .029 - .004 * v]; }, 4, 4, (i, j) => [i * .024 + j * .02, i % 4 === 0 || j === 0 ? 1 : 0]); M.ferro(.4, [.36, .30, .18]); M.ribattino([0, -.010, .029], [0, 0, 1], .006); });
}
/** Quello che al volante si toglie: bucherebbe lo schienale */
const ZAINO = [schiena, cannello];
/** Tutto il personaggio: { p, n, c, m, i, o, w, z }. conta(nome, triangoli) serve solo a chi lo sta modellando */
export function corpo(conta) {
  const M = new Sarto();
  for (const f of [calzoni, stivali, parastinchi, giacca, collare, sciarpa, guscio, maschera, piastre, lampada, spallacci, guanti, grembiule, cinture, falde, schiena, cannello, attrezziAppesi]) { const k = M.i.length; M.zaino = ZAINO.includes(f) ? 1 : 0; f(M); if (conta) conta(f.name, (M.i.length - k) / 3); }
  return M.fine();
}
