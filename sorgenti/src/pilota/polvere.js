// Il corpo del pilota: spolverino di tela cerata, casco di cuoio con le cornette, occhialoni, sciarpa rossa, un copertone sulla spalla, zaino e coperta.
// Metri, posa di costruzione (vedi scheletro.js). Angoli attorno al corpo: 0 = davanti, 90 = la sua sinistra, 180 = dietro.
// I 4 numeri di ogni vertice, letti da materiale.js: [ruvidità, A, B, tipo].
//   stoffa: A = metri dall'orlo o dalla cucitura più vicina (sotto zero: bordo sfilacciato), B = metri lungo la cucitura (servono per i punti)
//   cuoio:  A = da un bordo all'altro della striscia (0..1), B = metri lungo la striscia        ferro: A = metallo, B = ruggine, come sui mezzi
import { Pelle } from './pelle.js';
import { V, lim, mix, sm, curvaPunti, morbida, ruota } from '../attrezzi.js';
import { rum, caso } from '../rumore.js';

export const TELA = 0, FERRO = .25, CUOIO = .5, LENTE = .75, LANA = 1, OSSO = 1.25, GOMMA = 1.5, CORDA = 1.75;
const C = { // colori
  tela: [.066, .050, .034], fodera: [.060, .046, .034], calzoni: [.060, .064, .066], maglia: [.215, .195, .160], ghette: [.118, .099, .066], zaino: [.098, .100, .058],
  sciarpa: [.245, .040, .031], cuoio: [.070, .032, .017], casco: [.115, .047, .022], stivale: [.038, .024, .017], guanto: [.105, .058, .032], coperta: [.060, .082, .098], ocra: [.270, .145, .035], panna: [.270, .225, .155],
};
const G = Math.PI / 180, DUE = Math.PI * 2, segno = x => x < 0 ? -1 : 1, camp = (x, c, l) => Math.exp(-((x - c) / l) * ((x - c) / l));
/** Rumore morbido attorno al corpo: si richiude da solo dopo un giro. */
const giro = (a, y, k, seme) => rum(Math.cos(a) * k + seme, Math.sin(a) * k + y);

// ------------------------------------------------------------------ attrezzi da sarto
const tela = (M, col, ruv = .86) => M.mat(col, ruv, .2, 0, TELA), lana = (M, col) => M.mat(col, .95, .08, 0, LANA), cuoio = (M, col = C.cuoio, ruv = .52) => M.mat(col, ruv, .5, 0, CUOIO), ferro = (M, rug = .5, col = [.21, .20, .185], ruv = .42) => M.mat(col, ruv, .85, rug, FERRO), ottone = M => M.mat([.36, .24, .10], .34, .9, .22, FERRO), gomma = (M, k = .032) => M.mat([k, k * .96, k * .90], .82, 0, 0, GOMMA);
/** Un foglio a griglia. f(i, j) -> punto; op.fuori(p) = verso che deve guardare; op.m(i, j, p) -> [A, B]; op.col(i, j, p) -> colore; op.n: vedi griglia */
function foglio(M, f, ni, nj, op = {}) {
  const P = []; for (let i = 0; i <= ni; i++) { P.push([]); for (let j = 0; j <= nj; j++) P[i].push(f(i, j)); }
  const a = ni >> 1, b = nj >> 1, n = V.x(V.sub(P[Math.min(ni, a + 1)][b], P[Math.max(0, a - 1)][b]), V.sub(P[a][Math.min(nj, b + 1)], P[a][Math.max(0, b - 1)])), gira = V.p(n, op.fuori(P[a][b])) < 0, mm = M.mm;
  M.griglia((i, j) => P[i][j], ni, nj, { chiusa: op.chiusa, gira, colore: (i, j) => { if (op.m) { const [A, B] = op.m(i, j, P[i][j]); M.mm = [mm[0], A, B, mm[3]]; } return op.col ? op.col(i, j, P[i][j]) : M.col; } }); M.mm = mm;
}
/** Un condotto (manica, gamba, rotolo): tappe = [[x, y, z, larghezza, profondità], ...]; op.piega(angolo, t, s) = quanto sporge in più, in metri; s = metri dall'inizio */
function condotto(M, tappe, ni, nj, op = {}) {
  const T = tappe.map((q, k) => [k, q]), v = (c, t) => curvaPunti(T.map(([k, q]) => [k, q[c]]), t * (tappe.length - 1)), centro = t => [v(0, t), v(1, t), v(2, t)], A = []; let s = 0, prima = null; const dav = op.davanti || [0, 0, 1];
  for (let j = 0; j <= nj; j++) { const t = op.passo ? op.passo(j / nj) : j / nj, c = centro(t), d = V.n(V.sub(centro(Math.min(1, t + .02)), centro(Math.max(0, t - .02)))), u = V.n(V.x(dav, d)), w = V.x(d, u); if (prima) s += V.l(V.sub(c, prima)); prima = c; A.push({ c, u, w, a: v(3, t), b: v(4, t), t, s }); }
  const f = (i, j) => { const g = i / ni * DUE, q = A[j], k = op.piega ? op.piega(g, q.t, q.s) : 0, x = Math.sin(g), z = Math.cos(g); return V.add(V.add(q.c, q.u, x * (q.a + k)), q.w, z * (q.b + k)); };
  foglio(M, f, ni, nj, { chiusa: true, fuori: p => V.sub(p, A[nj >> 1].c), m: op.m && ((i, j) => op.m(i / ni * DUE, A[j].s, A[nj].s, i, j)), col: op.col && ((i, j, p) => op.col(i / ni * DUE, A[j].t, p)) }); return A;
}
/** Una striscia con il suo spessore (cinghie, bordi): N(k, p) = verso di fuori. op.chiusa per gli anelli, op.stringe(t) per la larghezza */
function striscia(M, pt, N, larga, sp = .004, op = {}) {
  const n = pt.length - (op.chiusa ? 0 : 1), S = [[-1, 0, 0], [-.88, 1, .06], [.88, 1, .94], [1, 0, 1]], g = k => op.chiusa ? pt[(k + pt.length) % pt.length] : pt[lim(k, 0, pt.length - 1)], L = [0]; for (let k = 1; k <= n; k++) L.push(L[k - 1] + V.l(V.sub(g(k), g(k - 1))));
  const nn = k => V.n(N(op.chiusa ? (k + pt.length) % pt.length : k, g(k)));
  foglio(M, (i, j) => { const t = V.n(V.sub(g(i + 1), g(i - 1))), u = nn(i), l = V.n(V.x(t, u)), w = larga / 2 * (op.stringe ? op.stringe(i / n) : 1); return V.add(V.add(g(i), l, S[j][0] * w), u, S[j][1] * sp); }, n, 3, { chiusa: op.chiusa, fuori: () => nn(n >> 1), m: (i, j) => [op.liscia ? .5 : S[j][2], L[i]] });
}
/** Fibbia: p = centro, N = fuori, T = lungo la cinghia, w = larghezza della cinghia */
function fibbia(M, p, N, T, w, met = ferro) {
  N = V.n(N); T = V.n(V.sub(T, V.per(N, V.p(T, N)))); const L = V.x(N, T), h = w * .62, a = w * .62, q = (u, v, k = .005) => V.add(V.add(V.add(p, L, u), T, v), N, k), e = [M.col, M.mm]; met(M, .35);
  const c = [[-a, -h], [a, -h], [a, h], [-a, h]], g = .0034 + w * .015; // un telaio con i bordi smussati e la sua linguetta
  for (let k = 0; k < 4; k++) { const e = c[k], f = c[(k + 1) % 4], z = 1 - g / a, y = 1 - g / h; foglio(M, (i, j) => { const [u, v] = i ? f : e; return j ? q(u * z, v * y, .0070) : q(u * 1.10, v * 1.10, .0015); }, 1, 1, { fuori: () => N }); }
  foglio(M, (i, j) => q((i - .5) * .0045, j ? h * 1.08 : -h, j ? .0095 : .0065), 1, 1, { fuori: () => N }); [M.col, M.mm] = e;
}
/** Borchia: come un bullone, ma con pochi triangoli */
const borchia = (M, p, n, r = .006) => M.tornio([[r, 0], [r * .92, r * .55], [r * .45, r * .95], [.0002, r]], 5, p, V.n(n));

