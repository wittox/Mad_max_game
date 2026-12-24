// POLVERE. Gira il deserto, cerca mezzi fermi da quarant'anni e li rimette in moto. Quello che ha addosso viene dai relitti, e serve tutto a qualcosa:
//   - in testa un casco a scodella da motociclista, di lamiera: la vernice è quasi andata, la botta è ricucita con il fil di ferro, la striscia è data a mano con il catrame. Sotto, paraorecchie e paranuca di cuoio;
//   - sulla fronte una lampada ad acetilene da minatore, d'ottone: la fiammella è l'unica luce che ha, e l'accende solo di notte, quando va a piedi;
//   - occhiali da saldatore con le lenti affumicate; davanti alla destra l'oculare di un cannocchiale, su una cerniera: i relitti si cercano da lontano, i getti di un carburatore si guardano da vicino;
//   - al polso sinistro, su un bracciale di cuoio, l'altimetro dell'aereo caduto nel sale, la bussola di una barca e una mappa piegata sotto un pezzo di plastica. Sono strumenti veri: segnano la quota e il nord della mappa del garage;
//   - lo spolverino è rattoppato con il telone di un camion e con le strisce di un giubbotto da cantiere, così sporche che non brillano più;
//   - sulla spalla sinistra e sul ginocchio destro due pezzi di copertone allacciati con il cuoio; la tracolla è una cintura di sicurezza, con le candele di scorta;
//   - sullo zaino la tanica dell'acqua e la leva per le gomme, sotto la coperta; alla cintura una fune, le chiavi inglesi, la borraccia e le tasche.
// Quasi un colore solo, quello del deserto: la sciarpa rossa è l'unico accento, e l'ottone l'unica cosa lucida.
// Metri, posa di costruzione (vedi scheletro.js). Angoli attorno al corpo: 0 = davanti, 90 = la sua sinistra, 180 = dietro.
// I 4 numeri di ogni vertice, letti da polvere_materiale.js: [ruvidità, A, B, tipo].
//   stoffa: A = metri dall'orlo o dalla cucitura più vicina (sotto zero: bordo sfilacciato), B = metri lungo la cucitura (servono per i punti); lana e bende con A da 1 in su: stoffa avvolta, una piega ogni settimo
//   cuoio e cinture di sicurezza: A = da un bordo all'altro della striscia (0..1), B = metri lungo la striscia        ferro: A = metallo, B = ruggine, come sui mezzi
//   smalto (vernice su lamiera): A = 1 sugli spigoli, dove si consuma prima, B = 1 solo sul casco        fascia: A = metri dal centro della striscia, B = metri lungo la striscia        gomma con A = 2: fune ritorta, B conta i giri
//   quadro: al posto della ruvidità che cos'è (vedi quadro()); il colore dice in che punto del quadro siamo
import { Pelle } from './pelle.js';
import { V, lim, mix, sm, curvaPunti, morbida, ruota } from '../attrezzi.js';
import { ritaglio } from '../grandi.js';
import { rum, caso } from '../rumore.js';

export const TELA = 0, FERRO = .25, CUOIO = .5, LENTE = .75, LANA = 1, SMALTO = 1.25, GOMMA = 1.5, QUADRO = 1.75, FASCIA = 2, CINTURA = 2.25;
const C = { // colori: terra, cuoio, tela, polvere. Un accento solo, la sciarpa
  tela: [.060, .048, .033], fodera: [.048, .039, .029], calzoni: [.058, .052, .041], maglia: [.145, .124, .090], ghette: [.088, .074, .051], zaino: [.082, .073, .048],
  sciarpa: [.142, .034, .025], cuoio: [.056, .034, .020], casco: [.150, .122, .080], stivale: [.036, .025, .018], guanto: [.082, .052, .032], coperta: [.078, .069, .055], ocra: [.165, .115, .060], panna: [.200, .168, .115],
  telone: [.140, .120, .078], fascia: [.150, .084, .043], nero: [.028, .026, .023], cintura: [.048, .044, .038], tanica: [.058, .055, .038], benda: [.185, .160, .117], corda: [.160, .127, .084],
};
const SABBIA = [.262, .212, .150];
/** Come si dipinge un modellino: polvere chiara sulle creste, olio nei solchi. k: quanto sporge la piega, da -1 a 1 */
const secco = (col, k) => k > 0 ? V.mix(col, SABBIA, Math.min(.55, k)) : V.per(col, Math.max(.42, 1 + k * 1.25));
const G = Math.PI / 180, DUE = Math.PI * 2, segno = x => x < 0 ? -1 : 1, camp = (x, c, l) => Math.exp(-((x - c) / l) * ((x - c) / l));
/** Rumore morbido attorno al corpo: si richiude da solo dopo un giro. */
const giro = (a, y, k, seme) => rum(Math.cos(a) * k + seme, Math.sin(a) * k + y);

// ------------------------------------------------------------------ attrezzi da sarto
const tela = (M, col, ruv = .86) => M.mat(col, ruv, .2, 0, TELA), lana = (M, col) => M.mat(col, .95, .08, 0, LANA), cuoio = (M, col = C.cuoio, ruv = .52) => M.mat(col, ruv, .5, 0, CUOIO), ferro = (M, rug = .5, col = [.21, .20, .185], ruv = .42) => M.mat(col, ruv, .85, rug, FERRO), ottone = M => M.mat([.235, .158, .072], .42, .88, .42, FERRO), gomma = (M, k = .032) => M.mat([k, k * .96, k * .90], .82, 0, 0, GOMMA), gommaCol = (M, col) => M.mat(col, .6, 0, 0, GOMMA);
const smalto = (M, col, ruv = .42, spigolo = .3) => M.mat(col, ruv, spigolo, 0, SMALTO), cintura = (M, col = C.cintura) => M.mat(col, .6, .5, 0, CINTURA);
/** Superfici disegnate dal materiale. quale: 0 fiammella, 1 parabola della lampada, 2 altimetro, 3 bussola, 4 mappa. Il colore di ogni vertice va dato con op.col: è il punto del quadro, da 0 a 1 (o da -1 a 1 per quelli tondi) */
const quadro = (M, quale) => M.mat([0, 0, 0], quale, 0, 0, QUADRO), benda = M => M.mat(C.benda, .95, .08, 0, LANA);
/** Un foglio a griglia. f(i, j) -> punto; op.fuori(p) = verso che deve guardare; op.m(i, j, p) -> [A, B]; op.col(i, j, p) -> colore; op.n: vedi griglia */
function foglio(M, f, ni, nj, op = {}) {
  const P = []; for (let i = 0; i <= ni; i++) { P.push([]); for (let j = 0; j <= nj; j++) P[i].push(f(i, j)); }
  const a = ni >> 1, b = nj >> 1, n = V.x(V.sub(P[Math.min(ni, a + 1)][b], P[Math.max(0, a - 1)][b]), V.sub(P[a][Math.min(nj, b + 1)], P[a][Math.max(0, b - 1)])), gira = V.p(n, op.fuori(P[a][b])) < 0, mm = M.mm;
  M.griglia((i, j) => P[i][j], ni, nj, { chiusa: op.chiusa, gira, colore: (i, j) => { if (op.m) { const [A, B] = op.m(i, j, P[i][j]); M.mm = [mm[0], A, B, mm[3]]; } return op.col ? op.col(i, j, P[i][j]) : M.col; } }); M.mm = mm;
}
/** Un condotto (manica, gamba, rotolo): tappe = [[x, y, z, larghezza, profondità], ...]; op.piega(angolo, t, s) = quanto sporge in più, in metri; s = metri dall'inizio; op.col(angolo, t, p, piega) -> colore */
function condotto(M, tappe, ni, nj, op = {}) {
  const T = tappe.map((q, k) => [k, q]), v = (c, t) => curvaPunti(T.map(([k, q]) => [k, q[c]]), t * (tappe.length - 1)), centro = t => [v(0, t), v(1, t), v(2, t)], A = []; let s = 0, prima = null; const dav = op.davanti || [0, 0, 1];
  for (let j = 0; j <= nj; j++) { const t = op.passo ? op.passo(j / nj) : j / nj, c = centro(t), d = V.n(V.sub(centro(Math.min(1, t + .02)), centro(Math.max(0, t - .02)))), u = V.n(V.x(dav, d)), w = V.x(d, u); if (prima) s += V.l(V.sub(c, prima)); prima = c; A.push({ c, u, w, a: v(3, t), b: v(4, t), t, s }); }
  const f = (i, j) => { const g = i / ni * DUE, q = A[j], k = op.piega ? op.piega(g, q.t, q.s) : 0, x = Math.sin(g), z = Math.cos(g); return V.add(V.add(q.c, q.u, x * (q.a + k)), q.w, z * (q.b + k)); };
  foglio(M, f, ni, nj, { chiusa: true, fuori: p => V.sub(p, A[nj >> 1].c), m: op.m && ((i, j) => op.m(i / ni * DUE, A[j].s, A[nj].s, i, j)), col: op.col && ((i, j, p) => op.col(i / ni * DUE, A[j].t, p, op.piega ? op.piega(i / ni * DUE, A[j].t, A[j].s) : 0)) }); return A;
}
/** Una striscia con il suo spessore (cinghie, bordi): N(k, p) = verso di fuori. op.chiusa per gli anelli, op.stringe(t) per la larghezza, op.profilo per una sezione diversa: [[di lato, in fuori, A], ...], op.fisso: tiene A e B del materiale (ferro) */
function striscia(M, pt, N, larga, sp = .004, op = {}) {
  const n = pt.length - (op.chiusa ? 0 : 1), S = op.profilo || [[-1, 0, 0], [-.88, 1, .06], [.88, 1, .94], [1, 0, 1]], g = k => op.chiusa ? pt[(k + pt.length) % pt.length] : pt[lim(k, 0, pt.length - 1)], L = [0]; for (let k = 1; k <= n; k++) L.push(L[k - 1] + V.l(V.sub(g(k), g(k - 1))));
  const nn = k => V.n(N(op.chiusa ? (k + pt.length) % pt.length : k, g(k)));
  foglio(M, (i, j) => { const t = V.n(V.sub(g(i + 1), g(i - 1))), u = nn(i), l = V.n(V.x(t, u)), w = larga / 2 * (op.stringe ? op.stringe(i / n) : 1); return V.add(V.add(g(i), l, S[j][0] * w), u, S[j][1] * sp); }, n, S.length - 1, { chiusa: op.chiusa, fuori: () => nn(n >> 1), m: op.fisso ? null : (i, j) => [op.liscia ? .5 : S[j][2], L[i]] });
}
/** Fibbia: p = centro, N = fuori, T = lungo la cinghia, w = larghezza della cinghia */
function fibbia(M, p, N, T, w, met = ferro) {
  N = V.n(N); T = V.n(V.sub(T, V.per(N, V.p(T, N)))); const L = V.x(N, T), h = w * .62, a = w * .62, q = (u, v, k = .005) => V.add(V.add(V.add(p, L, u), T, v), N, k), e = [M.col, M.mm]; met(M, .35);
  const c = [[-a, -h], [a, -h], [a, h], [-a, h]], g = .0034 + w * .015; // un telaio con i bordi smussati e la sua linguetta
  for (let k = 0; k < 4; k++) { const e = c[k], f = c[(k + 1) % 4], z = 1 - g / a, y = 1 - g / h; foglio(M, (i, j) => { const [u, v] = i ? f : e; return j ? q(u * z, v * y, .0070) : q(u * 1.10, v * 1.10, .0015); }, 1, 1, { fuori: () => N }); }
  foglio(M, (i, j) => q((i - .5) * .0045, j ? h * 1.08 : -h, j ? .0095 : .0065), 1, 1, { fuori: () => N }); [M.col, M.mm] = e;
}
/** Borchia: come un bullone, ma con pochi triangoli */
const borchia = (M, p, n, r = .006) => M.tornio([[r, 0], [r * .78, r * .72], [.0002, r]], 5, p, V.n(n));
/** Scatoletta senza fondo (10 triangoli): c = centro della base, U e W = i due lati, N = verso di fuori; u e w mezze misure, h altezza, k quanto si stringe in cima */
const dadino = (M, c, U, W, N, u, w, h, k = .88) => { const q = (x, y, z) => V.add(V.add(V.add(c, U, x * u), W, y * w), N, z), S = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; M.poli(S.map(([x, y]) => q(x * k, y * k, h)), N); for (let i = 0; i < 4; i++) { const [a, b] = S[i], [e, f] = S[(i + 1) % 4]; M.poli([q(a, b, 0), q(e, f, 0), q(e * k, f * k, h), q(a * k, b * k, h)], V.add(V.add(V.per(U, a + e), W, b + f), N, .2)); } };
/** Quadrante tondo (o parabola): P = [[raggio, distanza da c lungo d], ...] dal bordo al centro. In alto sta "su" */
const tondo = (M, c, d, P, n, su = [0, 1, 0]) => { const v = V.n(V.sub(su, V.per(d, V.p(su, d)))), u = V.x(v, d), R = P[0][0]; foglio(M, (i, j) => { const a = i / n * DUE, [r, h] = P[j]; return V.add(V.add(V.add(c, u, Math.sin(a) * r), v, Math.cos(a) * r), d, h); }, n, P.length - 1, { chiusa: true, fuori: () => d, col: (i, j) => { const a = i / n * DUE, r = P[j][0] / R; return [Math.sin(a) * r, Math.cos(a) * r, 0]; } }); };
/** Fune ritorta lungo i punti: B conta i giri, i capi attorcigliati li disegna il materiale */
const fune = (M, pt, r, lati = 5) => { const b = M.m.length / 4; M.mat(C.corda, .95, 2, 0, GOMMA); M.tubo(pt, r, lati, { aperto: true }); let s = 0; pt.forEach((p, i) => { if (i) s += V.l(V.sub(p, pt[i - 1])); for (let k = 0; k <= lati; k++) M.m[(b + i * (lati + 1) + k) * 4 + 2] = s / (r * 7) + k / lati; }); };
/** Tasselli di copertone sopra una superficie P(g, z, h): g lungo la ruota, z da un fianco all'altro, h quanto sporge; fuori(p) = verso di fuori. L = [[g0, g1, z0, z1, sbieco], ...] */
const tasselli = (M, P, fuori, L, h = .0095) => { for (const [g0, g1, z0, z1, sk] of L) { const b = [[g0, z0], [g1, z0], [g1, z1], [g0, z1]].map(([g, z]) => [g + sk * Math.abs(z), z]), T = b.map(([g, z]) => P(mix(g, (g0 + g1) / 2 + sk * Math.abs((z0 + z1) / 2), .10), mix(z, (z0 + z1) / 2, .08), h)), B = b.map(([g, z]) => P(g, z, -.002)), q = V.per(B.reduce((s, p) => V.add(s, p)), .25); M.poli(T, fuori(V.per(T.reduce((s, p) => V.add(s, p)), .25))); for (let k = 0; k < 4; k++) { const l = (k + 1) % 4; M.poli([T[k], T[l], B[l], B[k]], V.sub(V.per(V.add(B[k], B[l]), .5), q)); } } };
/** Filo o cavo che passa per i punti (n tratti fra l'uno e l'altro) */
const filo = (M, pt, r = .0026, n = 3, lati = 4) => M.tubo(morbida(pt, n), r, lati, { aperto: true });