// ------------------------------------------------------------------ le misure del corpo
const BUSTO = [[1.03, .154, .106, -.116], [1.10, .157, .111, -.120], [1.20, .170, .120, -.131], [1.30, .183, .126, -.143], [1.38, .188, .117, -.147], [1.43, .182, .099, -.138], [1.465, .160, .080, -.121], [1.495, .120, .064, -.100], [1.520, .082, .058, -.082], [1.545, .072, .054, -.074]];
const GONNA = [[.33, .300, .215, -.285], [.50, .262, .188, -.240], [.64, .238, .172, -.206], [.78, .216, .155, -.176], [.90, .192, .134, -.147], [.97, .170, .117, -.127], [1.045, .156, .107, -.117]];
const CAPO = [[1.545, .064, .070, -.070], [1.585, .070, .088, -.084], [1.62, .080, .099, -.100], [1.66, .087, .105, -.112], [1.70, .088, .106, -.116], [1.74, .081, .097, -.107], [1.77, .066, .079, -.088], [1.79, .043, .052, -.062], [1.80, .020, .026, -.036], [1.803, .001, -.004, -.006]];
/** Punto di una superficie fatta a fette ellittiche un po' squadrate: angolo, quota, distanza in più */
function fetta(tab, a, y, piu = 0, q = .90) { const [r, f, b] = [1, 2, 3].map(k => curvaPunti(tab.map(t => [t[0], t[k]]), y)), s = Math.sin(a), c = Math.cos(a), cz = (f + b) / 2, h = (f - b) / 2; return [segno(s) * Math.pow(Math.abs(s), q) * (r + piu), y, cz + segno(c) * Math.pow(Math.abs(c), q) * (h + piu)]; }
const normale = (tab, a, y) => { const da = V.sub(fetta(tab, a + .06, y), fetta(tab, a - .06, y)), dy = V.sub(fetta(tab, a, y + .008), fetta(tab, a, y - .008)); return V.n(V.x(dy, da).map(x => -x)); };
const busto = (a, y, piu = 0) => { const p = fetta(BUSTO, a, y); return piu ? V.add(p, fuoriB(a, y), piu) : p; }, fuoriB = (a, y) => { const n = normale(BUSTO, a, y), p = fetta(BUSTO, a, y); return V.p(n, [p[0], .02, p[2] + .015]) < 0 ? n.map(x => -x) : n; };
const capo = (a, y, piu = 0) => { const p = fetta(CAPO, a, y, 0, .96); return piu ? V.add(p, fuoriC(a, y), piu) : p; }, fuoriC = (a, y) => { const n = normale(CAPO, a, y), p = fetta(CAPO, a, y); return V.p(n, [p[0], p[1] - 1.68, p[2]]) < 0 ? n.map(x => -x) : n; };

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
    condotto(M, [[.074, 1.010, -.006, .058, .068], [.083, .965, -.004, .075, .090], [.094, .86, -.002, .087, .094], [.100, .72, .002, .077, .084], [.104, .59, .009, .068, .073], [.106, .50, .010, .066, .069], [.107, .425, -.002, .070, .073], [.109, .392, -.010, .062, .065], [.110, .345, -.016, .048, .051]], 11, 13, {
      piega: (a, t, q) => { const y = 1.010 - q, gin = camp(y, .50, .075), die = .5 - .5 * Math.cos(a); return .007 * giro(a, y * 9, 1.3, e) + gin * (.0065 * Math.sin(y * 120 + Math.sin(a) * 2.5) * (.35 + die)) + camp(y, .43, .035) * .005 * Math.sin(y * 170 + 3 * giro(a, y * 5, 1.2, e)) + camp(y, .87, .06) * .0055 * Math.sin(y * 110 + Math.sin(a) * 4 * (s)); },
      m: (a, q) => [Math.abs(Math.sin(a / 2 + .785 * 2)) * .15, q], col: (a, t, p) => V.per(C.calzoni, .85 + .4 * camp(p[1], .52, .07) * Math.max(0, Math.cos(a))) }); });
  // una toppa di cuoio, su un ginocchio solo
  M.mx = -1; M.pesi(pesiGamba('D')); cuoio(M, [.16, .092, .05], .7); foglio(M, (i, j) => { const a = mix(-52, 50, i / 5) * G, y = mix(.445, .575, j / 5) + .006 * Math.sin(i * 2.1), r = .0700 + .0055 * Math.cos(a) * (1 - .5 * Math.abs(j / 2.5 - 1)); return [.105 + Math.sin(a) * r, y, .010 + Math.cos(a) * (r + .003)]; }, 5, 5, { fuori: () => [0, 0, 1], m: (i, j) => [Math.min(i, 5 - i) < .5 || Math.min(j, 5 - j) < .5 ? .02 : .5, (i + j) * .025] }); M.mx = 1;
}
function maglia(M) { // si vede nell'apertura dello spolverino
  M.pesi(pesiBusto); tela(M, C.maglia, .92); foglio(M, (i, j) => { const a = mix(-66, 66, i / 6) * G, y = mix(1.03, 1.47, j / 7); return busto(a, y, -.016 - .008 * Math.abs(rum(i * .9, j * .8))); }, 6, 7, { fuori: () => [0, 0, 1], m: (i, j) => [Math.abs(i - 3) * .030 + .003, j * .062] });
}

// ------------------------------------------------------------------ lo spolverino
const apre = y => mix(17, 30, sm(1.06, 1.40, y)) * G + mix(0, 6, sm(1.36, 1.50, y)) * G; // mezza apertura davanti, sopra la cintura
function giacca(M) {
  M.pesi(pesiBusto); tela(M, C.tela, .74); const ni = 28, nj = 11;
  // corpetto: le pieghe vanno solo in dentro, così le cinghie ci stanno appoggiate sopra
  foglio(M, (i, j) => { const y = mix(1.03, 1.535, Math.pow(j / nj, .92)), a0 = apre(y), a = mix(a0, DUE - a0, i / ni), vita = 1 - sm(1.04, 1.17, y), die = camp(a, Math.PI, 1.2), asc = camp(Math.abs(a - Math.PI), 80 * G, .35) * camp(y, 1.30, .09);
    return busto(a, y, -.0035 - .006 * vita * (.5 + .5 * Math.sin(a * 13 + 2 * rum(a * 2, y * 9))) - .007 * asc * (.5 + .5 * Math.sin(y * 95 + a * 5)) - .006 * die * (.5 + .5 * Math.sin(y * 48 + Math.abs(a - Math.PI) * 5 + rum(a, 3) * 2)) * sm(1.05, 1.15, y) + .004 * rum(a * 2.3, y * 11)); }, ni, nj, { fuori: p => [p[0], 0, p[2]],
    m: (i, j, p) => { const k = Math.min(i, ni - i), c = Math.abs(i - ni / 2), l = Math.min(Math.abs(i - 7), Math.abs(i - ni + 7)); return [Math.min(k * .03, c * .034, l * .032), p[1]]; } });
  // risvolti: il bordo davanti piegato in fuori
  for (const s of [1, -1]) { M.mx = s; foglio(M, (i, j) => { const y = mix(1.055, 1.50, j / 8), a0 = apre(y) - .02, w = mix(.10, .50, sm(1.08, 1.42, y)) * (s > 0 ? 1 : .86), t = i / 2; return busto(a0 + w * t, y + (t ? -.012 * t * sm(1.3, 1.42, y) : 0), .006 + .010 * Math.sin(t * 2.6)); }, 2, 8, { fuori: p => [p[0], 0, .1], m: (i, j) => [(2 - i) * .03 + .001, j * .055], col: i => V.mix(C.tela, C.fodera, i ? .2 : .6) }); } M.mx = 1;
}
function mantellina(M) { // la falda staccata sulle spalle, dietro: consumata e strappata in basso
  M.pesi(pesiBusto); tela(M, V.per(C.tela, 1.10), .72); const ni = 16, nj = 5, fondo = a => 1.262 + .030 * Math.cos((a - Math.PI) * 1.6 + .5) + .022 * rum(a * 5.1, 4.2) + .012 * rum(a * 17, 1);
  foglio(M, (i, j) => { const a = mix(98, 262, i / ni) * G, t = j / nj, y = mix(1.492, fondo(a), t); return busto(a, y, .008 + .013 * t + .010 * t * Math.sin(a * 9 + 1.5) + .003 * rum(i * .8, j)); }, ni, nj, { fuori: () => [0, 0, -1], m: (i, j) => [j === nj ? -.016 : Math.min((nj - j) * .036, Math.min(i, ni - i) * .035 + .001), (i + j) * .03] });
}
/** Le due falde lunghe, aperte davanti e con lo spacco dietro */
const orlo = (a, s) => .385 - .045 * sm(100 * G, 170 * G, a) + .030 * rum(a * 2.1 + s * 3, 7.7) + .022 * rum(a * 7.3, s * 5.1) + (s > 0 ? .10 * camp(a, 140 * G, .10) + .03 * camp(a, 70 * G, .16) : .075 * camp(a, 95 * G, .08) + .05 * camp(a, 163 * G, .10));
function falda(a, y, s, piu = 0) { const u = (1.045 - y) / .67, e = s > 0 ? 0 : 1.7, on = Math.sin(a * 8.5 + e + 1.4 * rum(a * 1.3 + e, y * 1.8)) + .45 * Math.sin(a * 15 + e * 3 + y * 2.5), k = (.003 + .030 * Math.pow(lim(u, 0, 1), 1.1)) * on; return fetta(GONNA, a, y, k + piu + .005 * rum(a * 3 + e, y * 9)); }
function falde(M) {
  M.pesi(pesiGonna); const ni = 22, nj = 12; tela(M, C.tela, .74);
  M.due(s => { const spacco = v => Math.PI + mix(s > 0 ? .10 : .03, s > 0 ? -.16 : -.10, sm(.15, 1, v));
    foglio(M, (i, j) => { const v = j / nj, t = i / ni, a0 = mix(16, 50, Math.pow(v, .8)) * G + .05 * rum(v * 5, s * 3), a = mix(a0, spacco(v), t), y = mix(1.045, orlo(a, s), v); return falda(a, y, s, s > 0 ? .004 * t : -.004 * t); }, ni, nj, { fuori: p => [p[0], 0, p[2]],
      m: (i, j, p) => [j === nj ? -.022 : Math.min((nj - j) * .05, i * .035 + .001, (ni - i) * .035 + .001, Math.abs(i - 11) * .036), p[1] + i * .03], col: (i, j) => V.per(C.tela, 1 + .14 * rum(i * .4, j * .5 + s * 4)) }); });
}
function maniche(M) {
  M.due(s => { const l = s > 0 ? 'S' : 'D', e = s > 0 ? 1.3 : 6.8; M.pesi(pesiManica(l)); tela(M, C.tela, .74);
    condotto(M, [[.128, 1.474, -.018, .034, .040], [.148, 1.462, -.018, .058, .066], [.172, 1.446, -.019, .062, .073], [.200, 1.420, -.020, .066, .077], [.262, 1.358, -.022, .065, .074], [.325, 1.295, -.025, .061, .068], [.388, 1.232, -.025, .060, .065], [.450, 1.170, -.017, .058, .062], [.505, 1.115, -.009, s > 0 ? .046 : .054, s > 0 ? .048 : .057], [.536, 1.084, -.004, s > 0 ? .040 : .052, s > 0 ? .042 : .054]], 12, 14, {
      piega: (a, t, q) => { const gom = camp(q, .358, .065), sp = camp(q, .12, .05), pol = sm(.40, .52, q), da = .5 + .5 * Math.cos(a); return .005 * giro(a, q * 12, 1.2, e) + gom * .008 * Math.sin(q * 135 + Math.cos(a) * 2) * (.3 + da) + sp * .005 * Math.sin(q * 100 + a * 2) + pol * .007 * Math.sin(q * 150 + 2.4 * giro(a, 1, 1.3, e)); },
      m: (a, q, L, i) => [Math.min(Math.abs(q - .062) + .001, (i === 7 ? 0 : .04), L - q + .002), q + a * .06] });
    // toppe di cuoio sui gomiti
    cuoio(M, C.cuoio, .62); const R = V.x(dBr, [0, 0, 1]); foglio(M, (i, j) => { const u = mix(-1, 1, i / 4), w = mix(-1, 1, j / 4), a = u * .85, q = V.add(ARM[1], dBr, w * .062 * Math.sqrt(1 - .35 * u * u)); return V.add(V.add(q, [0, 0, -1], Math.cos(a) * .0735), R, Math.sin(a) * .070); }, 4, 4, { fuori: () => [0, 0, -1], m: (i, j) => [Math.min(i, 4 - i, j, 4 - j) ? .5 : .03, (i + j) * .03] });
    if (s < 0) { tela(M, V.mix(C.fodera, C.tela, .5), .85); condotto(M, [[.482, 1.138, -.012, .060, .063], [.487, 1.133, -.011, .066, .069], [.530, 1.090, -.004, .070, .073], [.537, 1.083, -.003, .064, .067], [.536, 1.084, -.004, .050, .052]], 11, 4, { piega: a => .004 * giro(a, 0, 1.4, 2), m: (a, q) => [Math.abs(q - .008), a * .06] }); } }); // un polsino rivoltato
}

// ------------------------------------------------------------------ mani
function mani(M) {
  M.due(s => { const l = s > 0 ? 'S' : 'D', Y = V.n([.11, -.11, .03]), X = V.n(V.sub([-1, -1, 0], V.per(Y, V.p([-1, -1, 0], Y)))), Z = V.x(X, Y), R = p => [0, 1, 2].map(k => X[k] * p[0] + Y[k] * p[1] + Z[k] * p[2]); M.rigido('mano' + l); cuoio(M, C.guanto, .60);
    M.con(ARM[2], R, 1, () => { // X = verso il palmo, Y = verso le dita, Z = verso il pollice
      condotto(M, [[0, -.030, 0, .024, .030], [0, .002, 0, .0215, .029], [.002, .030, .002, .0205, .038], [.002, .062, .001, .0185, .043], [.003, .090, 0, .0145, .041], [.004, .098, 0, .006, .034]], 10, 5, { m: () => [.5, 0] });
      for (const [z, L, r, w, sp] of [[.031, .076, .0112, .20, .10], [.0105, .084, .0116, .26, .02], [-.0105, .077, .0112, .33, -.05], [-.0305, .060, .0100, .42, -.15]]) { let p = [.001, .082, z], a = w * .45; const P = [p]; for (const [t, q] of [[.44, w * .7], [.31, .48], [.15, .42], [.08, .1]]) { p = V.add(p, [Math.sin(a), Math.cos(a) * Math.cos(sp), Math.cos(a) * Math.sin(sp)], L * t); P.push(p); a += q; } M.tubo(P, t => r * [1.02, 1.0, .94, .84, .30][Math.round(t * 4)], 5, { aperto: true }); }
      M.tubo([[.003, .018, .026], [.012, .044, .048], [.021, .066, .056], [.028, .084, .056], [.031, .091, .055]], t => [.017, .0145, .0125, .0110, .0040][Math.round(t * 4)], 5, { aperto: true });
      cuoio(M, V.per(C.guanto, .62), .7); foglio(M, (i, j) => [-.0135 - .0082 * Math.sin(i / 4 * 3.14) + .003 * (j === 2), mix(.058, .090, j / 2) - .004 * Math.cos(i / 4 * 6.28), mix(-.039, .040, i / 4)], 4, 2, { fuori: () => [-1, 0, 0], m: (i, j) => [j / 2, i * .02] }); // rinforzo sulle nocche
      M.pesi(([x, y, z]) => { const m = sm(-.075, .012, V.p(V.sub([Math.abs(x), y, z], ARM[2]), Y)); return [['mano' + l, m], ['gomito' + l, 1 - m]]; }); // la manopola veste l'avambraccio: rigida sulla mano, al volante si staccherebbe come un imbuto
      cuoio(M, V.per(C.guanto, .85), .66); condotto(M, [[0, -.112, 0, .064, .068], [0, -.106, 0, .0670, .0710], [0, -.055, 0, .054, .057], [0, -.010, 0, .029, .036], [0, .002, 0, .0255, .033]].map(q => s > 0 ? q : [q[0], Math.max(q[1], -.05 + (q[1] + .105) * .2), q[2], Math.min(q[3], .042), Math.min(q[4], .046)]), 11, 4, { m: (a, q, L) => [lim(q / .04, 0, .5), a * .05] });
    });
    if (s > 0) { M.pesi(pesiManica(l)); const d = V.n(V.sub(ARM[2], ARM[1])), u = V.n(V.x([0, 0, 1], d)), w = V.x(d, u); for (const k of [.64, .81]) { const c = V.mix(ARM[1], ARM[2], k), r = k > .7 ? .0555 : .0675, P = [...Array(11)].map((_, i) => V.add(V.add(c, u, Math.sin(i / 11 * DUE) * r), w, Math.cos(i / 11 * DUE) * (r + .003))); cuoio(M, C.cuoio, .5); striscia(M, P, (i, p) => V.sub(p, c), .019, .004, { chiusa: true }); const n = V.n(V.add(V.per(u, -.8), w, -.6)); fibbia(M, V.add(c, n, r + .006), n, V.x(d, n), .020); } } }); // il guanto sinistro è lungo, con due cinghie
}