// ------------------------------------------------------------------ le misure del corpo
const BUSTO = [[1.03, .154, .106, -.116], [1.10, .157, .111, -.120], [1.20, .170, .120, -.131], [1.30, .183, .126, -.143], [1.38, .188, .117, -.147], [1.43, .182, .099, -.138], [1.465, .160, .080, -.121], [1.495, .120, .064, -.100], [1.520, .082, .058, -.082], [1.545, .072, .054, -.074]];
const GONNA = [[.33, .300, .215, -.285], [.50, .262, .188, -.240], [.64, .238, .172, -.206], [.78, .216, .155, -.176], [.90, .192, .134, -.147], [.97, .170, .117, -.127], [1.045, .156, .107, -.117]];
const CASCO = [[1.680, .1115, .1210, -.1265], [1.700, .1130, .1235, -.1285], [1.720, .1128, .1238, -.1285], [1.745, .1085, .1195, -.1240], [1.770, .0982, .1085, -.1130], [1.792, .0805, .0890, -.0930], [1.810, .0560, .0620, -.0650], [1.821, .0312, .0350, -.0370], [1.8255, .0005, -.001, -.002]];
const CAPO = [[1.545, .064, .070, -.070], [1.585, .070, .088, -.084], [1.62, .080, .099, -.100], [1.66, .087, .105, -.112], [1.70, .088, .106, -.116], [1.74, .081, .097, -.107], [1.77, .066, .079, -.088], [1.79, .043, .052, -.062], [1.80, .020, .026, -.036], [1.803, .001, -.004, -.006]];
/** Punto di una superficie fatta a fette ellittiche un po' squadrate: angolo, quota, distanza in più */
function fetta(tab, a, y, piu = 0, q = .90) { const [r, f, b] = [1, 2, 3].map(k => curvaPunti(tab.map(t => [t[0], t[k]]), y)), s = Math.sin(a), c = Math.cos(a), cz = (f + b) / 2, h = (f - b) / 2; return [segno(s) * Math.pow(Math.abs(s), q) * (r + piu), y, cz + segno(c) * Math.pow(Math.abs(c), q) * (h + piu)]; }
const normale = (tab, a, y, q) => { const da = V.sub(fetta(tab, a + .06, y, 0, q), fetta(tab, a - .06, y, 0, q)), dy = V.sub(fetta(tab, a, y + .005, 0, q), fetta(tab, a, y - .005, 0, q)); return V.n(V.x(dy, da).map(x => -x)); };
const busto = (a, y, piu = 0) => { const p = fetta(BUSTO, a, y); return piu ? V.add(p, fuoriB(a, y), piu) : p; }, fuoriB = (a, y) => { const n = normale(BUSTO, a, y), p = fetta(BUSTO, a, y); return V.p(n, [p[0], .02, p[2] + .015]) < 0 ? n.map(x => -x) : n; };
const capo = (a, y, piu = 0) => { const p = fetta(CAPO, a, y, 0, .96); return piu ? V.add(p, fuoriC(a, y), piu) : p; }, fuoriC = (a, y) => { const n = normale(CAPO, a, y), p = fetta(CAPO, a, y); return V.p(n, [p[0], p[1] - 1.68, p[2]]) < 0 ? n.map(x => -x) : n; };
/** La calotta del casco, con le sue due botte */
const botte = (a, y) => .0105 * camp(a, 126 * G, .36) * camp(y, 1.760, .032) + .0050 * camp(a, 318 * G, .30) * camp(y, 1.772, .022);
const guscio = (a, y, piu = 0) => V.add(fetta(CASCO, a, y, 0, 1), fuoriG(a, y), piu - botte(((a % DUE) + DUE) % DUE, y)), fuoriG = (a, y) => { const n = normale(CASCO, a, Math.min(y, 1.819), 1), p = fetta(CASCO, a, y, 0, 1); return V.p(n, [p[0], p[1] - 1.70, p[2]]) < 0 ? n.map(x => -x) : n; };

// ------------------------------------------------------------------ quali ossa seguire
const lato = x => x < 0 ? 'D' : 'S';
/** Busto, cinghie e tutto ciò che ci sta appoggiato sopra */
const pesiBusto = ([x, y]) => { const l = lato(x), v = sm(1.00, 1.13, y), p = sm(1.17, 1.34, y), s = sm(.08, .19, Math.abs(x)) * sm(1.29, 1.42, y); return [['bacino', 1 - v], ['vita', v * (1 - p)], ['petto', p * (1 - s * .62)], ['spalla' + l, p * s * .42], ['braccio' + l, p * s * .20]].filter(q => q[1] > .001); };
/** Falde: dietro seguono falda, davanti lembo, e un poco la coscia, così la gamba non le buca */
const pesiGonna = ([x, y, z]) => { const l = lato(x), a = Math.atan2(Math.abs(x), z + .015), die = sm(62 * G, 118 * G, a), giu = 1 - sm(.835, .955, y), due = 1 - sm(.55, .72, y), cs = giu * .22 * camp(a, 75 * G, .7); return [['bacino', 1 - giu], ['falda' + l, (giu - cs) * die * (1 - due)], ['falda2' + l, (giu - cs) * die * due], ['lembo' + l, (giu - cs) * (1 - die) * (1 - due)], ['lembo2' + l, (giu - cs) * (1 - die) * due], ['coscia' + l, cs]]; };
const ARM = [[.185, 1.435, -.020], [.385, 1.235, -.025], [.565, 1.055, .000]], dBr = V.n(V.sub(ARM[1], ARM[0]));
/** Manica: s = metri dalla spalla lungo il braccio (gomito a 0,283) */
const pesiManica = l => ([x, y, z]) => { const s = V.p(V.sub([Math.abs(x), y, z], ARM[0]), dBr), b = sm(-.055, .055, s), g = sm(.238, .328, s), m = sm(.50, .56, s) * .5; return [['spalla' + l, (1 - b) * .75], ['petto', (1 - b) * .25], ['braccio' + l, b * (1 - g)], ['gomito' + l, b * g * (1 - m)], ['mano' + l, b * g * m]]; };
const pesiGamba = l => ([, y]) => { const c = 1 - sm(.80, .97, y), g = 1 - sm(.445, .565, y), k = 1 - sm(.07, .17, y); return [['bacino', 1 - c], ['coscia' + l, c * (1 - g)], ['ginocchio' + l, c * g * (1 - k)], ['caviglia' + l, c * g * k]]; };

// ------------------------------------------------------------------ sotto: maglia, calzoni
function calzoni(M) {
  tela(M, C.calzoni); M.pesi(([x, y]) => { const c = (1 - sm(.84, .96, y)) * .7 * sm(.0, .06, Math.abs(x)); return [['bacino', 1 - c], ['coscia' + lato(x), c]]; });
  const T = [[1.06, .140, .092, -.098], [1.00, .148, .092, -.104], [.965, .150, .082, -.106], [.925, .120, .060, -.092], [.850, .03, .025, -.045]].reverse(); foglio(M, (i, j) => fetta(T, i / 12 * DUE, mix(1.06, .845, j / 4)), 12, 4, { chiusa: true, fuori: p => [p[0], 0, p[2]] });
  M.due(s => { M.pesi(pesiGamba(s > 0 ? 'S' : 'D')); const e = s > 0 ? 3.1 : 8.4;
    condotto(M, [[.074, 1.010, -.006, .058, .068], [.083, .965, -.004, .075, .090], [.094, .86, -.002, .087, .094], [.100, .72, .002, .077, .084], [.104, .59, .009, .068, .073], [.106, .50, .010, .066, .069], [.107, .425, -.002, .070, .073], [.109, .392, -.010, .062, .065], [.110, .345, -.016, .048, .051]], 10, 12, {
      piega: (a, t, q) => { const y = 1.010 - q, gin = camp(y, .50, .075), die = .5 - .5 * Math.cos(a); return .007 * giro(a, y * 9, 1.3, e) + gin * (.0065 * Math.sin(y * 120 + Math.sin(a) * 2.5) * (.35 + die)) + camp(y, .43, .035) * .005 * Math.sin(y * 170 + 3 * giro(a, y * 5, 1.2, e)) + camp(y, .87, .06) * .0055 * Math.sin(y * 110 + Math.sin(a) * 4 * (s)); },
      m: (a, q) => [Math.abs(Math.sin(a / 2 + .785 * 2)) * .15, q], col: (a, t, p, k) => secco(C.calzoni, k * 34 + .30 * camp(p[1], .52, .08) * Math.max(0, Math.cos(a)) + .10 * camp(p[1], .80, .12) * Math.max(0, Math.cos(a))) }); });
  // sul ginocchio destro un pezzo di copertone cucito su una toppa di cuoio: sotto i mezzi si lavora in ginocchio
  M.mx = -1; M.pesi(pesiGamba('D')); const gin = (a, y, r) => [.105 + Math.sin(a) * r * .97, y, .010 + Math.cos(a) * (r + .002)];
  cuoio(M, C.cuoio, .6); foglio(M, (i, j) => { const u = i / 5 * 2 - 1, v = j / 4 * 2 - 1; return gin(u * 72 * G, .508 + v * .100 * (1 - .12 * u * u), .0725 + .006 * (1 - v * v) * (1 - .5 * u * u)); }, 5, 4, { fuori: () => [0, 0, 1], m: (i, j) => [Math.min(i, 5 - i, j, 4 - j) ? .5 : .02, (i + j) * .03] });
  const P = (g, z, h) => gin(z * 50 * G, .510 + g / 100, .0790 + .013 * (1 - Math.pow(Math.abs(g) / 7.6, 3)) * (1 - .45 * z * z) + h); gomma(M, .034); foglio(M, (i, j) => P(mix(-7.4, 7.4, j / 4), mix(-1.06, 1.06, i / 5), 0), 5, 4, { fuori: () => [0, 0, 1], m: () => [0, 0] });
  gomma(M, .024); const TS = []; for (let r = 0; r < 4; r++) { const g = -6.9 + r * 3.55; TS.push([g, g + 2.4, -.92, -.40, .5], [g + .9, g + 3.2, -.28, .28, .5], [g - .2, g + 2.2, .40, .92, .5]); } tasselli(M, P, p => [p[0] - .105, 0, p[2] - .01], TS, .0075);
  cuoio(M, C.cuoio, .5); for (const y of [.580, .440]) { striscia(M, [...Array(8)].map((_, i) => gin(mix(50, 310, i / 7) * G, y, .0755)), (k, p) => [p[0] - .105, 0, p[2] - .010], .022, .0035); fibbia(M, gin(78 * G, y, .0790), [1, 0, .2], [0, 0, 1], .022); } M.mx = 1;
}
function maglia(M) { // si vede nell'apertura dello spolverino
  M.pesi(pesiBusto); tela(M, C.maglia, .92); foglio(M, (i, j) => { const a = mix(-66, 66, i / 6) * G, y = mix(1.03, 1.440, j / 7); return busto(a, y, -.016 - .008 * Math.abs(rum(i * .9, j * .8))); }, 6, 7, { fuori: () => [0, 0, 1], m: (i, j) => [Math.abs(i - 3) * .030 + .003, j * .062] });
}