// ------------------------------------------------------------------ stivali e ghette
const PIEDE = [[-.090, .020, .044, .034], [-.078, .032, .052, .030], [-.045, .036, .080, .026], [-.005, .038, .112, .024], [.035, .040, .094, .022], [.080, .046, .079, .022], [.120, .050, .071, .022], [.155, .047, .067, .022], [.180, .040, .060, .024], [.198, .024, .043, .027]]; // z, mezza larghezza, cima, fondo
function stivali(M) {
  M.due(s => { const l = s > 0 ? 'S' : 'D', pp = ([, , z]) => { const k = sm(.075, .130, z); return [['caviglia' + l, 1 - k], ['punta' + l, k]]; }, cx = z => .112 + .006 * sm(.02, .16, z) - .004 * sm(.12, .2, z); M.pesi(pp);
    cuoio(M, C.stivale, .46); const nz = 10; foglio(M, (i, j) => { const z = mix(PIEDE[0][0], PIEDE[9][0], j / nz), [w, h, b] = [1, 2, 3].map(k => curvaPunti(PIEDE.map(q => [q[0], q[k]]), z)), a = i / 10 * DUE, c = Math.cos(a), se = Math.sin(a), si = c < 0 ? segno(se) * Math.pow(Math.abs(se), .35) : se, y = (h + b) / 2 + (h - b) / 2 * (c > 0 ? Math.pow(c, .85) : c), gr = camp(z, .098, .035) * .0035 * Math.sin(z * 190) * Math.max(0, c); return [cx(z) + si * w * (c > .3 ? 1 - (c - .3) * .15 : 1), y + gr, z]; }, 10, nz, { chiusa: true, fuori: p => [p[0] - .112, p[1] - .05, 0], m: (i, j) => [.5, 0], col: (i, j) => V.per(C.stivale, j > 8 ? 1.5 : 1) });
    // mascherina di ferro sulla punta, scoperta dove il cuoio è finito (solo a destra); a sinistra una punta di cuoio cucita
    if (s < 0) ferro(M, .45, [.24, .22, .20], .38); else cuoio(M, V.per(C.stivale, 1.6), .5); foglio(M, (i, j) => { const z = mix(.142, .2005, Math.pow(j / 3, .8)), [w, h, b] = [1, 2, 3].map(k => curvaPunti(PIEDE.map(q => [q[0], q[k]]), Math.min(z, .198))), a = mix(-105, 105, i / 8) * G; return [cx(z) + Math.sin(a) * (w + .0025), (h + b) / 2 + (h - b) / 2 * Math.cos(a) + .0028 * Math.max(0, Math.cos(a)), z]; }, 8, 3, { fuori: () => [0, 1, .5], m: s < 0 ? () => [.85, .45] : (i, j) => [j ? .5 : .05, i * .015] });
    // suola e tacco
    gomma(M, .040); const suola = (z0, z1, y1, b) => { const n = z1 - z0 > .1 ? 6 : 2, P = []; for (let k = 0; k <= n; k++) { const z = mix(z0, z1, k / n), w = curvaPunti(PIEDE.map(q => [q[0], q[1]]), z) + .005; P.push([cx(z) + w, z]); } for (let k = n; k >= 0; k--) { const z = mix(z0, z1, k / n), w = curvaPunti(PIEDE.map(q => [q[0], q[1]]), z) + .005; P.push([cx(z) - w, z]); } const m = P.length;
        for (let k = 0; k < m; k++) { const a = P[k], c = P[(k + 1) % m], e = [c[1] - a[1], 0, a[0] - c[0]], o = V.p(e, [(a[0] + c[0]) / 2 - .113, 0, (a[1] + c[1]) / 2 - (z0 + z1) / 2]) < 0 ? V.per(e, -1) : e; M.poli([[a[0], y1(a[1]), a[1]], [c[0], y1(c[1]), c[1]], [c[0], b(c[1]), c[1]], [a[0], b(a[1]), a[1]]], o); }
        for (let k = 0; k < n; k++) { const Q = [P[k], P[k + 1], P[m - 2 - k], P[m - 1 - k]]; M.poli(Q.map(q => [q[0], b(q[1]), q[1]]), [0, -1, 0]); M.poli(Q.map(q => [q[0], y1(q[1]), q[1]]), [0, 1, 0]); } };
    const su = z => .026 + .010 * sm(.15, .2, z), giu = z => .003 + .013 * sm(.13, .2, z); suola(-.094, -.022, () => .034, () => 0); suola(-.022, .021, () => .030, () => .017); suola(.021, .1995, su, giu);
    for (let k = 0; k < 5; k++) { const z = .042 + k * .028, w = curvaPunti(PIEDE.map(q => [q[0], q[1]]), z) * .92, y = giu(z); for (const u of [1, -1]) M.poli([[cx(z) + u * w * .15, y - .002, z], [cx(z) + u * w, y - .002, z + .004], [cx(z) + u * w, y - .002, z + .015], [cx(z) + u * w * .15, y - .002, z + .011]], [0, -1, 0]); }
    // ghetta di tela: avvolta sullo stinco, chiusa da tre cinghie
    M.pesi(q => { const [, y, z] = q, k = 1 - sm(.075, .165, y), t = sm(.06, .12, z) * .6; return [['ginocchio' + l, 1 - k], ['caviglia' + l, k * (1 - t)], ['punta' + l, k * t]]; }); tela(M, C.ghette, .9); const e = s > 0 ? 2 : 9;
    const gh = [[.114, .046, .002, .056, .107], [.112, .075, .000, .054, .100], [.111, .108, -.014, .052, .074], [.110, .150, -.020, .052, .062], [.110, .230, -.026, .060, .069], [.109, .310, -.020, .066, .073], [.109, .374, -.014, .071, .076], [.109, .394, -.012, .066, .071]];
    condotto(M, gh, 12, 8, { davanti: [0, 0, 1], piega: (a, t, q) => .004 * giro(a, q * 14, 1.3, e) + camp(q, .085, .05) * .005 * Math.sin(q * 130 + Math.cos(a) * 1.5), m: (a, q, L, i) => [Math.min(q + .001, L - q + .001, Math.abs(i - (s > 0 ? 3 : 9)) * .032), q + a * .06] });
    for (const [k, y] of (s > 0 ? [.135, .235, .335] : [.150, .318]).entries()) { const [cxx, z, a, b] = [0, 2, 3, 4].map(c => curvaPunti(gh.map(q => [q[1], q[c]]), y)), P = [...Array(10)].map((_, i) => { const g = i / 10 * DUE; return [cxx + Math.sin(g) * (a + .006), y + .008 * Math.cos(g + k), z + Math.cos(g) * (b + .006)]; }); cuoio(M, C.cuoio, .5); striscia(M, P, (i, p) => [p[0] - cxx, 0, p[2] - z], .020, .0035, { chiusa: true }); const g = (62 + k * 5) * G; fibbia(M, [cxx + Math.sin(g) * (a + .009), y + .008 * Math.cos(g + k), z + Math.cos(g) * (b + .009)], [Math.sin(g), 0, Math.cos(g)], [Math.cos(g), 0, -Math.sin(g)], .020); }
    M.pesi(pp); cuoio(M, C.cuoio, .5); striscia(M, morbida([[.066, .030, -.012], [.058, .062, .018], [.080, .101, .044], [.112, .110, .052], [.146, .100, .044], [.167, .062, .018], [.160, .030, -.012]], 2), (k, p) => [p[0] - .112, p[1] - .045, .02], .020, .004); }); // staffa sul collo del piede
}