// ------------------------------------------------------------------ lo spolverino
const apre = y => mix(17, 30, sm(1.06, 1.40, y)) * G + mix(0, 6, sm(1.36, 1.50, y)) * G; // mezza apertura davanti, sopra la cintura
function giacca(M) {
  M.pesi(pesiBusto); tela(M, C.tela, .74); const ni = 28, nj = 11;
  // corpetto: le pieghe vanno solo in dentro, così le cinghie ci stanno appoggiate sopra
  const grinza = (a, y) => { const vita = 1 - sm(1.04, 1.17, y), die = camp(a, Math.PI, 1.2), asc = camp(Math.abs(a - Math.PI), 80 * G, .35) * camp(y, 1.30, .09); return -.0035 - .006 * vita * (.5 + .5 * Math.sin(a * 13 + 2 * rum(a * 2, y * 9))) - .007 * asc * (.5 + .5 * Math.sin(y * 95 + a * 5)) - .006 * die * (.5 + .5 * Math.sin(y * 48 + Math.abs(a - Math.PI) * 5 + rum(a, 3) * 2)) * sm(1.05, 1.15, y) + .004 * rum(a * 2.3, y * 11); };
  foglio(M, (i, j) => { const y = mix(1.03, 1.535, Math.pow(j / nj, .92)), a0 = apre(y), a = mix(a0, DUE - a0, i / ni), k = grinza(a, y);
    return busto(a, y, k); }, ni, nj, { fuori: p => [p[0], 0, p[2]],
    m: (i, j, p) => { const k = Math.min(i, ni - i), c = Math.abs(i - ni / 2), l = Math.min(Math.abs(i - 7), Math.abs(i - ni + 7)); return [Math.min(k * .03, c * .034, l * .032), p[1]]; }, col: (i, j) => { const y = mix(1.03, 1.535, Math.pow(j / nj, .92)), a0 = apre(y); return secco(C.tela, .24 + grinza(mix(a0, DUE - a0, i / ni), y) * 46 + .20 * sm(1.40, 1.50, y)); } });
  // risvolti: il bordo davanti piegato in fuori
  for (const s of [1, -1]) { M.mx = s; foglio(M, (i, j) => { const y = mix(1.055, 1.50, j / 8), a0 = apre(y) - .02, w = mix(.10, .50, sm(1.08, 1.42, y)) * (s > 0 ? 1 : .86), t = i / 2; return busto(a0 + w * t, y + (t ? -.012 * t * sm(1.3, 1.42, y) : 0), .006 + .010 * Math.sin(t * 2.6)); }, 2, 8, { fuori: p => [p[0], 0, .1], m: (i, j) => [(2 - i) * .03 + .001, j * .055], col: i => V.mix(C.tela, C.fodera, i ? .2 : .6) }); } M.mx = 1;
}
function mantellina(M) { // la falda staccata sulle spalle, dietro: consumata e strappata in basso
  M.pesi(pesiBusto); tela(M, V.per(C.tela, 1.10), .72); const ni = 16, nj = 5, fondo = a => 1.262 + .030 * Math.cos((a - Math.PI) * 1.6 + .5) + .022 * rum(a * 5.1, 4.2) + .012 * rum(a * 17, 1);
  foglio(M, (i, j) => { const a = mix(98, 262, i / ni) * G, t = j / nj, y = mix(1.492, fondo(a), t); return busto(a, y, .008 + .013 * t + .010 * t * Math.sin(a * 9 + 1.5) + .003 * rum(i * .8, j)); }, ni, nj, { fuori: () => [0, 0, -1], m: (i, j) => [j === nj ? -.016 : Math.min((nj - j) * .036, Math.min(i, ni - i) * .035 + .001), (i + j) * .03] });
}
/** Le due falde lunghe, aperte davanti e con lo spacco dietro */
const orlo = (a, s) => .385 - .045 * sm(100 * G, 170 * G, a) + .030 * rum(a * 2.1 + s * 3, 7.7) + .022 * rum(a * 7.3, s * 5.1) + (s > 0 ? .10 * camp(a, 140 * G, .10) + .03 * camp(a, 70 * G, .16) : .075 * camp(a, 95 * G, .08) + .05 * camp(a, 163 * G, .10));
const ondaF = (a, y, s) => { const e = s > 0 ? 0 : 1.7; return Math.sin(a * 8.5 + e + 1.4 * rum(a * 1.3 + e, y * 1.8)) + .45 * Math.sin(a * 15 + e * 3 + y * 2.5); }; // le pieghe della tela che cade, da -1.45 a 1.45
function falda(a, y, s, piu = 0) { const u = (1.045 - y) / .67, e = s > 0 ? 0 : 1.7, k = (.003 + .030 * Math.pow(lim(u, 0, 1), 1.1)) * ondaF(a, y, s); return fetta(GONNA, a, y, k + piu + .005 * rum(a * 3 + e, y * 9)); }
/** Le colonne della tela delle falde: t da 0 (bordo davanti) a 1 (spacco dietro), v da 0 (vita) a 1 (orlo) */
const spacco = (v, s) => Math.PI + mix(s > 0 ? .10 : .03, s > 0 ? -.16 : -.10, sm(.15, 1, v)), colonna = (t, v, s) => mix(mix(16, 50, Math.pow(v, .8)) * G + .05 * rum(v * 5, s * 3), spacco(v, s), t);
/** Un punto appoggiato sopra una falda: colonna i (0-22, le stesse della tela, così le pieghe combaciano) e quota y */
const suFalda = (i, y, s, piu) => { let v = lim((1.045 - y) / .66, 0, 1), a = 0; for (let k = 0; k < 4; k++) { a = colonna(i / 22, v, s); v = lim((1.045 - y) / (1.045 - orlo(a, s)), 0, 1); } return falda(a, y, s, piu + (s > 0 ? .004 : -.004) * i / 22); };
function falde(M) {
  M.pesi(pesiGonna); const ni = 22, nj = 11; tela(M, C.tela, .74);
  M.due(s => {
    foglio(M, (i, j) => { const v = j / nj, t = i / ni, a = colonna(t, v, s), y = mix(1.045, orlo(a, s), v); return falda(a, y, s, s > 0 ? .004 * t : -.004 * t); }, ni, nj, { fuori: p => [p[0], 0, p[2]],
      m: (i, j, p) => [j === nj ? -.022 : Math.min((nj - j) * .05, i * .035 + .001, (ni - i) * .035 + .001, Math.abs(i - 11) * .036), p[1] + i * .03], col: (i, j, p) => { const v = j / nj; return secco(C.tela, ondaF(colonna(i / ni, v, s), p[1], s) * mix(.16, .32, sm(.05, .5, v)) + .16 * v * v + .22 * rum(i * .4, j * .5 + s * 4)); } }); });
}
function rattoppi(M) {
  // le strisce di un giubbotto da cantiere, cucite sugli strappi delle falde: una volta brillavano, adesso sono tela sporca come il resto
  M.pesi(pesiGonna); const fascia = (s, i0, i1, y) => { M.mx = s; M.mat(C.fascia, .9, 0, 0, FASCIA); foglio(M, (i, j) => suFalda(i0 + i, y(i0 + i) + (j ? .032 : -.032), s, .0045), i1 - i0, 1, { fuori: p => [p[0], 0, p[2]], m: (i, j) => [j ? .032 : -.032, i * .036], col: (i, j) => secco(C.fascia, .20 * rum(i * .9, j + s)) }); };
  fascia(1, 0, 22, i => .560 + .0012 * i + .006 * Math.sin(i * .7)); fascia(-1, 0, 12, i => .548 + .002 * i); fascia(-1, 14, 22, i => .520 + .005 * (i - 14));
  // un pezzo del telone di un camion, dietro a destra, con i suoi occhielli
  M.mx = -1; tela(M, C.telone, .8); foglio(M, (i, j) => suFalda(11 + i, mix(.838 + .004 * i, .636 - .003 * i, j / 5), -1, .0040), 9, 5, { fuori: p => [p[0], 0, p[2]], m: (i, j) => [Math.min(i * .036, (9 - i) * .036, j * .042, (5 - j) * .042) + .001, i * .036 + j * .042], col: (i, j) => secco(C.telone, ondaF(colonna((11 + i) / 22, .5, -1), .75, -1) * .16 + .30 * rum(i * .8, j * .9)) });
  ferro(M, .40, [.26, .25, .23], .4); for (const i of [12.2, 15.4, 18.7]) { const p = suFalda(i, .652 - .003 * (i - 11), -1, .0050); M.tornio([[.0050, -.001], [.0068, .0024], [.0100, .0004]], 7, p, V.n([p[0], 0, p[2]])); }
  // una benda annodata attorno al braccio destro
  M.pesi(pesiManica('D')); benda(M); const u = V.x([0, 0, 1], dBr), cb = V.add(ARM[0], dBr, .152), su = (a, h, r) => V.add(V.add(V.add(cb, dBr, h + .007 * Math.sin(a + 1)), u, Math.sin(a) * (.0715 + r)), [0, 0, 1], Math.cos(a) * (.0815 + r));
  foglio(M, (i, j) => su(i / 12 * DUE, mix(-.028, .028, j / 2), j === 1 ? .0040 : .0005), 12, 2, { chiusa: true, fuori: p => V.sub(p, cb), m: (i, j) => [1 + (j * 1.3 + i / 12) / 7, i * .04], col: (i, j) => secco(C.benda, .4 * rum(i * .7, j)) });
  const nodo = su(148 * G, 0, .010), nn = V.n(V.sub(nodo, cb)); M.mm[1] = .1; M.tornio([[.0002, -.013], [.0110, -.006], [.0115, .005], [.0002, .013]], 6, nodo, V.n([.3, 1, .2]));
  for (const [x, l] of [[.012, .085], [-.010, .062]]) foglio(M, (i, j) => V.add(V.add(V.add(nodo, nn, .004 + .006 * Math.sin(j * 1.7)), [0, -1, 0], j / 3 * l), [.2, 0, -1], x * (1 + j * .6) + (i - .5) * .017), 1, 3, { fuori: () => nn, m: (i, j) => [j === 3 ? -.045 : .10, i * .017] }); M.mx = 1;
}
function maniche(M) {
  M.due(s => { const l = s > 0 ? 'S' : 'D', e = s > 0 ? 1.3 : 6.8; M.pesi(pesiManica(l)); tela(M, C.tela, .74);
    condotto(M, [[.128, 1.474, -.018, .034, .040], [.148, 1.462, -.018, .058, .066], [.172, 1.446, -.019, .062, .073], [.200, 1.420, -.020, .066, .077], [.262, 1.358, -.022, .065, .074], [.325, 1.295, -.025, .061, .068], [.388, 1.232, -.025, .060, .065], [.450, 1.170, -.017, .058, .062], [.505, 1.115, -.009, s > 0 ? .046 : .054, s > 0 ? .048 : .057], [.536, 1.084, -.004, s > 0 ? .040 : .052, s > 0 ? .042 : .054]], 12, 13, {
      piega: (a, t, q) => { const gom = camp(q, .358, .065), sp = camp(q, .12, .05), pol = sm(.40, .52, q), da = .5 + .5 * Math.cos(a); return .005 * giro(a, q * 12, 1.2, e) + gom * .008 * Math.sin(q * 135 + Math.cos(a) * 2) * (.3 + da) + sp * .005 * Math.sin(q * 100 + a * 2) + pol * .007 * Math.sin(q * 150 + 2.4 * giro(a, 1, 1.3, e)); },
      m: (a, q, L, i) => [Math.min(Math.abs(q - .062) + .001, (i === 7 ? 0 : .04), L - q + .002), q + a * .06], col: (a, t, p, k) => secco(C.tela, .04 + k * 38 + .22 * camp(t, .12, .12) * Math.max(0, p[1] > 1.40 ? 1 : .4)) });
    // le toppe sui gomiti sono tagliate dal sedile di un'auto
    cuoio(M, C.cuoio, .62); const R = V.x(dBr, [0, 0, 1]); foglio(M, (i, j) => { const u = mix(-1, 1, i / 4), w = mix(-1, 1, j / 4), a = u * .85, q = V.add(ARM[1], dBr, w * .062 * Math.sqrt(1 - .35 * u * u)); return V.add(V.add(q, [0, 0, -1], Math.cos(a) * .0735), R, Math.sin(a) * .070); }, 4, 4, { fuori: () => [0, 0, -1], m: (i, j) => [Math.min(i, 4 - i, j, 4 - j) ? .5 : .03, (i + j) * .03] });
    if (s < 0) { tela(M, V.mix(C.fodera, C.tela, .5), .85); condotto(M, [[.482, 1.138, -.012, .060, .063], [.487, 1.133, -.011, .066, .069], [.530, 1.090, -.004, .070, .073], [.537, 1.083, -.003, .064, .067], [.536, 1.084, -.004, .050, .052]], 11, 4, { piega: a => .004 * giro(a, 0, 1.4, 2), m: (a, q) => [Math.abs(q - .008), a * .06], col: (a, t, p, k) => secco(V.mix(C.fodera, C.tela, .5), .10 + k * 50) }); } }); // un polsino rivoltato
}