// ------------------------------------------------------------------ testa: casco, corna, occhialoni
const orloCasco = a => { const g = Math.abs(((a + Math.PI) % DUE + DUE) % DUE - Math.PI) / G; return mix(1.722, 1.592, sm(44, 74, g)) + .020 * sm(108, 132, g) - .012 * sm(145, 175, g); };
function casco(M) {
  M.rigido('testa'); cuoio(M, C.casco, .50); const ni = 22, nj = 9;
  foglio(M, (i, j) => { const a = i / ni * DUE, y1 = orloCasco(a), t = Math.min(1, j / (nj - 1)), y = mix(1.803, y1, Math.pow(t, 1.75)), g = Math.abs(a - Math.PI) / G, or = camp(g, 86, 17) * camp(y, 1.655, .030); return V.add(capo(a, y, j === nj ? .002 : .011), [Math.sin(a), 0, Math.cos(a)], .009 * or + .0022 * giro(a, y * 22, 1.8, 5) + (j === nj - 1 ? .003 : 0)); }, ni, nj, { chiusa: true, fuori: p => [p[0], 0, p[2]], m: (i, j) => [j >= nj - 1 ? .02 : .5, i * .024], col: (i, j) => V.per(C.casco, .92 + .22 * rum(i * .6, j * .7)) });
  M.mat([.030, .024, .020], .9, .2, 0, TELA); foglio(M, (i, j) => capo(mix(-78, 78, i / 8) * G, mix(1.60, 1.735, j / 3), .003), 8, 3, { fuori: () => [0, 0, 1] }); // il sottocasco scuro attorno agli occhi
  // la striscia in mezzo, cucita ai due lati, e la fascia sulla fronte
  cuoio(M, V.per(C.casco, .78), .48); { const P = []; for (const y of [1.728, 1.745, 1.765, 1.784, 1.798]) P.push(capo(0, y, .012)); P.push([0, 1.8155, -.005]); for (const y of [1.798, 1.784, 1.762, 1.735, 1.70, 1.665, 1.635, 1.605]) P.push(capo(Math.PI, y, .012)); striscia(M, P, (k, p) => V.sub(p, [0, 1.69, 0]), .038, .0035); }
  striscia(M, [...Array(9)].map((_, k) => { const a = mix(-56, 56, k / 8) * G; return capo(a, 1.728, .012); }), (k, p) => [p[0], .02, p[2]], .024, .004);
  // la cinghietta sotto il mento, slacciata, che ciondola
  M.rigido('testa'); cuoio(M, C.cuoio, .5); striscia(M, morbida([capo(84 * G, 1.632, .016), [.099, 1.598, .014], [.119, 1.565, .022], [.126, 1.538, .032], [.127, 1.514, .040]], 1), () => [1, .15, .1], .016, .003); fibbia(M, [.1295, 1.540, .032], [1, .1, .1], [0, 1, 0], .016, ottone); ferro(M, .3); borchia(M, capo(84 * G, 1.630, .018), [1, 0, 0], .007);
}
function corna(M) {
  M.rigido('testa'); const c = (s, pt, r, punta) => { M.mx = s; M.mat([.5, .42, .3], .5, 0, .3, OSSO); M.corno(pt, r, { seg: 8, anelli: 3, rilievo: .10, passi: 4, base: [.36, .29, .20], punta: [.055, .042, .032], forma: punta });
    // il cuoio cucito attorno alla base
    cuoio(M, V.per(C.casco, .70), .55); const d = V.n(V.sub(pt[1], pt[0])); M.tornio([[r * 2.05, -.014], [r * 2.0, -.004], [r * 1.35, .006], [r * 1.18, .017], [r * .95, .018]], 10, V.add(pt[0], d, .004), d); cuoio(M, C.panna, .8); M.tornio([[r * 1.24, .008], [r * 1.36, .0105], [r * 1.22, .013]], 8, V.add(pt[0], d, .004), d); M.mx = 1; };
  c(1, [[.074, 1.738, .012], [.108, 1.752, .012], [.138, 1.778, .016], [.150, 1.822, .028], [.143, 1.858, .044]], .0205); c(-1, [[.074, 1.738, .012], [.108, 1.750, .010], [.136, 1.774, .010], [.147, 1.808, .018]], .0205, t => t > .97 ? .04 : t > .90 ? .50 : mix(1, .60, t)); // la destra è spezzata
  ferro(M, .5, [.25, .18, .12]); const P = []; for (let k = 0; k <= 14; k++) { const a = k / 14 * DUE * 2, t = k / 14; P.push(V.add([-.1405, 1.783 + t * .012, .012], [Math.cos(a) * .0150, Math.sin(a) * .005, Math.sin(a) * .0150])); } M.tubo(P, .0016, 3, { aperto: true }); // filo di ferro che la tiene insieme
}
function occhialoni(M) {
  M.rigido('testa'); M.due(s => { const d = V.n([.24, -.02, 1]), c = [.0355, 1.672, .092];
    gomma(M, .045); M.tornio([[.0425, -.034], [.0425, -.012], [.034, -.006]], 13, c, d); // guarnizione contro il viso
    if (s > 0) ottone(M); else ferro(M, .55, [.20, .19, .18], .4); M.tornio([[.0365, -.008], [.0375, .004], [.0365, .013], [.0385, .0135], [.0385, .0195], [.0315, .0165]], 16, c, d);
    M.mat(s > 0 ? [.20, .105, .040] : [.13, .125, .105], .07, .5, 0, LENTE); M.tornio([[.0320, .0165], [.0200, .0202], [.0002, .0218]], 14, c, d);
    ferro(M, .4); for (const q of [60]) borchia(M, V.add(V.add(c, d, .010), [Math.cos(q * G) * .97, Math.sin(q * G), -.24 * Math.cos(q * G)], .037), [Math.cos(q * G), Math.sin(q * G), 0], .0032); });
  ferro(M, .5); M.tubo([[-.010, 1.676, .106], [0, 1.680, .112], [.010, 1.676, .106]], .0038, 5, { aperto: true });
  // l'elastico attorno al casco, con il regolatore dietro
  M.mat([.052, .046, .040], .8, .5, 0, CUOIO); const P = [[.0705, 1.674, .090]]; for (let k = 0; k <= 15; k++) { const a = mix(52, 308, k / 15) * G, y = 1.674 + .018 * Math.pow(Math.sin((a - 52 * G) * .703), 2); P.push(V.add(capo(a, y, .013), [Math.sin(a), 0, Math.cos(a)], .009 * camp(Math.abs(a - Math.PI) / G, 86, 20) + .002)); } P.push([-.0705, 1.674, .090]); striscia(M, P, (k, p) => [p[0], 0, p[2]], .027, .0035); fibbia(M, capo(205 * G, 1.690, .019), [Math.sin(205 * G), 0, Math.cos(205 * G)], [1, 0, .4], .027);
}