// ------------------------------------------------------------------ mani: a destra un guanto da lavoro, corto, con il polso fasciato; a sinistra quello lungo di un saldatore
function mani(M) {
  M.due(s => { const l = s > 0 ? 'S' : 'D', Y = V.n([.11, -.11, .03]), X = V.n(V.sub([-1, -1, 0], V.per(Y, V.p([-1, -1, 0], Y)))), Z = V.x(X, Y), R = p => [0, 1, 2].map(k => X[k] * p[0] + Y[k] * p[1] + Z[k] * p[2]); M.rigido('mano' + l); cuoio(M, C.guanto, .60);
    M.con(ARM[2], R, 1, () => { // X = verso il palmo, Y = verso le dita, Z = verso il pollice
      condotto(M, [[0, -.030, 0, .024, .030], [0, .002, 0, .0215, .029], [.002, .030, .002, .0205, .038], [.002, .062, .001, .0185, .043], [.003, .090, 0, .0145, .041], [.004, .098, 0, .006, .034]], 9, 5, { m: () => [.5, 0] });
      for (const [z, L, r, w, sp] of [[.031, .076, .0112, .20, .10], [.0105, .084, .0116, .26, .02], [-.0105, .077, .0112, .33, -.05], [-.0305, .060, .0100, .42, -.15]]) { let p = [.001, .082, z], a = w * .45; const P = [p]; for (const [t, q] of [[.44, w * .7], [.31, .48], [.15, .42], [.08, .1]]) { p = V.add(p, [Math.sin(a), Math.cos(a) * Math.cos(sp), Math.cos(a) * Math.sin(sp)], L * t); P.push(p); a += q; } M.tubo(P, t => r * [1.02, 1.0, .94, .84, .30][Math.round(t * 4)], 5, { aperto: true }); }
      M.tubo([[.003, .018, .026], [.012, .044, .048], [.021, .066, .056], [.028, .084, .056], [.031, .091, .055]], t => [.017, .0145, .0125, .0110, .0040][Math.round(t * 4)], 5, { aperto: true });
      cuoio(M, V.per(C.guanto, .62), .7); foglio(M, (i, j) => [-.0135 - .0082 * Math.sin(i / 4 * 3.14) + .003 * (j === 2), mix(.058, .090, j / 2) - .004 * Math.cos(i / 4 * 6.28), mix(-.039, .040, i / 4)], 4, 2, { fuori: () => [-1, 0, 0], m: (i, j) => [j / 2, i * .02] }); // rinforzo sulle nocche
      M.pesi(([x, y, z]) => { const m = sm(-.075, .012, V.p(V.sub([Math.abs(x), y, z], ARM[2]), Y)); return [['mano' + l, m], ['gomito' + l, 1 - m]]; }); // la manopola veste l'avambraccio: rigida sulla mano, al volante si staccherebbe come un imbuto
      if (s > 0) { cuoio(M, V.per(C.guanto, .85), .66); condotto(M, [[0, -.112, 0, .0605, .0650], [0, -.106, 0, .0630, .0675], [0, -.055, 0, .053, .056], [0, -.010, 0, .029, .036], [0, .002, 0, .0255, .033]], 11, 4, { m: (a, q, L) => [lim(q / .04, 0, .5), a * .05] }); }
      else { benda(M); condotto(M, [[0, -.092, 0, .034, .037], [0, -.060, 0, .035, .039], [0, -.025, 0, .0305, .036], [0, .004, 0, .0265, .034], [.001, .024, .001, .0245, .0385]], 10, 5, { piega: (a, t, q) => .0022 * Math.sin(q * 330 + a), m: (a, q) => [1 + (q / .019 + a / DUE) / 7, q], col: (a, t) => secco(C.benda, -.10 + .5 * rum(a, t * 5)) }); }
    });
  });
}

// ------------------------------------------------------------------ gli strumenti sull'avambraccio sinistro
const SU = [Math.SQRT1_2, Math.SQRT1_2, 0], dAv = V.n(V.sub(ARM[2], ARM[1])), POLLICE = V.x(dAv, SU); // verso il dorso del braccio; dal gomito al polso; verso il pollice
const intorno = g => V.add(V.per(SU, Math.cos(g * G)), POLLICE, Math.sin(g * G)); // direzioni attorno al braccio: 0 dorso, 90 pollice
const rPolso = k => curvaPunti([[.03, .0630], [.10, .0640], [.143, .0685], [.165, .0640], [.200, .0560], [.225, .0490], [.250, .0425]], k);
/** Un punto sull'avambraccio sinistro: k metri dal gomito, girato di g gradi dal dorso verso il pollice */
const sulPolso = (k, g, piu = 0) => V.add(V.add(ARM[1], dAv, k), intorno(g), rPolso(k) + piu);
const GIRATO = 42; // il bracciale sta girato verso il pollice: così si legge anche con le mani sul volante
function polso(M) {
  M.rigido('gomitoS'); const D = intorno(GIRATO), asse = k => V.n(V.add(D, dAv, (rPolso(k - .02) - rPolso(k + .02)) / .04));
  // il bracciale di cuoio, cucito a mano
  cuoio(M, V.per(C.cuoio, 1.15), .52); foglio(M, (i, j) => sulPolso(mix(.044, .250, j / 7), GIRATO + mix(-54, 54, i / 6) * (1 - .10 * (j === 0 || j === 7)), .0045), 6, 7, { fuori: () => D, m: (i, j) => [Math.min(i, 6 - i, j, 7 - j) ? .5 : .02, (i + j) * .025] });
  // la mappa piegata, sotto un pezzo di plastica trasparente cucito sui bordi
  quadro(M, 4); foglio(M, (i, j) => sulPolso(mix(.066, .126, j / 3), GIRATO + mix(-37, 37, i / 4), .0080 + .0014 * (i % 4 ? 1 : 0)), 4, 3, { fuori: () => D, col: (i, j) => [i / 4, j / 3, 0] });
  // l'altimetro dell'aereo caduto nel sale: cassa smaltata di nero, ghiera d'acciaio
  { const n = asse(.158), c = sulPolso(.1575, GIRATO, -.002); smalto(M, C.nero, .45, 1); M.tornio([[.0278, -.008], [.0278, .0095]], 14, c, n); ferro(M, .20, [.33, .32, .30], .34); M.tornio([[.0278, .0095], [.0298, .0100], [.0298, .0138], [.0262, .0150], [.0258, .0126]], 14, c, n); quadro(M, 2); tondo(M, c, n, [[.0259, .0124], [.0002, .0124]], 14, dAv); ferro(M, .3, [.26, .25, .23]); dadino(M, V.add(V.add(c, n, .004), V.x(n, dAv), -.0270), dAv, n, V.x(dAv, n), .0042, .0038, .0070); }
  // la bussola di una barca, d'ottone
  { const n = asse(.208), c = sulPolso(.2080, GIRATO + 3, -.002); ottone(M); M.tornio([[.0188, -.007], [.0188, .0070], [.0202, .0076], [.0202, .0108], [.0176, .0118], [.0172, .0096]], 12, c, n); quadro(M, 3); tondo(M, c, n, [[.0173, .0094], [.0002, .0094]], 12, dAv); }
  // le due cinghie
  for (const [k, f] of [[.055, -128], [.2375, -132]]) { const q = V.add(ARM[1], dAv, k), R = [...Array(12)].map((_, i) => { const g = GIRATO + i / 12 * 360; return sulPolso(k, g, Math.abs(((g - GIRATO + 180) % 360) - 180) < 58 ? .0085 : .0030); }); cuoio(M, C.cuoio, .5); striscia(M, R, (i, p) => V.sub(p, q), .020, .0035, { chiusa: true }); const n = intorno(GIRATO + f); fibbia(M, sulPolso(k, GIRATO + f, .0065), n, V.x(dAv, n), .020); }
}