// ------------------------------------------------------------------ la sciarpa
function sciarpa(M) {
  // sul viso: dal collo fin sotto gli occhiali, tirata di sbieco
  lana(M, C.sciarpa); M.pesi(([, y]) => { const t = sm(1.545, 1.605, y); return [['testa', t], ['collo', 1 - t]]; });
  foglio(M, (i, j) => { const a = i / 20 * DUE, g = Math.abs(a - Math.PI) / G, fr = sm(95, 150, g), t = Math.min(1, j / 10), su = mix(1.612, 1.638, fr) + .016 * camp(g, 180, 16) + .004 * Math.sin(a * 3), y = mix(1.525, su, t), na = camp(g, 180, 17) * sm(1.585, 1.640, y), pg = Math.sin((y - a * .0065 * (a < Math.PI ? 1 : -1)) * DUE / .040 + 1.2 * giro(a, 2, .8, 1)); return capo(a, y, j === 11 ? .004 : .016 + .010 * fr * (1 - t) + .014 * na + .0095 * Math.pow(pg * .5 + .5, 1.6) + .003 * giro(a, y * 20, 1.5, 7)); }, 20, 11, { chiusa: true, fuori: p => [p[0], 0, p[2]], m: (i, j) => [1 + (j + i * .10 * (i < 10 ? 1 : 0) + (i >= 10 ? (20 - i) * .10 : 0)) * .10, i * .025], col: (i, j) => V.per(C.sciarpa, .86 + .20 * rum(i * .5, j * .8)) });
  // due giri attorno al collo, quello di sotto lento sul petto
  const anello = (yd, yf, rx, rd, rf, h, sp, seme, pesi) => { M.pesi(pesi); const ni = 18, nj = 9; foglio(M, (i, j) => { const a = i / ni * DUE, b = j / nj * DUE, da = .5 + .5 * Math.cos(a), y = mix(yd, yf, Math.pow(da, 1.4)) + .010 * Math.sin(a + seme), r = 1 + .24 * Math.sin(b * 3 + a * 2 + seme + 1.3 * giro(a, 0, .6, seme)), w = 1 + .28 * giro(a, 9, .8, seme), q = Math.cos(b) * sp * r * w, k = Math.sin(b) * h * r * w; return [Math.sin(a) * (rx + q), y + k - q * .35, -.012 + Math.cos(a) * (mix(rd, rf, da) + q)]; }, ni, nj, { chiusa: true, fuori: p => [-p[0], 0, -p[2] - .012], m: (i, j) => [1 + Math.abs(j - 4.5) * .22 + .16 * Math.sin(i / ni * DUE + seme), i * .03], col: (i, j) => V.per(C.sciarpa, .84 + .22 * rum(i * .4 + seme, j * .9)) }); };
  anello(1.545, 1.515, .092, .092, .108, .036, .027, 2.2, () => [['collo', .6], ['petto', .4]]); anello(1.512, 1.440, .118, .112, .124, .040, .029, 5.1, p => pesiBusto([p[0] * .6, p[1], p[2]]));
}
function capoSciarpa(M) { // il capo che pende dietro, sopra lo zaino: a riposo ci si appoggia, in corsa vola
  const pes = ([, y]) => { const a = 1 - sm(1.42, 1.52, y), b = 1 - sm(1.20, 1.33, y); return [['petto', 1 - a], ['sciarpa', a * (1 - b)], ['sciarpa2', a * b]]; }; M.pesi(pes);
  const via = (pt, w, ni, nj, seme) => { const c = morbida(pt, 6), q = t => { const x = t * (c.length - 1), i = Math.min(c.length - 2, x | 0); return V.mix(c[i], c[i + 1], x - i); }; let L = 0; const S = [0]; for (let j = 1; j <= nj; j++) S.push(L += V.l(V.sub(q(j / nj), q((j - 1) / nj))));
    foglio(M, (i, j) => { const t = j / nj, u = i / ni * 2 - 1, p = q(t), d = V.n(V.sub(q(Math.min(1, t + .03)), q(Math.max(0, t - .03)))), n = V.n(V.x(d, [1, 0, 0])), lar = w * mix(.44, 1, sm(0, .50, t)) * (1 + .10 * rum(t * 4, seme)), pg = mix(.010, .010, t) * Math.sin(u * 5.2 + seme + t * 2.2) + .007 * rum(u * 2 + seme, t * 7), giu = j === nj ? -.014 * rum(i * 1.7, seme) : 0; return V.add(V.add(V.add(p, [1, 0, 0], u * lar / 2 + .010 * rum(t * 5, seme + 3)), n, -pg), d, giu); }, ni, nj, { fuori: () => [0, .3, -1],
      m: (i, j) => [j === nj ? -.05 : j < nj - 2 ? .30 : (nj - j) * .05, i / ni * w], col: (i, j) => V.per(j === nj - 2 || j === nj - 4 ? V.mix(C.sciarpa, C.panna, .38) : C.sciarpa, .88 + .2 * rum(i * .6, j * .5 + seme)) }); };
  via([[-.050, 1.515, -.112], [-.062, 1.470, -.152], [-.074, 1.415, -.186], [-.080, 1.362, -.240], [-.084, 1.295, -.318], [-.087, 1.19, -.330], [-.090, 1.06, -.318], [-.094, .955, -.308]], .150, 9, 16, 1.4);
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
  // spallacci dello zaino
  M.due(s => { cuoio(M, C.cuoio, .5); const P = cinta(M, [[150, 1.25], [146, 1.38], [136, 1.460], [115, 1.494], [90, 1.506], [64, 1.494], [48, 1.462], [43, 1.39], [49, 1.29], [64, 1.205], [90, 1.145], [122, 1.12], [146, 1.12]], .036, .012, .005, { n: 2 }), q = P[s > 0 ? 15 : 16], r = P[s > 0 ? 16 : 17]; fibbia(M, V.add(q.p, q.n, .004), q.n, V.sub(r.p, q.p), .036); });
  // bandoliera di traverso, con le candele di scorta infilate davanti
  cuoio(M, V.per(C.cuoio, 1.35), .5); const B = [...Array(23)].map((_, k) => { const a = k / 22 * 360; return [a, 1.265 - .205 * Math.sin((a - 8) * G)]; }); cinta(M, B, .046, .018, .004, { chiusa: true, n: 1 });
  for (let k = 0; k < 5; k++) { const a = 40 - k * 17, y = 1.265 - .205 * Math.sin((a - 8) * G), n = fuoriB(a * G, y), p = busto(a * G, y, .024), giu = V.n(V.sub([-.45, -1, 0], V.per(n, V.p([-.45, -1, 0], n)))), o = V.add(p, n, .006); if (k === 3) continue; // ne manca una
    ferro(M, .35, [.30, .29, .27], .35); M.tornio([[.0050, .034], [.0056, .016], [.0092, .015], [.0092, .006]], 5, o, giu); M.mat([.34, .31, .27], .34, .5, 0, GOMMA); M.tornio([[.0002, -.034], [.0034, -.0335], [.0036, -.026], [.0064, -.0225], [.0070, .007]], 5, o, giu); cuoio(M, C.cuoio, .6); striscia(M, [-1, 0, 1].map(u => V.add(V.add(p, V.x(n, giu), u * .012), n, u ? 0 : .015)), (i, q) => V.add(n, V.sub(q, p), i === 1 ? 0 : 30), .016, .002, { liscia: true }); }
}
function copertone(M) { // un pezzo di copertone sulla spalla sinistra
  const o = [.176, 1.424, -.020], arco = [-46, 76], pesi = [['spallaS', .52], ['braccioS', .48]]; M.pesi(() => pesi); gomma(M, .036);
  const P = (g, z, h) => { const a = g * G, r = .098 - .030 * Math.pow(Math.abs(z), 2.6) + h; return [o[0] + Math.sin(a) * r, o[1] + Math.cos(a) * r * .97, o[2] + z * .084]; }, S = [[-1.10, -.044], [-1.05, -.006], [-.8, 0], [-.4, 0], [0, 0], [.4, 0], [.8, 0], [1.05, -.006], [1.10, -.044], [.95, -.026], [.4, -.013], [-.4, -.013], [-.95, -.026]], n = S.length, nj = 8;
  foglio(M, (i, j) => { const [z, h] = S[i % n], g = mix(arco[0], arco[1], j / nj) + 3 * rum(z * 3, j ? 5 : 1) * (j % nj ? 0 : 1); return P(g, z, h); }, n, nj, { chiusa: true, fuori: p => V.sub(p, o), m: () => [0, 0] });
  for (const [g, d] of [[arco[0], -1], [arco[1], 1]]) for (const [a, b, c, e] of [[0, 1, 2, 12], [2, 3, 11, 12], [3, 4, 10, 11], [4, 5, 10, 10], [5, 6, 9, 10], [6, 7, 8, 9]]) { const t = V.n([Math.cos(g * G) * d, -Math.sin(g * G) * d, 0]); M.poli([a, b, c, e].filter((x, k, L) => L.indexOf(x) === k).map(i => { const [z, h] = S[i]; return P(g + 3 * rum(z * 3, d < 0 ? 1 : 5), z, h); }), t); }
  // i tasselli del battistrada
  gomma(M, .024); const tass = (g0, g1, z0, z1, sk) => { const h = .0095, b = [[g0, z0], [g1, z0], [g1, z1], [g0, z1]].map(([g, z]) => [g + sk * Math.abs(z), z]), T = b.map(([g, z]) => P(mix(g, (g0 + g1) / 2 + sk * Math.abs((z0 + z1) / 2), .10), mix(z, (z0 + z1) / 2, .08), h)), B = b.map(([g, z]) => P(g, z, -.002)), c = V.per(T.reduce((s, p) => V.add(s, p)), .25), nn = V.sub(c, [o[0], o[1], c[2]]); M.poli(T, nn); for (let k = 0; k < 4; k++) { const l = (k + 1) % 4, m = V.per(V.add(B[k], B[l]), .5); M.poli([T[k], T[l], B[l], B[k]], V.sub(m, V.per(B.reduce((s, p) => V.add(s, p)), .25))); } };
  for (let r = 0; r < 6; r++) { const g = -25 + r * 16; tass(g, g + 10.5, -.90, -.50, 9); tass(g + 4, g + 14, -.43, -.05, 9); tass(g - 1, g + 9.5, .05, .43, 9); tass(g + 3, g + 13.5, .50, .90, 9); }
  // piattina bullonata vicino al collo e cinghia attorno al braccio
  ferro(M, .55, [.20, .18, .16]); striscia(M, [-1.02, -.5, 0, .5, 1.02].map(z => P(-36, z, .001)), (k, p) => [p[0] - o[0], p[1] - o[1], 0], .026, .004, { liscia: true }); for (const z of [-.72, 0, .72]) borchia(M, P(-36, z, .004), [Math.sin(-36 * G), Math.cos(-36 * G), 0], .0085);
  M.pesi(pesiManica('S')); const c = V.add(ARM[0], dBr, .150), u = V.x([0, 0, 1], dBr), R = [...Array(12)].map((_, i) => V.add(V.add(c, u, Math.sin(i / 12 * DUE) * .073), [0, 0, 1], Math.cos(i / 12 * DUE) * .083)); cuoio(M, C.cuoio, .48); striscia(M, R, (i, p) => V.sub(p, c), .030, .0045, { chiusa: true }); const b = V.n([.5, .5, -.75]); fibbia(M, V.add(V.add(V.add(c, u, V.p(u, b) * .079), [0, 0, 1], b[2] * .092), [0, 0, 0]), b, V.x(dBr, b), .030);
}
const SACCO = [[1.070, .100, -.170, -.236], [1.082, .128, -.152, -.262], [1.12, .138, -.147, -.276], [1.20, .136, -.148, -.276], [1.27, .130, -.152, -.268], [1.305, .118, -.156, -.258], [1.322, .085, -.170, -.240]], sacco = (a, y, piu = 0) => { const p = fetta(SACCO, a, y, piu, .52); p[0] += .012; return p; };
function zaino(M) {
  M.pesi(() => [['petto', .78], ['vita', .22]]); tela(M, C.zaino, .92); const ni = 18, nj = 8;
  foglio(M, (i, j) => { const a = i / ni * DUE, y = mix(1.070, 1.322, j / nj); return sacco(a, y, .006 * giro(a, y * 13, 1.6, 4) + .005 * Math.sin(y * 70 + 3 * giro(a, y * 3, 1, 8)) * camp(a, Math.PI, 1.4)); }, ni, nj, { chiusa: true, fuori: p => [p[0], 0, p[2] + .21], m: (i, j) => [Math.min(Math.abs(i - 5), Math.abs(i - 13)) * .03, j * .03] });
  { const c = [.012, 1.069, -.203]; for (let k = 0; k < 10; k++) M.poli([c, sacco(k / 10 * DUE, 1.071), sacco((k + 1) / 10 * DUE, 1.071)], [0, -1, 0]); }
  // il coperchio, con due cinghie
  tela(M, V.per(C.zaino, 1.12), .9); const PR = [[1.300, -.150], [1.334, -.166], [1.342, -.205], [1.332, -.250], [1.300, -.284], [1.250, -.291], [1.196, -.290]]; foglio(M, (i, j) => { const [y, z] = PR[Math.min(j, 6)], u = i / 8 * 2 - 1, bo = Math.pow(Math.abs(u), 4); return [.012 + u * .147 + .004 * rum(j, i), y - bo * .020 + .006 * rum(i * .8, j * .6) + (j === 6 ? .010 * rum(i * .9, 3) : 0), z + bo * .012]; }, 8, 6, { fuori: () => [0, 1, -1], m: (i, j) => [Math.min((6 - j) * .05, Math.min(i, 8 - i) * .036) + .001, (i + j) * .035] });
  for (const x of [-.066, .080]) { cuoio(M, C.cuoio, .5); striscia(M, [[1.333, -.262], [1.300, -.290], [1.250, -.297], [1.190, -.296], [1.140, -.286], [1.095, -.276]].map(([y, z], k) => [x + .002 * k, y, z]), k => k ? [0, 0, -1] : [0, .6, -1], .024, .004); fibbia(M, [x + .006, 1.178, -.300], [0, .1, -1], [0, 1, 0], .024); }
  // un vecchio fanalino rosso, per farsi vedere nella polvere
  const f = [.018, 1.258, -.290], d = V.n([.05, .12, -1]); ferro(M, .5, [.26, .25, .23], .3); M.tornio([[.034, -.006], [.0345, .006], [.031, .011], [.027, .008]], 12, f, d); M.mat([.150, .010, .007], .16, .1, 0, LENTE); M.tornio([[.0275, .008], [.019, .0150], [.0002, .018]], 12, f, d);
  // leva per le gomme, infilata di lato
  ferro(M, .55, [.17, .16, .15], .42); M.tubo(morbida([[.166, 1.060, -.205], [.162, 1.20, -.210], [.158, 1.36, -.214], [.156, 1.418, -.210], [.152, 1.442, -.190]], 2), t => t > .85 ? .0065 : .0085, 5); cuoio(M, C.cuoio, .55); for (const y of [1.115, 1.265]) striscia(M, [[.136, y, -.172], [.162, y + .002, -.190], [.177, y, -.210], [.158, y, -.234], [.134, y, -.246]], (k, p) => [p[0] - .13, 0, (p[2] + .21) * 1.2], .020, .003);
}
function coperta(M) { // il rotolo di coperta a righe, legato sotto lo zaino
  M.pesi(() => [['vita', .62], ['bacino', .38]]); const c = [0, 1.010, -.198], R = ruota(0, .04, .045), r = .060, col = x => { const a = Math.abs(x); return (a > .150 && a < .172) || (a > .186 && a < .194) ? C.ocra : a > .172 && a < .186 ? C.panna : C.coperta; };
  M.con(c, R, 1, () => { lana(M, C.coperta); const X = [-.236, -.1945, -.1865, -.1725, -.1505, -.122, -.102, -.080, 0, .080, .102, .122, .1505, .1725, .1865, .1945, .236].flatMap(x => Math.abs(x) > .15 && Math.abs(x) < .2 ? [x - .0005, x + .0005] : [x]), n = X.length - 1, legato = x => 1 - .16 * camp(Math.abs(x), .102, .020), rr = (x, a) => (r + .0045 * giro(a, x * 12, 1.4, 3) + .004 * Math.sin(a * 2 + x * 9)) * legato(x) + (a > 3.6 && a < 4.1 ? .004 : 0);
    foglio(M, (i, j) => { const x = X[j], a = i / 11 * DUE, q = rr(x, a); return [x, Math.cos(a) * q, Math.sin(a) * q]; }, 11, n, { chiusa: true, fuori: p => [0, p[1], p[2]], m: (i, j) => [.1, 0], col: (i, j) => V.per(col(X[j]), .9 + .16 * rum(i * .5, X[j] * 12)) });
    for (const s of [1, -1]) foglio(M, (i, j) => { const a = i / 11 * DUE, t = [1, .78, .52, .02][j]; return [s * (.236 + [0, .006, -.006, .005, -.004][j] + .003 * rum(i, j)), Math.cos(a) * rr(.236 * s, a) * t, Math.sin(a) * rr(.236 * s, a) * t]; }, 11, 3, { chiusa: true, fuori: () => [s, 0, 0], col: (i, j) => V.per(j === 2 ? V.per(C.coperta, .35) : C.coperta, j === 1 ? 1.35 : 1) });
    for (const x of [-.102, .102]) { cuoio(M, C.cuoio, .48); const P = [...Array(12)].map((_, i) => { const a = i / 12 * DUE; return [x + .003 * Math.sin(a), Math.cos(a) * (r * .84 + .006), Math.sin(a) * (r * .84 + .006)]; }); striscia(M, P, (k, p) => [0, p[1], p[2]], .024, .004, { chiusa: true }); const a = 262 * G; fibbia(M, [x, Math.cos(a) * (r * .84 + .012), Math.sin(a) * (r * .84 + .012)], [0, Math.cos(a), Math.sin(a)], [0, Math.sin(a), -Math.cos(a)], .024); } });
  M.pesi(pesiBusto); cuoio(M, C.cuoio, .5); for (const x of [-.10, .10]) striscia(M, [[x, 1.10, -.262], [x, 1.082, -.250], [x, 1.064, -.232]], () => [0, .6, -1], .020, .003);
}
function borraccia(M) { // sul fianco destro
  const c = [-.226, .862, -.088]; M.pesi(() => [['bacino', .45], ['faldaD', .33], ['lemboD', .22]]); const d = V.n([-1, .05, -.42]); lana(M, [.085, .088, .058]); M.tornio([[.0003, -.026], [.052, -.024], [.073, -.014], [.078, 0], [.073, .015], [.050, .026], [.0003, .030]], 14, c, d);
  ferro(M, .3, [.42, .41, .38], .34); M.tornio([[.017, .070], [.015, .086], [.0002, .087]], 7, c, [0, 1, 0]); gomma(M, .035); M.tornio([[.0002, .084], [.019, .084], [.0195, .103], [.015, .107], [.0002, .107]].slice(1), 7, c, [0, 1, 0]);
  cuoio(M, C.cuoio, .5); const l = V.n(V.x(d, [0, 1, 0])); striscia(M, [...Array(14)].map((_, k) => { const a = k / 14 * DUE; return V.add(V.add(c, l, Math.cos(a) * .0785), V.x(l, d), Math.sin(a) * .0785); }), (k, p) => V.sub(p, c), .020, .003, { chiusa: true });
  M.pesi(p => { const t = sm(.93, 1.02, p[1]); return [['bacino', .45 + .55 * t], ['faldaD', .33 * (1 - t)], ['lemboD', .22 * (1 - t)]]; }); for (const s of [1, -1]) striscia(M, [V.add(V.add(c, l, s * .073), [0, .03, 0]), V.add(V.add(c, l, s * .055), [.020, .105, 0]), V.add(V.add(c, l, s * .04), [.054, .160, .006]), V.add(V.add(c, l, s * .035), [.062, .195, .010])], () => d, .015, .003);
}
function corda(M) { // matassa sul fianco sinistro
  M.pesi(p => { const t = sm(.90, 1.0, p[1]); return [['bacino', .4 + .6 * t], ['faldaS', .36 * (1 - t)], ['lemboS', .24 * (1 - t)]]; }); M.mat([.33, .255, .150], .92, 0, 0, CORDA); const r = caso(8);
  for (let k = 0; k < 3; k++) { const a = r() * 6, P = [], ry = .098 + r() * .016, rz = .052 + r() * .014, x0 = (k % 2) * .013, dy = r() * .012; for (let i = 0; i <= 12; i++) { const g = i / 12 * DUE + a, y = .890 - dy + Math.cos(g) * ry, z = -.092 + Math.sin(g) * rz * (1 - .25 * Math.cos(g)); P.push([.206 + x0 + (1.0 - y) * .10 + .004 * Math.sin(g * 3 + k) - Math.abs(z + .02) * .28, y, z]); } M.tubo(P, .0088, 4, { aperto: true }); }
  M.tubo(morbida([[.200, .985, -.125], [.222, .965, -.088], [.206, .985, -.052]], 2), .0075, 4); cuoio(M, C.cuoio, .55); striscia(M, [[.166, 1.055, -.080], [.200, 1.030, -.086], [.214, .985, -.089], [.232, .955, -.090], [.214, .945, -.090]], (k, p) => [1, k < 2 ? .8 : 0, -.3], .022, .003);
}
function chiave(M) { // la chiave inglese, appesa dietro alla cintura: dondola con la falda
  const a = 152 * G, p = y => falda(a, y, 1, .030), su = p(.945), giu = p(.66), W = V.n(V.sub(giu, su)), U = V.n(V.sub([-1, 0, 0], V.per(W, -W[0]))); M.pesi(() => [['faldaS', .92], ['bacino', .08]]); ferro(M, .38, [.30, .29, .27], .36);
  const c = [[-.010, .046], [-.0085, .20], [-.016, .216], [-.030, .236], [-.032, .262], [-.021, .280], [-.013, .278], [-.012, .252], [.009, .246], [.014, .270], [.021, .272], [.030, .252], [.027, .232], [.015, .214], [.0085, .20], [.010, .046], [.020, .034], [.022, .016], [.012, .000], [-.012, .000], [-.022, .016], [-.020, .034]]; M.piastra(c, .010, su, U, W, { smusso: .0025 });
  cuoio(M, C.cuoio, .55); M.pesi(q => { const t = sm(.93, 1.0, q[1]); return [['bacino', t], ['faldaS', 1 - t]]; }); const n = [Math.sin(a), 0, Math.cos(a)]; striscia(M, [busto(a, 1.055, .014), V.add(su, n, .010), V.add(su, V.add([0, -.050, 0], n, .012)), V.add(su, V.add([0, -.062, 0], n, -.004))], () => n, .028, .003);
}
function tascheEStracci(M) {
  // tasca di cuoio sul cinturone, davanti a sinistra
  M.pesi(() => [['bacino', .8], ['lemboS', .2]]); cuoio(M, C.cuoio, .5); const a = 47 * G, p = fetta(GONNA, a, .985, .030), R = ruota(-.08, a, 0);
  M.con(p, R, 1, () => { condotto(M, [[0, -.060, 0, .034, .012], [0, -.052, 0, .044, .020], [0, 0, 0, .046, .023], [0, .045, 0, .045, .020], [0, .052, 0, .038, .010]], 10, 4, { m: () => [.5, 0] }); cuoio(M, V.per(C.cuoio, 1.25), .5); foglio(M, (i, j) => [(i - 2) * .0245 * (j === 3 ? .82 : 1), [.050, .058, .030, -.008][j] - (j === 3 ? .010 * Math.cos((i - 2) * .8) : 0), [-.012, .010, .0265, .0275][j]], 4, 3, { fuori: () => [0, .4, 1], m: (i, j) => [i === 0 || i === 4 || j === 3 ? .04 : .5, (i + j) * .025] }); ottone(M); borchia(M, [0, -.004, .028], [0, 0, 1], .006); });
  // straccio unto infilato nella cintura, dietro a destra
  M.pesi(q => { const t = sm(.92, 1.0, q[1]); return [['bacino', t], ['faldaD', 1 - t]]; }); lana(M, [.20, .165, .115]); foglio(M, (i, j) => { const g = (207 + (i - 2) * mix(2.6, 6.2, j / 6) + 3 * Math.sin(j)) * G, y = 1.030 - j * .038 - .010 * Math.abs(i - 2) * (j === 6 ? 1.6 : .4); return y > 1.0 ? busto(g, 1.03 + (y - 1.0) * .3, .014) : falda(g, y, -1, .018 + .010 * (i % 2)); }, 4, 6, { fuori: () => [0, 0, -1], m: (i, j) => [j === 6 ? -.02 : Math.min(i, 4 - i) * .02 + .002, (i + j) * .02], col: (i, j) => V.per([.20, .165, .115], .55 + .45 * Math.abs(rum(i * .8, j * .7 + 2))) });
}

/** Tutto il pilota: { p, n, c, m, i, o, w } */
export function corpo(conta) {
  const M = new Pelle(); for (const f of [calzoni, maglia, giacca, mantellina, falde, maniche, mani, stivali, casco, corna, occhialoni, sciarpa, capoSciarpa, cinghie, copertone, zaino, coperta, borraccia, corda, chiave, tascheEStracci]) { const k = M.i.length; M.zaino = [zaino, coperta, capoSciarpa].includes(f) ? 1 : 0; f(M); M.mx = 1; if (conta) conta(f.name, (M.i.length - k) / 3); }
  return M.fine();
}