// ------------------------------------------------------------------ scarponi da cantiere, e ghette ritagliate dal telone di un camion: tengono fuori la sabbia
const PIEDE = [[-.090, .020, .044, .034], [-.078, .032, .052, .030], [-.045, .036, .080, .026], [-.005, .038, .112, .024], [.035, .040, .094, .022], [.080, .046, .079, .022], [.120, .050, .071, .022], [.155, .047, .067, .022], [.180, .040, .060, .024], [.198, .024, .043, .027]]; // z, mezza larghezza, cima, fondo
function stivali(M) {
  M.due(s => { const l = s > 0 ? 'S' : 'D', pp = ([, , z]) => { const k = sm(.075, .130, z); return [['caviglia' + l, 1 - k], ['punta' + l, k]]; }, cx = z => .112 + .006 * sm(.02, .16, z) - .004 * sm(.12, .2, z); M.pesi(pp);
    cuoio(M, C.stivale, .46); const nz = 9; foglio(M, (i, j) => { const z = mix(PIEDE[0][0], PIEDE[9][0], j / nz), [w, h, b] = [1, 2, 3].map(k => curvaPunti(PIEDE.map(q => [q[0], q[k]]), z)), a = i / 10 * DUE, c = Math.cos(a), se = Math.sin(a), si = c < 0 ? segno(se) * Math.pow(Math.abs(se), .35) : se, y = (h + b) / 2 + (h - b) / 2 * (c > 0 ? Math.pow(c, .85) : c), gr = camp(z, .098, .035) * .0035 * Math.sin(z * 190) * Math.max(0, c); return [cx(z) + si * w * (c > .3 ? 1 - (c - .3) * .15 : 1), y + gr, z]; }, 10, nz, { chiusa: true, fuori: p => [p[0] - .112, p[1] - .05, 0], m: (i, j) => [.5, 0], col: (i, j) => V.per(C.stivale, j > 7 ? 1.5 : 1) });
    // la punta d'acciaio degli scarponi, scoperta dove il cuoio è finito (solo a destra); a sinistra una punta di cuoio cucita
    if (s < 0) ferro(M, .45, [.24, .22, .20], .38); else cuoio(M, V.per(C.stivale, 1.6), .5); foglio(M, (i, j) => { const z = mix(.142, .2005, Math.pow(j / 3, .8)), [w, h, b] = [1, 2, 3].map(k => curvaPunti(PIEDE.map(q => [q[0], q[k]]), Math.min(z, .198))), a = mix(-105, 105, i / 8) * G; return [cx(z) + Math.sin(a) * (w + .0025), (h + b) / 2 + (h - b) / 2 * Math.cos(a) + .0028 * Math.max(0, Math.cos(a)), z]; }, 8, 3, { fuori: () => [0, 1, .5], m: s < 0 ? () => [.85, .45] : (i, j) => [j ? .5 : .05, i * .015] });
    // suola e tacco
    gomma(M, .040); const suola = (z0, z1, y1, b) => { const n = z1 - z0 > .1 ? 6 : 2, P = []; for (let k = 0; k <= n; k++) { const z = mix(z0, z1, k / n), w = curvaPunti(PIEDE.map(q => [q[0], q[1]]), z) + .005; P.push([cx(z) + w, z]); } for (let k = n; k >= 0; k--) { const z = mix(z0, z1, k / n), w = curvaPunti(PIEDE.map(q => [q[0], q[1]]), z) + .005; P.push([cx(z) - w, z]); } const m = P.length;
        for (let k = 0; k < m; k++) { const a = P[k], c = P[(k + 1) % m], e = [c[1] - a[1], 0, a[0] - c[0]], o = V.p(e, [(a[0] + c[0]) / 2 - .113, 0, (a[1] + c[1]) / 2 - (z0 + z1) / 2]) < 0 ? V.per(e, -1) : e; M.poli([[a[0], y1(a[1]), a[1]], [c[0], y1(c[1]), c[1]], [c[0], b(c[1]), c[1]], [a[0], b(a[1]), a[1]]], o); }
        for (let k = 0; k < n; k++) { const Q = [P[k], P[k + 1], P[m - 2 - k], P[m - 1 - k]]; M.poli(Q.map(q => [q[0], b(q[1]), q[1]]), [0, -1, 0]); M.poli(Q.map(q => [q[0], y1(q[1]), q[1]]), [0, 1, 0]); } };
    const su = z => .026 + .010 * sm(.15, .2, z), giu = z => .003 + .013 * sm(.13, .2, z); suola(-.094, -.022, () => .034, () => 0); suola(-.022, .021, () => .030, () => .017); suola(.021, .1995, su, giu);
    for (let k = 0; k < 5; k++) { const z = .042 + k * .028, w = curvaPunti(PIEDE.map(q => [q[0], q[1]]), z) * .92, y = giu(z); for (const u of [1, -1]) M.poli([[cx(z) + u * w * .15, y - .002, z], [cx(z) + u * w, y - .002, z + .004], [cx(z) + u * w, y - .002, z + .015], [cx(z) + u * w * .15, y - .002, z + .011]], [0, -1, 0]); }
    // ghetta di telone: avvolta sullo stinco, chiusa da vecchie cinture
    M.pesi(q => { const [, y, z] = q, k = 1 - sm(.075, .165, y), t = sm(.06, .12, z) * .6; return [['ginocchio' + l, 1 - k], ['caviglia' + l, k * (1 - t)], ['punta' + l, k * t]]; }); tela(M, C.ghette, .9); const e = s > 0 ? 2 : 9;
    const gh = [[.114, .046, .002, .056, .107], [.112, .075, .000, .054, .100], [.111, .108, -.014, .052, .074], [.110, .150, -.020, .052, .062], [.110, .230, -.026, .060, .069], [.109, .310, -.020, .066, .073], [.109, .374, -.014, .071, .076], [.109, .394, -.012, .066, .071]];
    condotto(M, gh, 11, 7, { davanti: [0, 0, 1], piega: (a, t, q) => .004 * giro(a, q * 14, 1.3, e) + camp(q, .085, .05) * .005 * Math.sin(q * 130 + Math.cos(a) * 1.5), m: (a, q, L, i) => [Math.min(q + .001, L - q + .001, Math.abs(i - (s > 0 ? 3 : 9)) * .032), q + a * .06] });
    for (const [k, y] of (s > 0 ? [.135, .235, .335] : [.150, .318]).entries()) { const [cxx, z, a, b] = [0, 2, 3, 4].map(c => curvaPunti(gh.map(q => [q[1], q[c]]), y)), P = [...Array(8)].map((_, i) => { const g = i / 8 * DUE; return [cxx + Math.sin(g) * (a + .0085), y + .008 * Math.cos(g + k), z + Math.cos(g) * (b + .0085)]; }); cuoio(M, C.cuoio, .5); striscia(M, P, (i, p) => [p[0] - cxx, 0, p[2] - z], .020, .0035, { chiusa: true }); const g = (62 + k * 5) * G; fibbia(M, [cxx + Math.sin(g) * (a + .0105), y + .008 * Math.cos(g + k), z + Math.cos(g) * (b + .0105)], [Math.sin(g), 0, Math.cos(g)], [Math.cos(g), 0, -Math.sin(g)], .020); }
    M.pesi(pp); cuoio(M, C.cuoio, .5); striscia(M, morbida([[.066, .030, -.012], [.058, .062, .018], [.080, .101, .044], [.112, .110, .052], [.146, .100, .044], [.167, .062, .018], [.160, .030, -.012]], 1), (k, p) => [p[0] - .112, p[1] - .045, .02], .020, .004); }); // staffa sul collo del piede
}

// ------------------------------------------------------------------ testa: casco a scodella, paraorecchie, occhiali, lampada
const gradi = a => Math.abs(((a / G % 360) + 540) % 360 - 180); // quanto si è lontani dal davanti, da 0 a 180
/** Quota del bordo della calotta: alto sulla fronte, più basso sulla nuca */
const orloCasco = a => mix(1.739, 1.704, sm(25, 85, gradi(a))) - .013 * sm(105, 170, gradi(a));
/** Lo strappo nella lamiera, dal bordo verso la cima (t da 0 a 1): il materiale lo disegna sullo stesso piano */
const crepa = t => guscio(mix(101, 146, t) * G, mix(1.703, 1.792, t));
function casco(M) { // un casco a scodella da motociclista, di lamiera
  M.rigido('testa'); smalto(M, C.casco, .40); const n = 28, B = [...Array(n)].map((_, k) => k / n * DUE);
  foglio(M, (i, j) => { const a = i / n * DUE; return guscio(a, mix(1.8255, orloCasco(a), Math.pow(j / 6, 1.7))); }, n, 6, { chiusa: true, fuori: p => [p[0], 0, p[2]], m: (i, j) => [j === 6 ? 1 : j ? 0 : .5, 1] });
  // l'orlo ribattuto, lucido dove si prende il casco con le mani, e i chiodi che tengono il cuoio
  ferro(M, .20, [.29, .28, .26], .34); striscia(M, B.map(a => guscio(a, orloCasco(a))), k => fuoriG(B[k], orloCasco(B[k])), .0105, .0042, { chiusa: true, fisso: true, profilo: [[-1, -.5, 0], [-.35, 1, .5], [.5, 1, .5], [1, -.9, 1]] }); for (const a of [70, 112, 248, 290]) borchia(M, guscio(a * G, orloCasco(a * G) + .0115), fuoriG(a * G, 1.712), .0058);
  // la botta: la lamiera si è aperta, e l'hanno ricucita con il fil di ferro
  ferro(M, .50, [.20, .19, .17], .42); for (const [t, k] of [[.09, 1], [.29, -1], [.49, 1], [.69, -1], [.89, 1]]) { const p = crepa(t), q = V.n(V.sub(crepa(t + .03), crepa(t - .03))), m = V.n(V.sub(p, [0, 1.70, 0])), l = V.n(V.x(m, q)); M.tubo([-1, -.55, .55, 1].map(u => V.add(V.add(V.add(p, l, u * .0130), q, u * .0045 * k), m, Math.abs(u) > .9 ? -.002 : .0026)), .0017, 3, { aperto: true }); }
  // il sottocasco scuro attorno agli occhi, e la benda che ferma il sudore
  M.mat([.030, .025, .020], .9, .2, 0, TELA); foglio(M, (i, j) => capo(mix(-80, 80, i / 8) * G, mix(1.60, 1.712, j / 2), .003), 8, 2, { fuori: () => [0, 0, 1], m: (i, j) => [Math.abs(i - 4) * .032 + .001, j * .052] });
  benda(M); foglio(M, (i, j) => capo(mix(-76, 76, i / 8) * G, mix(1.700, 1.744, j / 2) + .003 * Math.sin(i * 1.1), .0055 + .0040 * (j === 1) + .0015 * rum(i * 1.3, j)), 8, 2, { fuori: () => [0, 0, 1], m: (i, j) => [1 + (j * 1.2 + i * .14) / 7, i * .02], col: (i, j) => secco(C.benda, -.18 + .5 * rum(i * .8, j)) });
}
/** Paraorecchie e paranuca, un pezzo solo: il cuoio segue la testa, si gonfia sull'orecchio e in basso si apre sopra la sciarpa */
const pelle = (a, y, piu = 0) => { const g = gradi(a), giu = lim((1.700 - y) / .115, 0, 1); return capo(a, y, .0085 + .0095 * camp(g, 90, 22) * camp(y, 1.652, .030) + (.010 + .016 * camp(g, 84, 36)) * Math.pow(giu, 1.5) + piu); };
const orloPelle = a => { const g = gradi(a); return mix(1.654, 1.586, sm(55, 73, g)) + .030 * sm(100, 132, g) - .004 * sm(140, 180, g); };
function paraorecchie(M) {
  M.rigido('testa'); cuoio(M, V.per(C.cuoio, 1.1), .50); const ni = 20, nj = 5; foglio(M, (i, j) => { const a = mix(55, 305, i / ni) * G; return pelle(a, mix(orloCasco(a) + .012, orloPelle(a), j / nj), j ? 0 : -.003); }, ni, nj, { fuori: p => [p[0], 0, p[2]], m: (i, j) => [Math.min(i, ni - i, nj - j) ? .5 : .02, i * .024 + j * .02], col: (i, j) => V.per(C.cuoio, 1.1 + .35 * rum(i * .6, j * .8)) });
  // una toppa tonda sull'orecchio, bucherellata per sentirci
  for (const s of [1, -1]) { M.mx = s; cuoio(M, V.per(C.cuoio, 1.5), .5); const p = (r, f) => pelle(92 * G + r * Math.cos(f) / .102, 1.639 + r * Math.sin(f), .0016 + .0045 * (1 - r * r / .000552)); foglio(M, (i, j) => p([.0235, .0170, .0002][j], i / 10 * DUE), 10, 2, { chiusa: true, fuori: () => [1, 0, 0], m: (i, j) => [j ? .5 : .02, i * .015] }); gomma(M, .012); for (const [x, y] of [[0, 0], [.0078, .003], [-.0070, .005], [.002, -.0085], [-.001, .0095]]) M.poli([0, 1, 2, 3, 4].map(k => V.add(pelle(92 * G + (x + Math.cos(k * 1.2566) * .0020) / .102, 1.639 + y + Math.sin(k * 1.2566) * .0020, .0016), [.0052, 0, 0])), [1, 0, 0]); } M.mx = 1;
  // il cinturino sotto il mento, slacciato: ciondola a sinistra con la sua fibbia
  cuoio(M, C.cuoio, .5); striscia(M, [pelle(74 * G, 1.598, -.003), [.112, 1.574, .032], [.119, 1.552, .042], [.121, 1.532, .046], [.120, 1.514, .046]], k => k ? [.75, .2, .6] : [1, .1, .3], .017, .003); fibbia(M, [.1235, 1.541, .0465], [.75, .1, .62], [0, 1, 0], .017, ottone);
}
const OCCHIO = s => ({ d: V.n([.24 * s, -.02, 1]), c: [.0355 * s, 1.672, .092] });
function occhiali(M) { // da saldatore: coppe di ferro e vetri affumicati, graffiati dalla sabbia
  M.rigido('testa'); for (const s of [1, -1]) { const { d, c } = OCCHIO(s); gomma(M, .040); M.tornio([[.0425, -.034], [.0425, -.012], [.034, -.006]], 12, c, d); ferro(M, .40, s > 0 ? [.20, .19, .175] : [.15, .14, .13], .42); M.tornio([[.0365, -.010], [.0380, .002], [.0372, .0125], [.0392, .0130], [.0392, .0195], [.0318, .0170]], 14, c, d); M.mat([.020, .017, .012], .11, .45, 0, LENTE); M.tornio([[.0322, .0168], [.0190, .0200], [.0002, .0212]], 12, c, d); }
  // davanti alla lente destra l'oculare di un cannocchiale, d'ottone, su una cerniera: si ribalta in su con un dito
  { const { d, c } = OCCHIO(-1), f = V.n(V.x(d, [0, 1, 0])), v = V.x(f, d); ottone(M); M.tornio([[.0250, .0168], [.0318, .0205], [.0318, .0258], [.0264, .0276], [.0260, .0372], [.0290, .0384], [.0290, .0450], [.0246, .0470], [.0206, .0464], [.0200, .0410]], 13, c, d); M.mat([.060, .066, .064], .07, .85, 0, LENTE); M.tornio([[.0202, .0416], [.0110, .0440], [.0002, .0450]], 12, c, d);
    ottone(M); dadino(M, V.add(V.add(c, d, .0170), f, .0375), d, v, f, .0125, .0062, .0052); borchia(M, V.add(V.add(c, d, .0235), f, .0425), f, .0048); ferro(M, .3, [.27, .26, .24]); M.tubo([V.add(V.add(V.add(c, d, .0235), f, .040), v, -.012), V.add(V.add(V.add(c, d, .0235), f, .040), v, .012)], .0024, 4); }
  cuoio(M, C.cuoio, .5); striscia(M, [[-.013, 1.675, .104], [0, 1.679, .110], [.013, 1.675, .104]], () => [0, .1, 1], .014, .003);
  // l'elastico gira sul cuoio, sotto l'orlo del casco, con il regolatore dietro
  cintura(M, [.040, .035, .029]); const y = a => 1.673 - .004 * Math.pow(Math.sin((a - 58) / 244 * Math.PI), 2), P = [[.0725, 1.673, .087], ...[...Array(14)].map((_, k) => { const a = mix(60, 300, k / 13); return pelle(a * G, y(a), k % 13 ? .0022 : .0060); }), [-.0725, 1.673, .087]]; striscia(M, P, (k, p) => [p[0], 0, p[2] + .007], .024, .0028); fibbia(M, pelle(205 * G, y(205), .0060), fuoriC(205 * G, y(205)), [1, 0, .4], .024);
}
function lampada(M) { // la lampada ad acetilene di un minatore: l'acqua gocciola dal serbatoio di sopra sul carburo di sotto, e il gas brucia sul beccuccio. L'ottone lo tiene lucido
  M.rigido('testa'); const su = V.n([0, 1, -.10]), d = V.n([.06, .02, 1]), c = [.012, 1.770, .1435]; M.mat([.275, .180, .078], .34, .92, .32, FERRO);
  M.tornio([[.0002, -.036], [.0165, -.036], [.0200, -.033], [.0200, -.013], [.0220, -.0115], [.0220, -.0050], [.0188, -.0035], [.0188, .0165], [.0162, .0240], [.0072, .0285], [.0060, .0330], [.0002, .0335]], 10, c, su); dadino(M, V.add(c, su, .0325), V.n([1, 0, .4]), V.n([-.4, 0, 1]), su, .0130, .0030, .0036);
  const p = V.add(V.add(c, d, .0235), su, .0085); M.tornio([[.0060, -.0105], [.0270, .0008], [.0322, .0066], [.0336, .0084], [.0318, .0092]], 14, p, d); quadro(M, 1); tondo(M, p, d, [[.0319, .0088], [.0205, .0006], [.0040, -.0055]], 14);
  M.mat([.15, .125, .095], .6, 0, 0, GOMMA); M.tornio([[.0036, -.0060], [.0030, .0032], [.0014, .0056], [.0002, .0058]], 5, p, d);
  // la fiammella: due foglietti incrociati, il materiale ne ritaglia la forma. Di giorno e al volante non c'è
  quadro(M, 0); const f = V.add(p, d, .0065); for (const [l, n] of [[[1, 0, 0], d], [d, [1, 0, 0]]]) foglio(M, (i, j) => V.add(V.add(V.add(f, l, (i * 2 - 1) * .0085), [0, 1, 0], -.003 + j * .034), d, j * .003), 1, 1, { fuori: () => n, col: (i, j) => [i * 2 - 1, j, 0] });
  ferro(M, .45, [.17, .16, .15], .45); dadino(M, guscio(6 * G, 1.764, -.002), [1, 0, 0], V.x([1, 0, 0], fuoriG(0, 1.764)), fuoriG(0, 1.764), .017, .012, .010); for (const x of [-7, 19]) borchia(M, guscio(x * G, 1.757, .001), fuoriG(x * G, 1.757), .0048);
}

// ------------------------------------------------------------------ la sciarpa
function sciarpa(M) {
  // sul viso: dal collo fin sotto gli occhiali, tirata di sbieco
  lana(M, C.sciarpa); M.pesi(([, y]) => { const t = sm(1.545, 1.605, y); return [['testa', t], ['collo', 1 - t]]; });
  foglio(M, (i, j) => { const a = i / 20 * DUE, g = Math.abs(a - Math.PI) / G, fr = sm(95, 150, g), t = Math.min(1, j / 10), su = mix(1.612, 1.622, fr) + .004 * Math.sin(a * 3), y = mix(1.525, su, t), pg = Math.sin((y - a * .0065 * (a < Math.PI ? 1 : -1)) * DUE / .040 + 1.2 * giro(a, 2, .8, 1)); return capo(a, y, j === 11 ? .004 : (.016 + .010 * fr * (1 - t)) * (1 - .60 * fr * sm(1.565, 1.592, y)) + .0095 * (1 - .75 * fr * sm(1.565, 1.592, y)) * Math.pow(pg * .5 + .5, 1.6) + .003 * giro(a, y * 20, 1.5, 7)); }, 20, 11, { chiusa: true, fuori: p => [p[0], 0, p[2]], m: (i, j) => [1 + (j + i * .10 * (i < 10 ? 1 : 0) + (i >= 10 ? (20 - i) * .10 : 0)) * .10, i * .025], col: (i, j) => secco(C.sciarpa, .04 + .22 * rum(i * .5, j * .8)) });
  // due giri attorno al collo, quello di sotto lento sul petto
  const anello = (yd, yf, rx, rd, rf, h, sp, seme, pesi) => { M.pesi(pesi); const ni = 18, nj = 8; foglio(M, (i, j) => { const a = i / ni * DUE, b = j / nj * DUE, da = .5 + .5 * Math.cos(a), y = mix(yd, yf, Math.pow(da, 1.4)) + .010 * Math.sin(a + seme), r = 1 + .24 * Math.sin(b * 3 + a * 2 + seme + 1.3 * giro(a, 0, .6, seme)), w = 1 + .28 * giro(a, 9, .8, seme), q = Math.cos(b) * sp * r * w, k = Math.sin(b) * h * r * w; return [Math.sin(a) * (rx + q), y + k - q * .35, -.012 + Math.cos(a) * (mix(rd, rf, da) + q)]; }, ni, nj, { chiusa: true, fuori: p => [-p[0], 0, -p[2] - .012], m: (i, j) => [1 + Math.abs(j - 4) * .25 + .16 * Math.sin(i / ni * DUE + seme), i * .03], col: (i, j) => secco(C.sciarpa, .05 + .24 * rum(i * .4 + seme, j * .9)) }); };
  anello(1.545, 1.515, .092, .092, .108, .036, .027, 2.2, () => [['collo', .6], ['petto', .4]]); anello(1.512, 1.451, .118, .112, .124, .047, .029, 5.1, p => pesiBusto([p[0] * .6, p[1], p[2]]));
}
function capoSciarpa(M) { // il capo che pende dietro, sopra lo zaino: a riposo ci si appoggia, in corsa vola
  const pes = ([, y]) => { const a = 1 - sm(1.42, 1.52, y), b = 1 - sm(1.20, 1.33, y); return [['petto', 1 - a], ['sciarpa', a * (1 - b)], ['sciarpa2', a * b]]; }; M.pesi(pes);
  const via = (pt, w, ni, nj, seme) => { const c = morbida(pt, 6), q = t => { const x = t * (c.length - 1), i = Math.min(c.length - 2, x | 0); return V.mix(c[i], c[i + 1], x - i); }; let L = 0; const S = [0]; for (let j = 1; j <= nj; j++) S.push(L += V.l(V.sub(q(j / nj), q((j - 1) / nj))));
    foglio(M, (i, j) => { const t = j / nj, u = i / ni * 2 - 1, p = q(t), d = V.n(V.sub(q(Math.min(1, t + .03)), q(Math.max(0, t - .03)))), n = V.n(V.x(d, [1, 0, 0])), lar = w * mix(.44, 1, sm(0, .50, t)) * (1 + .10 * rum(t * 4, seme)), pg = mix(.010, .010, t) * Math.sin(u * 5.2 + seme + t * 2.2) + .007 * rum(u * 2 + seme, t * 7), giu = j === nj ? -.014 * rum(i * 1.7, seme) : 0; return V.add(V.add(V.add(p, [1, 0, 0], u * lar / 2 + .010 * rum(t * 5, seme + 3)), n, -pg), d, giu); }, ni, nj, { fuori: () => [0, .3, -1],
      m: (i, j) => [j === nj ? -.05 : j < nj - 2 ? .30 : (nj - j) * .05, i / ni * w], col: (i, j) => secco(j === nj - 2 || j === nj - 4 ? V.mix(C.sciarpa, C.panna, .30) : C.sciarpa, .04 + .16 * j / nj + .22 * rum(i * .6, j * .5 + seme)) }); };
  via([[-.050, 1.515, -.112], [-.062, 1.470, -.154], [-.076, 1.415, -.194], [-.083, 1.368, -.258], [-.088, 1.300, -.340], [-.091, 1.19, -.350], [-.094, 1.06, -.340], [-.098, .955, -.326]], .150, 9, 16, 1.4);
  via([[-.080, 1.510, -.095], [-.108, 1.462, -.145], [-.138, 1.398, -.182], [-.160, 1.30, -.205], [-.168, 1.20, -.215]], .095, 5, 9, 4.6);
}

// ------------------------------------------------------------------ cinghie, copertone, zaino e il resto
/** Punti sul busto da una lista [angolo, quota], ammorbiditi */
const sulBusto = (q, piu, n = 3) => morbida(q.map(([a, y]) => [a * G, y, 0]), n).map(([a, y]) => ({ p: busto(a, y, piu + sopraFalda(a, y)), n: fuoriB(a, y) }));
/** Dietro, le cinghie passano sopra la falda staccata delle spalle */
const sopraFalda = (a, y) => { const g = Math.abs(((a % DUE) + DUE) % DUE - Math.PI) / G; return .021 * (1 - sm(66, 84, g)) * sm(1.20, 1.27, y); };
const cinta = (M, q, larga, piu = .009, sp = .004, op = {}) => { const P = sulBusto(q, piu, op.n ?? 3); if (op.chiusa) P.pop(); striscia(M, P.map(x => x.p), k => P[lim(k, 0, P.length - 1)].n, larga, sp, op); return P; };
function cinghie(M) {
  M.pesi(pesiBusto); cuoio(M, C.cuoio, .46);
  // cinturone, con la fibbia davanti un po' storta
  const giroV = [...Array(23)].map((_, k) => [k / 22 * 360, 1.048 + .006 * Math.sin(k / 22 * DUE + 1)]); cinta(M, giroV, .052, .011, .005, { chiusa: true, n: 1 }); fibbia(M, busto(3 * G, 1.050, .017), [0, 0, 1], [1, .05, 0], .050, ottone); cuoio(M, C.cuoio, .46); cinta(M, [[14, 1.050], [24, 1.047], [34, 1.036]], .044, .017, .004, { n: 2 });
  // spallacci dello zaino: a sinistra quello suo, di cuoio, a destra una cintura di sicurezza
  M.due(s => { if (s > 0) cuoio(M, C.cuoio, .5); else cintura(M, V.per(C.cintura, 1.15)); const P = cinta(M, [[150, 1.25], [146, 1.38], [136, 1.460], [115, 1.494], [90, 1.506], [64, 1.494], [48, 1.462], [43, 1.39], [49, 1.29], [64, 1.205], [90, 1.145], [122, 1.12], [146, 1.12]], .036, .012, .005, { n: 2 }), q = P[s > 0 ? 15 : 16], r = P[s > 0 ? 16 : 17]; fibbia(M, V.add(q.p, q.n, .004), q.n, V.sub(r.p, q.p), .036); });
  // la tracolla è un'altra cintura di sicurezza, con la sua fibbia; davanti ci sono infilate le candele di scorta
  cintura(M); const yB = a => 1.265 - .205 * Math.sin((a - 8) * G), B = [...Array(23)].map((_, k) => { const a = k / 22 * 360; return [a, yB(a)]; }); cinta(M, B, .048, .018, .0035, { chiusa: true, n: 1 });
  { const a = -22 * G, p = busto(a, yB(-22), .0215), n = fuoriB(a, yB(-22)), t = V.sub(busto(-34 * G, yB(-34), .02), busto(-10 * G, yB(-10), .02)), T = V.n(V.add(t, n, -V.p(t, n))), L = V.x(n, T); M.rigido('petto'); smalto(M, C.nero, .42, .3); dadino(M, V.add(p, T, -.012), T, L, n, .032, .027, .016, .90); smalto(M, [.075, .030, .022], .5, .1); dadino(M, V.add(V.add(p, T, .010), n, .0145), T, L, n, .0075, .018, .0045, .92); ferro(M, .55, [.22, .21, .19], .42); dadino(M, V.add(p, T, .034), T, L, n, .018, .022, .0055, .94); M.pesi(pesiBusto); }
  for (let k = 0; k < 4; k++) { const a = 50 - k * 16, y = yB(a), n = fuoriB(a * G, y), p = busto(a * G, y, .0235), giu = V.n(V.sub([-.45, -1, 0], V.per(n, V.p([-.45, -1, 0], n)))), o = V.add(p, n, .006);
    if (k !== 2) { ferro(M, .35, [.30, .29, .27], .35); M.tornio([[.0092, .006], [.0092, .015], [.0056, .016], [.0050, .034], [.0002, .034]], 5, o, giu); M.mat([.205, .175, .135], .45, .5, 0, GOMMA); M.tornio([[.0002, -.034], [.0034, -.0335], [.0036, -.026], [.0064, -.0225], [.0070, .007]], 5, o, giu); }
    // un passante è vuoto: quella candela gira già in qualche motore
    cuoio(M, C.cuoio, .6); striscia(M, [-1, 0, 1].map(u => V.add(V.add(p, V.x(n, giu), u * .012), n, u ? 0 : .015)), (i, q) => V.add(n, V.sub(q, p), i === 1 ? 0 : 30), .016, .002, { liscia: true }); }
}
function copertone(M) { // un pezzo di copertone di fuoristrada sulla spalla sinistra: è lì che appoggia i tubi e i motori da portare via
  const o = [.176, 1.424, -.020], arco = [-46, 76], pesi = [['spallaS', .52], ['braccioS', .48]]; M.pesi(() => pesi); gomma(M, .036);
  const P = (g, z, h) => { const a = g * G, r = .098 - .030 * Math.pow(Math.abs(z), 2.6) + h; return [o[0] + Math.sin(a) * r, o[1] + Math.cos(a) * r * .97, o[2] + z * .084]; }, S = [[-1.10, -.044], [-1.05, -.006], [-.8, 0], [-.4, 0], [0, 0], [.4, 0], [.8, 0], [1.05, -.006], [1.10, -.044], [.95, -.026], [.4, -.013], [-.4, -.013], [-.95, -.026]], n = S.length, nj = 8;
  foglio(M, (i, j) => { const [z, h] = S[i % n], g = mix(arco[0], arco[1], j / nj) + 3 * rum(z * 3, j ? 5 : 1) * (j % nj ? 0 : 1); return P(g, z, h); }, n, nj, { chiusa: true, fuori: p => V.sub(p, o), m: () => [0, 0] });
  for (const [g, d] of [[arco[0], -1], [arco[1], 1]]) for (const [a, b, c, e] of [[0, 1, 2, 12], [2, 3, 11, 12], [3, 4, 10, 11], [4, 5, 10, 10], [5, 6, 9, 10], [6, 7, 8, 9]]) { const t = V.n([Math.cos(g * G) * d, -Math.sin(g * G) * d, 0]); M.poli([a, b, c, e].filter((x, k, L) => L.indexOf(x) === k).map(i => { const [z, h] = S[i]; return P(g + 3 * rum(z * 3, d < 0 ? 1 : 5), z, h); }), t); }
  // i tasselli del battistrada
  gomma(M, .024); const T = []; for (let r = 0; r < 6; r++) { const g = -25 + r * 16; T.push([g, g + 10.5, -.90, -.50, 9], [g + 4, g + 14, -.43, -.05, 9], [g - 1, g + 9.5, .05, .43, 9], [g + 3, g + 13.5, .50, .90, 9]); } tasselli(M, P, p => [p[0] - o[0], p[1] - o[1], 0], T);
  // piattina bullonata vicino al collo e cinghia attorno al braccio
  ferro(M, .55, [.20, .18, .16]); striscia(M, [-1.02, -.5, 0, .5, 1.02].map(z => P(-36, z, .001)), (k, p) => [p[0] - o[0], p[1] - o[1], 0], .026, .004, { liscia: true }); for (const z of [-.72, 0, .72]) borchia(M, P(-36, z, .004), [Math.sin(-36 * G), Math.cos(-36 * G), 0], .0085);
  M.pesi(pesiManica('S')); const c = V.add(ARM[0], dBr, .150), u = V.x([0, 0, 1], dBr), R = [...Array(12)].map((_, i) => V.add(V.add(c, u, Math.sin(i / 12 * DUE) * .073), [0, 0, 1], Math.cos(i / 12 * DUE) * .083)); cuoio(M, C.cuoio, .48); striscia(M, R, (i, p) => V.sub(p, c), .030, .0045, { chiusa: true }); const b = V.n([.5, .5, -.75]); fibbia(M, V.add(V.add(V.add(c, u, V.p(u, b) * .079), [0, 0, 1], b[2] * .092), [0, 0, 0]), b, V.x(dBr, b), .030);
}
const SACCO = [[1.070, .100, -.170, -.236], [1.082, .128, -.152, -.262], [1.12, .138, -.147, -.276], [1.20, .136, -.148, -.276], [1.27, .130, -.152, -.268], [1.305, .118, -.156, -.258], [1.322, .085, -.170, -.240]], sacco = (a, y, piu = 0) => { const p = fetta(SACCO, a, y, piu, .52); p[0] += .012; return p; };
function zaino(M) { // uno zaino da montagna, con legata sopra la tanica dell'acqua e di lato la leva per smontare le gomme
  M.pesi(() => [['petto', .78], ['vita', .22]]); tela(M, C.zaino, .92); const ni = 16, nj = 7, gonfio = (a, y) => .006 * giro(a, y * 13, 1.6, 4) + .005 * Math.sin(y * 70 + 3 * giro(a, y * 3, 1, 8)) * camp(a, Math.PI, 1.4);
  foglio(M, (i, j) => { const a = i / ni * DUE, y = mix(1.070, 1.322, j / nj); return sacco(a, y, gonfio(a, y)); }, ni, nj, { chiusa: true, fuori: p => [p[0], 0, p[2] + .21], m: (i, j) => [Math.min(Math.abs(i - 5), Math.abs(i - 13)) * .03, j * .03], col: (i, j) => secco(C.zaino, .06 + gonfio(i / ni * DUE, mix(1.070, 1.322, j / nj)) * 34) });
  { const c = [.012, 1.069, -.203]; for (let k = 0; k < 10; k++) M.poli([c, sacco(k / 10 * DUE, 1.071), sacco((k + 1) / 10 * DUE, 1.071)], [0, -1, 0]); }
  // il coperchio, con la sua cinghia
  tela(M, V.per(C.zaino, 1.12), .9); const PR = [[1.300, -.150], [1.334, -.166], [1.342, -.205], [1.332, -.250], [1.300, -.284], [1.250, -.291], [1.196, -.290]]; foglio(M, (i, j) => { const [y, z] = PR[Math.min(j, 6)], u = i / 8 * 2 - 1, bo = Math.pow(Math.abs(u), 4); return [.012 + u * .147 * (j ? 1 : .80) + .004 * rum(j, i), y - bo * .020 + .006 * rum(i * .8, j * .6) + (j === 6 ? .010 * rum(i * .9, 3) : 0), z + bo * .012]; }, 8, 6, { fuori: () => [0, 1, -1], m: (i, j) => [Math.min((6 - j) * .05, Math.min(i, 8 - i) * .036) + .001, (i + j) * .035], col: (i, j) => secco(V.per(C.zaino, 1.12), .16 - .05 * j + .4 * rum(i * .8, j * .6)) });
  cuoio(M, C.cuoio, .5); striscia(M, [[1.333, -.262], [1.300, -.288], [1.250, -.294], [1.190, -.293], [1.140, -.284], [1.095, -.275]].map(([y, z], k) => [-.080 + .002 * k, y, z]), k => k ? [0, 0, -1] : [0, .6, -1], .024, .0035);
  // la tanica dell'acqua, piccola, di lamiera stampata. La goccia bianca è per non sbagliarsi con la benzina
  { const N = V.n([.05, .13, -1]), U = V.n(V.x([0, 1, 0], N)), A = V.x(N, U), R = p => V.add(V.add(V.per(U, p[0]), A, p[1]), N, p[2]); M.con(V.add([.075, 1.214, -.288], N, .040), R, 1, () => {
    smalto(M, C.tanica, .5, .12); M.scatola([0, 0, 0], [.079, .108, .040], .013); const nerv = [[-1, -.1, 0], [-.45, 1, 1], [.45, 1, 1], [1, -.1, 0]]; for (const k of [1, -1]) striscia(M, [[-.060 * k, -.088, .0398], [.060 * k, .052, .0398]], () => [0, 0, 1], .019, .0050, { profilo: nerv }); striscia(M, [[-.060, .070, .0398], [.060, .070, .0398]], () => [0, 0, 1], .013, .0045, { profilo: nerv });
    M.mat([.33, .30, .23], .8, .4, 0, SMALTO); M.poli([[0, .030], [.009, .012], [.0135, -.002], [.0125, -.012], [.006, -.019], [-.006, -.019], [-.0125, -.012], [-.0135, -.002], [-.009, .012]].map(([x, y]) => [x + .046, y - .014, .0404]), [0, 0, 1]);
    ferro(M, .30, [.24, .23, .21], .40); M.tubo(morbida([[-.050, .104, 0], [-.046, .134, 0], [.010, .134, 0], [.016, .104, 0]], 2), .0062, 5, { aperto: true }); M.tornio([[.0165, -.006], [.0165, .010], [.0190, .011], [.0190, .020], [.0002, .023]], 8, [.052, .104, 0], V.n([.35, .94, 0]));
    // due cinghie la tengono contro lo zaino
    for (const [y, c] of [[.040, 0], [-.066, 1]]) { if (c) cintura(M); else cuoio(M, C.cuoio, .5); striscia(M, [[-.100, y, -.066], [-.0825, y, -.030], [-.0825, y, .030], [-.0715, y, .0455], [.0715, y, .0455], [.0825, y, .030], [.0825, y, -.030], [.100, y, -.066]], k => [[-1, 0, 0], [-1, 0, 0], [-1, 0, .1], [-.4, 0, 1], [.4, 0, 1], [1, 0, .1], [1, 0, 0], [1, 0, 0]][lim(k, 0, 7)], .024, .0035); fibbia(M, [c ? .030 : -.034, y, .0495], [0, 0, 1], [1, 0, 0], .024); } }); }
  // leva per le gomme, infilata di lato
  ferro(M, .55, [.17, .16, .15], .42); M.tubo(morbida([[.166, 1.060, -.205], [.162, 1.20, -.210], [.158, 1.36, -.214], [.156, 1.418, -.210], [.152, 1.442, -.190]], 2), t => t > .85 ? .0065 : .0085, 5); cuoio(M, C.cuoio, .55); for (const y of [1.115, 1.265]) striscia(M, [[.136, y, -.172], [.162, y + .002, -.190], [.177, y, -.210], [.158, y, -.234], [.134, y, -.246]], (k, p) => [p[0] - .13, 0, (p[2] + .21) * 1.2], .020, .003);
}
function coperta(M) { // una coperta da traslochi, arrotolata e legata sotto lo zaino: di notte nel deserto si gela
  M.pesi(() => [['vita', .62], ['bacino', .38]]); const c = [0, 1.010, -.198], R = ruota(0, .04, .045), r = .060, col = x => { const a = Math.abs(x); return (a > .150 && a < .172) || (a > .186 && a < .194) ? C.ocra : a > .172 && a < .186 ? C.panna : C.coperta; };
  M.con(c, R, 1, () => { lana(M, C.coperta); const X = [-.236, -.1945, -.1865, -.1725, -.1505, -.102, 0, .102, .1505, .1725, .1865, .1945, .236].flatMap(x => Math.abs(x) > .15 && Math.abs(x) < .2 ? [x - .0005, x + .0005] : [x]), n = X.length - 1, legato = x => 1 - .16 * camp(Math.abs(x), .102, .020), rr = (x, a) => (r + .0045 * giro(a, x * 12, 1.4, 3) + .004 * Math.sin(a * 2 + x * 9)) * legato(x) + (a > 3.6 && a < 4.1 ? .004 : 0);
    foglio(M, (i, j) => { const x = X[j], a = i / 11 * DUE, q = rr(x, a); return [x, Math.cos(a) * q, Math.sin(a) * q]; }, 11, n, { chiusa: true, fuori: p => [0, p[1], p[2]], m: (i, j) => [.1, 0], col: (i, j) => secco(col(X[j]), .10 * Math.cos(i / 11 * DUE) + .4 * rum(i * .5, X[j] * 12)) });
    for (const s of [1, -1]) foglio(M, (i, j) => { const a = i / 11 * DUE, t = [1, .78, .52, .02][j]; return [s * (.236 + [0, .006, -.006, .005, -.004][j] + .003 * rum(i, j)), Math.cos(a) * rr(.236 * s, a) * t, Math.sin(a) * rr(.236 * s, a) * t]; }, 11, 3, { chiusa: true, fuori: () => [s, 0, 0], m: (i, j) => [1 + ([0, .9, 2, 4][j] + i / 11) / 7, 0], col: (i, j) => V.per(C.coperta, [1.2, 1, .8, .5][j]) }); // la spirale dei giri la disegnano le pieghe della lana
    for (const x of [-.102, .102]) { cuoio(M, C.cuoio, .48); const P = [...Array(12)].map((_, i) => { const a = i / 12 * DUE; return [x + .003 * Math.sin(a), Math.cos(a) * (r * .84 + .006), Math.sin(a) * (r * .84 + .006)]; }); striscia(M, P, (k, p) => [0, p[1], p[2]], .024, .004, { chiusa: true }); const a = 262 * G; fibbia(M, [x, Math.cos(a) * (r * .84 + .012), Math.sin(a) * (r * .84 + .012)], [0, Math.cos(a), Math.sin(a)], [0, Math.sin(a), -Math.cos(a)], .024); } });
  M.pesi(pesiBusto); cuoio(M, C.cuoio, .5); for (const x of [-.10, .10]) striscia(M, [[x, 1.10, -.262], [x, 1.082, -.250], [x, 1.064, -.232]], () => [0, .6, -1], .020, .003);
}
function borraccia(M) { // una borraccia da campeggio con la sua fodera di feltro, sul fianco destro
  const a = -76 * G, d = V.n([Math.sin(a), .05, Math.cos(a)]), c = fetta(GONNA, a, .866, .042); M.pesi(() => [['bacino', .45], ['faldaD', .20], ['lemboD', .35]]); lana(M, [.076, .067, .046]); M.tornio([[.0003, -.026], [.052, -.024], [.073, -.014], [.078, 0], [.073, .015], [.050, .026], [.0003, .030]], 12, c, d);
  ferro(M, .3, [.42, .41, .38], .34); M.tornio([[.017, .070], [.015, .086]], 7, c, [0, 1, 0]); gomma(M, .035); M.tornio([[.019, .084], [.0195, .103], [.015, .107], [.0002, .107]], 7, c, [0, 1, 0]);
  cuoio(M, C.cuoio, .5); const l = V.n(V.x(d, [0, 1, 0])); striscia(M, [...Array(12)].map((_, k) => { const a = k / 12 * DUE; return V.add(V.add(c, l, Math.cos(a) * .0785), V.x(l, d), Math.sin(a) * .0785); }), (k, p) => V.sub(p, c), .020, .003, { chiusa: true });
  M.pesi(p => { const t = sm(.93, 1.02, p[1]); return [['bacino', .45 + .55 * t], ['faldaD', .20 * (1 - t)], ['lemboD', .35 * (1 - t)]]; }); for (const s of [1, -1]) { const v = busto(a - s * .10, 1.058, .018); striscia(M, [V.add(V.add(c, l, s * .073), [0, .03, 0]), V.add(V.add(c, l, s * .055), [0, .105, 0]), V.add(V.mix(V.add(c, l, s * .045), v, .72), [0, .03, 0]), v], () => d, .015, .003); }
}
function corda(M) { // una fune arrotolata sul fianco sinistro: per tirare fuori i mezzi dalla sabbia, e per calarsi
  M.pesi(p => { const t = sm(.90, 1.0, p[1]); return [['bacino', .4 + .6 * t], ['faldaS', .36 * (1 - t)], ['lemboS', .24 * (1 - t)]]; }); const r = caso(8);
  for (let k = 0; k < 4; k++) { const a = r() * 6, P = [], ry = .104 + r() * .020, rz = .050 + r() * .016, x0 = (k % 3) * .012, dy = r() * .014; for (let i = 0; i <= 12; i++) { const g = i / 12 * DUE + a, y = .884 - dy + Math.cos(g) * ry, z = -.092 + Math.sin(g) * rz * (1 - .25 * Math.cos(g)); P.push([.208 + x0 + (1.0 - y) * .10 + .004 * Math.sin(g * 3 + k) - Math.abs(z + .02) * .28, y, z]); } fune(M, P, .0083, 4); }
  M.mat(C.corda, .95, 2, 0, GOMMA); condotto(M, [[.224, .984, -.089, .018, .022], [.226, .966, -.089, .021, .026], [.228, .946, -.090, .021, .026], [.229, .930, -.090, .018, .022]], 7, 3, { m: (a, q) => [2, q / .0125 + a / DUE * .33], col: (a, t) => V.per(C.corda, .9 + .2 * Math.sin(a * 3)) }); // i giri che chiudono la matassa
  cuoio(M, C.cuoio, .55); striscia(M, [[.166, 1.055, -.082], [.200, 1.034, -.086], [.232, 1.006, -.089], [.250, .976, -.090], [.240, .950, -.090], [.212, .944, -.090]], k => [[1, .8, -.3], [1, .8, -.3], [1, .6, -.3], [1, .1, -.3], [.8, -.8, -.2], [.2, -1, -.1]][lim(k, 0, 5)], .024, .003);
}
function chiavi(M) { // due chiavi inglesi appese dietro al cinturone: dondolano con la falda
  const a = 152 * G, p = y => falda(a, y, 1, .034), su = p(.945), giu = p(.66), W = V.n(V.sub(giu, su)), U = V.n(V.sub([-1, 0, 0], V.per(W, -W[0]))), n = [Math.sin(a), 0, Math.cos(a)], gira = (g, k) => [V.add(V.per(U, Math.cos(g)), W, Math.sin(g) * k), V.add(V.per(W, Math.cos(g)), U, -Math.sin(g) * k)]; M.pesi(() => [['faldaS', .92], ['bacino', .08]]);
  ferro(M, .52, [.21, .20, .185], .42); const [U1, W1] = gira(.07, 1); M.piastra([[-.010, .046], [-.0085, .20], [-.016, .216], [-.030, .236], [-.032, .262], [-.021, .280], [-.013, .278], [-.012, .252], [.009, .246], [.014, .270], [.021, .272], [.030, .252], [.027, .232], [.015, .214], [.0085, .20], [.010, .046], [.020, .034], [.022, .016], [.012, .000], [-.012, .000], [-.022, .016], [-.020, .034]], .010, V.add(su, n, .006), U1, W1, { smusso: .0025 });
  ferro(M, .62, [.17, .15, .135], .45); const [U2, W2] = gira(-.13, 1); ritaglio(M, [[-.0085, .012], [-.0065, .146], [-.019, .166], [-.025, .188], [-.020, .214], [-.009, .218], [-.008, .197], [.004, .195], [.006, .220], [.016, .218], [.023, .192], [.020, .172], [.0085, .152], [.0095, .012], [.004, .002], [-.004, .002]], .009, V.add(su, n, -.007), U2, W2);
  cuoio(M, C.cuoio, .55); M.pesi(q => { const t = sm(.93, 1.0, q[1]); return [['bacino', t], ['faldaS', 1 - t]]; }); striscia(M, [busto(a, 1.055, .014), V.add(su, n, .016), V.add(su, V.add([0, -.050, 0], n, .018)), V.add(su, V.add([0, -.062, 0], n, -.004))], () => n, .032, .003);
}
/** Una tasca appesa al cinturone: p centro, a angolo attorno al corpo, w h d mezze misure, corpo e lembo = materiali */
function tasca(M, p, a, w, h, d, corpo, lembo) {
  M.con(p, ruota(-.08, a, 0), 1, () => { corpo(); condotto(M, [[0, -h, 0, w * .74, d * .52], [0, -h * .87, 0, w * .96, d * .87], [0, 0, 0, w, d], [0, h * .75, 0, w * .98, d * .87], [0, h * .87, 0, w * .83, d * .43]], 10, 4, { m: (g, q, L) => M.mm[3] === CUOIO ? [.5, 0] : [Math.min(q, L - q, Math.abs(Math.sin(g)) * .04) + .002, q + g * .04], piega: (g, t) => .0016 * Math.sin(g * 3 + t * 7), col: (g, t, q, k) => secco(M.col, k * 60) });
    lembo(); foglio(M, (i, j) => [(i - 2) * w * .533 * (j === 3 ? .82 : 1), [h * .83, h * .97, h * .50, -h * .14][j] - (j === 3 ? .010 * Math.cos((i - 2) * .8) : 0), [-d * .52, d * .43, d * 1.15, d * 1.20][j]], 4, 3, { fuori: () => [0, .4, 1], m: (i, j) => [i === 0 || i === 4 || j === 3 ? .02 : .5, (i + j) * .025] }); ottone(M); borchia(M, [0, -h * .07, d * 1.22], [0, 0, 1], .0065); });
}
function tascheEStracci(M) {
  // davanti a sinistra l'astuccio degli attrezzi che stava sotto la sella di una moto; dietro a destra una tasca di tela, per bulloni e pezzi piccoli
  M.pesi(() => [['bacino', .8], ['lemboS', .2]]); tasca(M, fetta(GONNA, 47 * G, .985, .030), 47 * G, .046, .060, .023, () => cuoio(M, C.cuoio, .5), () => cuoio(M, V.per(C.cuoio, 1.25), .5));
  M.pesi(() => [['bacino', .55], ['faldaD', .45]]); tasca(M, fetta(GONNA, 236 * G, .925, .036), 236 * G, .054, .070, .027, () => tela(M, V.per(C.zaino, .9), .9), () => cuoio(M, C.cuoio, .52)); cuoio(M, C.cuoio, .5); M.pesi(() => [['bacino', .9], ['faldaD', .1]]); for (const x of [-9, 9]) striscia(M, [busto((236 + x) * G, 1.058, .016), fetta(GONNA, (236 + x) * G, 1.020, .034), fetta(GONNA, (236 + x) * G, .985, .046), fetta(GONNA, (236 + x) * G, .945, .064)], (k, p) => [p[0], .2, p[2]], .018, .003);
  // davanti a destra lo straccio unto del meccanico, infilato nel cinturone
  M.pesi(q => { const t = sm(.92, 1.0, q[1]); return [['bacino', t], ['lemboD', 1 - t]]; }); lana(M, [.20, .165, .115]); foglio(M, (i, j) => { const g = (-37 + (i - 2) * mix(2.6, 6.2, j / 6) + 3 * Math.sin(j)) * G, y = 1.030 - j * .034 - .010 * Math.abs(i - 2) * (j === 6 ? 1.6 : .4); return y > 1.0 ? busto(g, 1.03 + (y - 1.0) * .3, .020) : falda(-g, y, 1, .016 + .010 * (i % 2)).map((x, k) => k ? x : -x); }, 4, 6, { fuori: () => [-.5, 0, 1], m: (i, j) => [j === 6 ? -.02 : Math.min(i, 4 - i) * .02 + .002, (i + j) * .02], col: (i, j) => V.per([.20, .165, .115], .55 + .45 * Math.abs(rum(i * .8, j * .7 + 2))) });
}

/** Tutto il pilota: { p, n, c, m, i, o, w } */
export function corpo(conta) {
  const M = new Pelle(); for (const f of [calzoni, maglia, giacca, mantellina, falde, rattoppi, maniche, mani, polso, stivali, casco, paraorecchie, occhiali, lampada, sciarpa, capoSciarpa, cinghie, copertone, zaino, coperta, borraccia, corda, chiavi, tascheEStracci]) { const k = M.i.length; M.zaino = [zaino, coperta, capoSciarpa].includes(f) ? 1 : 0; f(M); M.mx = 1; if (conta) conta(f.name, (M.i.length - k) / 3); }
  return M.fine();
}
