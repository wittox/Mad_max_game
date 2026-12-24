// Le cose sparse lungo le strade: donatori spogliati, segnavia, pompa, falò, officina, barriere, rampe. Ogni forma si ripete più volte (dove, lo decide terreno.js).
//
// La storia è quella di MONDO.md. Qui passava un'autostrada che portava al mare: è rimasto quello che le stava accanto, e chi vive qui lo usa per altro.
//  - I DONATORI (relitto, furgone, utilitaria, pattuglia, campagna, coupe, autobus) sono le auto da cui vengono i pezzi dei mezzi: a ognuno manca quello che adesso gira addosso a qualcun altro.
//  - Tutto è ferro, ruggine e polvere: la vernice resta a chiazze dove il sole è arrivato meno. Niente corrente: semafori, lampioni e colonnine sono morti, la luce la fa solo il fuoco (fuochi).
//  - Origine a terra al centro dell'oggetto, davanti +Z. Pali e basi scendono sotto terra, perché il terreno non è mai piatto del tutto. Le carcasse stanno un po' più in basso: il terreno ci entra dentro e fa da sabbia.
//  - basso è quello che il gioco usa per tutti gli oggetti: lo studio lo legge da qui, così le foto somigliano al gioco.
import { Modello, TIPO, V, lim, mix, sm, morbida, ruota, versoY } from '../attrezzi.js';
import { caso, rum, fbm } from '../rumore.js';
import { foglio, grecata, trave, putrella, asta, fune, dado, dadi, cerchio, pneumatico, bidone, sasso, ritaglio, scritta, blocco, tronco } from '../grandi.js';
import { relitto, gusciRelitto, fiancoBus, coda, sedileDi, sedileBus } from '../recupero/carrozzeria.js';
import { guardrail, terminaleGuardrail, segnale, semaforo, newJersey, lampione, gancio, scaletta, telo } from '../recupero/strada.js';

// ------------------------------------------------------------------ colori e materiali
const TAU = 6.28318, MEZZO = Math.PI / 2, X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], ORIGINALE = .11, LUM = [.33, .52, .15];
const BIANCO = [.36, .315, .235], ROSSO = [.30, .045, .026], STRACCIO = [.24, .026, .017], SCIALBO = [.215, .165, .110], TELA = [.20, .155, .105], CUOIO = [.09, .05, .028];
/** Colore cotto dal sole: q quanto se n'è andato (0 nuovo, 1 grigio) */
const stinto = (c, q = .5) => { const l = V.p(c, LUM); return V.mix(c, [l * 1.06 + .012, l + .010, l * .86 + .008], q); };
/** Vernice vecchia. posti.js dà a ogni copia una tinta diversa moltiplicando le vernici di tipo 0: qui il tipo è .11, che per il materiale è sempre vernice ma resta fuori dalla tinta */
const tinta = (M, c, rug = .44, q = .5) => M.mat(stinto(c, q), .66, 0, rug * .66, ORIGINALE);
/** Ferro vecchio, quasi nero, con la ruggine a chiazze. k: più chiaro o più scuro */
const ferro = (M, k = 1, rug = .46) => M.mat(V.per([.050, .041, .034], k), .66, .5, rug, TIPO.FERRO), acciaio = (M, k = 1, rug = .30) => M.mat(V.per([.17, .16, .145], k), .50, .8, rug, TIPO.FERRO), lucido = (M, rug = .22) => M.mat([.56, .54, .50], .24, 1, rug, TIPO.FERRO), ottone = (M, k = 1) => M.mat(V.per([.42, .28, .10], k), .36, .9, .16, TIPO.FERRO), bruciato = M => M.mat([.030, .023, .019], .85, .35, .50, TIPO.FERRO);
const osso = (M, c, k = 1) => M.mat(V.per(c, k), .93, 0, 0, TIPO.OSSO), legno = (M, k = 1) => osso(M, [.135, .098, .068], k), cemento = (M, k = 1) => osso(M, [.30, .262, .212], k), asfalto = (M, k = 1) => osso(M, [.098, .088, .080], k), scuro = M => osso(M, [.022, .018, .015]), vetro = (M, k = 1) => M.mat(V.per([.060, .068, .062], k), .12, .1, 0, TIPO.GOMMA), tela = (M, c = TELA, k = 1) => M.stoffa(V.per(c, k), .95), sabbia = M => M.mat([.275, .132, .056], .97, 0, 0, TIPO.OSSO);

// ------------------------------------------------------------------ attrezzi di questo file
/** Quarant'anni di sole e di sabbia su quello che è già disegnato in M dal vertice "da" in poi. zona(p) dice dove la vernice è sopravvissuta (null: dappertutto), il resto diventa ferro bruciato; plastica, stoffa e vetri si spengono.
 *  op: seme, zona, q quanto è stinta la vernice (.45), rug quanta ruggine le è rimasta sotto (.44), k ferro più chiaro o più scuro */
function invecchia(M, da, op = {}) {
  const s = op.seme ?? 1, n0 = M.p.length / 3, q0 = op.q ?? .45, P = i => [M.p[i * 3], M.p[i * 3 + 1], M.p[i * 3 + 2]], C = M.c.slice(), T = Array.from({ length: n0 }, (_, i) => M.m[i * 4 + 3]);
  const nudo = p => V.per(V.mix([.040, .035, .031], [.092, .049, .031], sm(-.28, .28, fbm(p[0] * 1.7 + s, p[2] * 1.5 + p[1] * 2.3 + 7, 2))), (1 + .5 * rum(p[0] * .8 + 9, p[2] * .8 + p[1] * .6 + s)) * (op.k ?? 1));
  const dai = (i, c, m) => { for (let j = 0; j < 3; j++) M.c[i * 3 + j] = c[j]; if (m) for (let j = 0; j < 4; j++) M.m[i * 4 + j] = m[j]; };
  const nuovo = (i, viva) => { const p = P(i), c = C.slice(i * 3, i * 3 + 3), l = V.p(c, LUM); if (!viva) return [V.per(nudo(p), l < .09 ? .8 : 1), [.66, .5, .48, TIPO.FERRO]]; const k = sm(-.32, .08, fbm(p[0] * 1.3 + s * 3.1 + p[1] * .7, p[2] * 1.3 + p[1] * 1.6 + s, 2)); return [V.mix(nudo(p), stinto(c, q0), k), [mix(.80, .62, k), 0, mix(.20, op.rug ?? .44, k) - .10 * sm(.7, .2, p[1]), ORIGINALE]]; };
  for (let i = da; i < n0; i++) { const t = T[i], c = C.slice(i * 3, i * 3 + 3), l = V.p(c, LUM); if (t > .6 && t < 1.1) dai(i, [l * .5 + .018, l * .48 + .018, l * .42 + .016], [.32, 0, 0, TIPO.GOMMA]); else if (t > .3) dai(i, V.per(V.mix(c, [l * 1.05, l * .98, l * .86], .6), .72)); else if (t > .2) { dai(i, V.per(V.mix(c, [l * 1.12, l * .95, l * .80], .5), .62)); M.m[i * 4 + 2] = Math.min(M.m[i * 4 + 2], .48); } }
  // il materiale cambia triangolo per triangolo, sul bordo dei pannelli: un vertice in comune si sdoppia
  const fatti = new Map(); for (let q = 0; q < M.i.length; q += 3) { const t = [M.i[q], M.i[q + 1], M.i[q + 2]]; if (t[0] < da || T[t[0]] > .2) continue; const viva = !op.zona || op.zona(V.per(V.add(V.add(P(t[0]), P(t[1])), P(t[2])), 1 / 3)) ? 1 : 0; t.forEach((i, j) => { const k = i * 2 + viva; let d = fatti.get(k); if (d === undefined) { d = i; if (fatti.has(i * 2 + 1 - viva)) { d = M.p.length / 3; M.p.push(...P(i)); M.n.push(...M.n.slice(i * 3, i * 3 + 3)); M.c.push(0, 0, 0); M.m.push(0, 0, 0, 0); } fatti.set(k, d); dai(d, ...nuovo(i, viva)); } M.i[q + j] = d; }); }
}
/** Ultima passata su lamiere e serbatoi, la stessa del distributore ma più forte, perché qui le lamiere sono grandi e in pieno sole: la vernice è spenta e impolverata, la ruggine è scura e non arancio vivo */
function sole(M) {
  for (let i = 0; i < M.p.length / 3; i++) { const j = i * 3, t = M.m[i * 4 + 3]; if (t < .2) { const l = M.c[j] * .3 + M.c[j + 1] * .55 + M.c[j + 2] * .15; M.m[i * 4 + 2] = M.m[i * 4 + 2] * .40 - .08; for (let q = 0; q < 3; q++) M.c[j + q] = mix(M.c[j + q], l * [1.08, .97, .80][q], .25) * .80; } else if (t < .4 && M.m[i * 4 + 2] > .4) M.m[i * 4 + 2] *= .66; }
}
/** Il modello di f dopo quella passata */
const opaco = f => { const M = f(); sole(M); return M; };
/** Disegna f (di solito un pezzo del magazzino, fatto per sembrare in uso) e lo invecchia */
const vecchio = (M, f, op) => { const da = M.p.length / 3; f(); invecchia(M, da, op); };
/** Mette in M il modello S già finito, spostato in o e girato di R */
function monta(M, S, o = [0, 0, 0], R = p => p) { const b = M.p.length / 3; for (let i = 0; i < S.p.length; i += 3) { M.p.push(...V.add(R(S.p.slice(i, i + 3)), o)); M.n.push(...R(S.n.slice(i, i + 3))); } for (const x of S.c) M.c.push(x); for (const x of S.m) M.m.push(x); for (const i of S.i) M.i.push(i + b); }
/** Deforma tutto quello che f disegna: F porta un punto in un altro e le normali seguono. Così una botta piega insieme lamiera, bulloni e cornice */
function storci(M, F, f) { const t = M.tr; let u = [0, 0, 0]; const P = p => F(u = p), N = n => { const h = .002, o = F(u), d = k => V.sub(F(u.map((x, j) => x + (j === k ? h : 0))), o), a = d(0), b = d(1), c = d(2); return V.n(V.add(V.add(V.per(V.x(b, c), n[0]), V.x(c, a), n[1]), V.x(a, b), n[2])); }; M.tr = t ? { p: p => t.p(P(p)), n: n => t.n(N(n)) } : { p: P, n: N }; f(); M.tr = t; }
/** Botte: [[punto, spinta, raggio], ...] */
const botte = B => p => { let q = p; for (const [c, s, r] of B) { const k = V.l(V.sub(p, c)) / r; if (k < 1) q = V.add(q, s, (1 - k * k) ** 2); } return q; };
/** Il primo punto già disegnato che un raggio incontra partendo da o nel verso d (null se non incontra niente): serve per appoggiare o piantare le cose in una lamiera storta */
function tocca(M, o, d) {
  let m = 1e9; const q = k => [M.p[k * 3], M.p[k * 3 + 1], M.p[k * 3 + 2]];
  for (let i = 0; i < M.i.length; i += 3) { const a = q(M.i[i]), u = V.sub(q(M.i[i + 1]), a), w = V.sub(q(M.i[i + 2]), a), h = V.x(d, w), e = V.p(u, h); if (Math.abs(e) < 1e-9) continue; const s = V.sub(o, a), x = V.p(s, h) / e, g = V.x(s, u), y = V.p(d, g) / e, t = V.p(w, g) / e; if (x >= 0 && y >= 0 && x + y <= 1 && t > .001 && t < m) m = t; }
  return m < 1e8 ? V.add(o, d, m) : null;
}
/** Corda, cavo o tubo di gomma che passa per i punti */
const corda = (M, P, r = .016, n = 3, seg = 4) => M.tubo(n > 1 ? morbida(P, n) : P, r, seg, { aperto: true });
/** Catena di maglie piatte messe una di taglio e una di piatto (12 triangoli l'una): pt punti, l lunghezza di una maglia, s spessore */
function catenella(M, pt, l = .10, s = .013) {
  const P = morbida(pt, 8), L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + V.l(V.sub(P[i], P[i - 1]))); const tot = L[L.length - 1], n = Math.max(1, Math.round(tot / (l * .72))), a = t => { let k = 1; while (k < P.length - 1 && L[k] < t) k++; return V.mix(P[k - 1], P[k], lim((t - L[k - 1]) / (L[k] - L[k - 1] || 1), 0, 1)); }; osso(M, [.085, .062, .048]); let u = [1, 0, 0];
  for (let k = 0; k < n; k++) { const c = a((k + .5) / n * tot), d = V.n(V.sub(a(Math.min(tot, (k + 1) / n * tot)), a(k / n * tot))); u = V.n(V.add(u, d, -V.p(u, d))); if (V.l(u) < .5) u = V.n(V.x(d, [.3, .2, 1])); const w = k % 2 ? V.x(d, u) : u, N = V.x(d, w), giro = q => [[1, .55], [0, 1], [-1, .55], [-1, -.55], [0, -1], [1, -.55]].map(([x, y]) => V.add(V.add(c, w, x * (l * .30 - q)), d, y * (l * .5 - q))), A = giro(0), B = giro(s); for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; M.poli([A[i], A[j], B[j], B[i]], N); } }
}
/** Coppa di una ruota: tenuta lucida, manda lampi di sole */
const coppa = (M, c, n, r = .17, rug = .30) => { M.mat([.37, .35, .31], .30, 1, rug + .06, TIPO.FERRO); M.tornio([[r, 0], [r * .96, .024], [r * .62, .036], [r * .50, .020], [.0004, .042]], 10, c, V.n(n)); };
/** Sassi che tengono fermo qualcosa: elenco di [x, z, raggio, quota] */
const sassi = (M, L, seme = 1) => L.forEach(([x, z, r, y], k) => { osso(M, [.235, .130, .076], .85 + .3 * ((k * .37 + seme * .21) % 1)); sasso(M, [x, y ?? r * .28, z], r, seme * 13 + k); });
/** Sabbia portata dal vento contro un fianco: da a a b, scende verso fuori, alta h e larga l. Il bordo va sotto terra quasi piano, così non si vede dove finisce */
function duna(M, a, b, fuori, h, l, seme = 1, n = 10) {
  const F = V.n(fuori); sabbia(M); M.griglia((i, j) => { const t = i / n, k = Math.sin(t * Math.PI) ** .8, q = j / 5, largo = l * (.35 + .65 * k) * (1 + .22 * rum(t * 4.3 + seme, 2.7)), alto = h * k * (1 + .35 * rum(t * 3.1, seme * 1.7)), p = V.add(V.mix(a, b, t), F, largo * q - .10); return [p[0], alto * (1 - q) ** 1.7 * (1 - .10 * q) + .03 * rum(p[0] * 2.2, p[2] * 2.2) * (1 - q) - .05 * q ** 2 - (k < .05 ? .06 : 0), p[2]]; }, n, 5, { gira: V.x(V.sub(b, a), F)[1] < 0 });
}
/** Striscia di stoffa strappata che sventola (rossa, STRACCIO, solo dove vuol dire "qui si passa": rampa, cartello, segnavia; altrove SCIALBO): p attacco, u verso della larghezza, d verso in cui la tira il vento */
export function straccio(M, p, u, d, larga, lunga, col, seme) {
  const D = V.n(d), U = V.n(V.add(u, D, -V.p(u, D))), N = V.n(V.x(U, D)), giu = .30 + .16 * (1 + rum(seme * 1.7, 4)); M.stoffa(col, .95);
  M.griglia((i, j) => { const t = j / 6, w = i / 4 - .5, frangia = 1 - .42 * Math.abs(rum(i * 2.3 + seme * 5, seme * 1.3)) * (i % 2 ? 1.5 : .6), a = lunga * t * (.62 + .38 * frangia), o = lunga * (.105 * Math.sin(t * 7.5 + seme * 2 + w * 2.2) * t ** .7 + .05 * Math.sin(w * 9 + seme) * t), s = larga * w * (1 - .30 * t - .22 * Math.sin(t * 5 + seme)); return V.add(V.add(V.add(V.add(p, U, s), D, a), N, o), Y, -giu * lunga * t * t + .06 * lunga * Math.sin(t * 6 + seme) * t); }, 4, 6, { colore: (i, j) => V.per(col, .72 + .30 * rum(i * 1.7 + seme, j * 1.1) + .30 * (1 - j / 6)) });
}
/** Telo appeso per il bordo di sopra, con le pieghe e l'orlo strappato: p angolo in alto a sinistra visto da davanti, u verso della larghezza, n verso di chi guarda */
function tenda(M, p, u, n, largo, alto, col, seme, k = 7) { tela(M, col); M.griglia((i, j) => { const s = i / k, t = j / 4, o = (.030 + .05 * t) * Math.sin(s * 2.2 * k + seme + t * .8) + .10 * t * t; return V.add(V.add(V.add(p, u, largo * (s + .05 * t * Math.sin(seme + s * 3))), Y, -alto * t * (1 - (j === 4 ? .20 * Math.abs(rum(s * 5 + seme, 1.3)) : 0)) - .05 * Math.sin(s * Math.PI) * (1 - t)), n, o); }, k, 4, { gira: true }); }
/** Cassetta di legno a doghe: c centro della base, g giro */
const cassetta = (M, c, g, k = 1.2, coperta = false) => { legno(M, k); M.con(c, ruota(0, g, 0), 1, () => { for (const s of [1, -1]) for (const h of [.05, .19]) { trave(M, [-.24, h, s * .17], [.24, h, s * .17], .018, .10, Y); trave(M, [s * .24, h, -.17], [s * .24, h, .17], .018, .10, Y, false); } if (coperta) trave(M, [-.26, .25, 0], [.26, .25, 0], .38, .02, Y); }); };
/** Tanica da venti litri con la croce stampata sui fianchi: c centro, r rotazione */
const tanica = (M, c, r = null, col = [.10, .045, .030]) => M.con(c, r, 1, () => { tinta(M, col, .46, .35); ritaglio(M, [[-.165, -.20], [.165, -.20], [.165, .13], [.10, .20], [-.165, .20]], .16, [0, 0, 0], [0, 0, 1], Y); for (const s of [1, -1]) for (const g of [1, -1]) M.poli([[-.13, -.15 * g - .012], [-.13, -.15 * g + .012], [.12, .12 * g + .012], [.12, .12 * g - .012]].map(([z, y]) => [s * .084, y, z]), [s, .2, 0]); for (const x of [-.045, .045]) trave(M, [x, .235, -.12], [x, .235, .04], .020, .016, Y); trave(M, [0, .215, -.12], [0, .215, -.10], .11, .05, Y); trave(M, [0, .215, .02], [0, .215, .04], .11, .05, Y); ottone(M, .7); M.tornio([[.030, 0], [.030, .030], [.0004, .034]], 6, [0, .165, .135], V.n([0, 1, .8])); });
/** Barattolo o vasetto: base c, raggio r, alto h */
const vaso = (M, c, r, h, lati = 6) => M.tornio([[r, 0], [r, h * .8], [r * .8, h * .88], [r * .8, h], [.0004, h]], lati, c, Y);
/** Sacco di sabbia coricato: c centro, g giro, lungo circa 50 cm */
function saccone(M, c, g, seme, k = 1) { const r = caso(seme * 31 + 3), n = 6, S = [[-.27, .035, .050], [-.21, .085, .125], [0, .098, .150], [.20, .088, .130], [.27, .040, .055]], a = r() * .02; tela(M, [.215, .160, .100], k * (.85 + .3 * r())); M.con(c, ruota(0, g, (r() - .5) * .12), 1, () => { M.griglia((i, j) => { const [x, h, b] = S[j], t = (i + .5) / n * TAU, y = Math.sin(t) * h; return [x, y < 0 ? y * .75 : y + a * Math.cos(x * 9), Math.cos(t) * b]; }, n, 4, { chiusa: true, gira: true }); for (const s of [-1, 1]) M.poli(Array.from({ length: n }, (_, i) => { const t = (i + .5) / n * TAU; return [s * .27, Math.sin(t) * .038, Math.cos(t) * .052]; }), [s, 0, 0]); }); }
/** Lastra di asfalto o di cemento rimasta in mezzo alla sabbia: C contorno [x, -z] in senso antiorario, su quota della faccia. I bordi lunghi si spezzano da soli, come fa davvero */
function lastra(M, C, su = .05, sotto = .5, seme = 1) {
  const r = caso(seme * 61 + 5), P = C.flatMap((a, i) => { const b = C[(i + 1) % C.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / .62)); return Array.from({ length: n }, (_, k) => k ? [mix(a[0], b[0], (k + .5 * (r() - .5)) / n) - (b[1] - a[1]) / l * .16 * (r() - .5), mix(a[1], b[1], (k + .5 * (r() - .5)) / n) + (b[0] - a[0]) / l * .16 * (r() - .5)] : a); });
  ritaglio(M, P, su + sotto, [0, (su - sotto) / 2, 0], X, [0, 0, -1], { retro: false });
}
/** Riga dipinta per terra, mangiata dal vento: da a a b [x, z], larga w, spezzata in n pezzi */
function riga(M, a, b, w, y, seme, n = 3, col = [.36, .32, .25]) {
  const r = caso(seme * 91 + 7), d = V.n([b[0] - a[0], 0, b[1] - a[1]]), s = [d[2], 0, -d[0]], P = (t, k) => V.add([mix(a[0], b[0], t), y, mix(a[1], b[1], t)], s, k * w / 2); osso(M, col);
  for (let k = 0; k < n; k++) { const t0 = (k + .12 * r()) / n, t1 = (k + 1 - .12 * r()) / n, e = () => .74 + .26 * r(); M.poli([P(t0, -e()), P(t0 + .02, e()), P(mix(t0, t1, .55), e() * 1.02), P(t1, e()), P(t1 - .03, -e()), P(mix(t0, t1, .4), -e())], Y); }
}
/** Crepa per terra che passa per i punti [x, z], larga w al centro */
function crepa(M, L, y, w = .035) { scuro(M); const n = L.length - 1, P = L.map(([x, z], k) => { const a = L[Math.max(0, k - 1)], b = L[Math.min(n, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), h = w / 2 * (k && k < n ? .6 + .4 * ((k * .7) % 1) : .08); return [[x - (b[1] - a[1]) / l * h, y, z + (b[0] - a[0]) / l * h], [x + (b[1] - a[1]) / l * h, y, z - (b[0] - a[0]) / l * h]]; }); for (let k = 0; k < n; k++) M.poli([P[k][0], P[k + 1][0], P[k + 1][1], P[k][1]], Y); }
/** Chiazza ferma sopra una lastra (sabbia, o olio se c'è un colore): centro [x, z], raggi a e b */
const chiazza = (M, x, z, a, b, y, seme, col) => { col ? osso(M, col) : sabbia(M); M.poli(Array.from({ length: 11 }, (_, k) => { const t = k / 11 * TAU, q = 1 + .42 * rum(Math.cos(t) * 1.6 + seme * 3, Math.sin(t) * 1.6); return [x + Math.cos(t) * a * q, y, z + Math.sin(t) * b * q]; }), Y); };
/** Lettere a mascherina, due triangoli a tratto: [x0, y0, x1, y1] in quadretti, alte 6 */
const TRATTI = {
  A: [[0, 0, 1.5, 6], [3, 0, 1.5, 6], [.7, 2.1, 2.3, 2.1]], B: [[0, 0, 0, 6], [.4, 5.5, 2.5, 5.5], [.4, 3, 2.5, 3], [.4, .5, 2.5, .5], [3, 3.4, 3, 5.1], [3, .9, 3, 2.6]], C: [[0, .8, 0, 5.2], [.5, 5.5, 3, 5.5], [.5, .5, 3, .5]], E: [[0, 0, 0, 6], [.4, 5.5, 3, 5.5], [.4, 3, 2.6, 3], [.4, .5, 3, .5]], F: [[0, 0, 0, 6], [.4, 5.5, 3, 5.5], [.4, 3, 2.6, 3]],
  I: [[1.5, 0, 1.5, 6]], M: [[-.2, 0, -.2, 6], [3.2, 0, 3.2, 6], [-.2, 6, 1.5, 2.6], [3.2, 6, 1.5, 2.6]], N: [[0, 0, 0, 6], [3, 0, 3, 6], [0, 6, 3, 0]], O: [[0, .8, 0, 5.2], [3, .8, 3, 5.2], [.6, 5.5, 2.4, 5.5], [.6, .5, 2.4, .5]], R: [[0, 0, 0, 6], [0, 5.5, 3, 5.5], [3, 3, 3, 5.5], [0, 3, 3, 3], [1.4, 3, 3.1, 0]],
  S: [[.4, 5.5, 3, 5.5], [0, 3.4, 0, 5.1], [.4, 3, 2.6, 3], [3, .9, 3, 2.6], [0, .5, 2.6, .5]], T: [[1.5, 0, 1.5, 5], [0, 5.5, 3, 5.5]], Z: [[0, 5.5, 3, 5.5], [2.8, 5.2, .2, .8], [0, .5, 3, .5]], 7: [[0, 5.5, 3, 5.5], [2.9, 5.2, 1, 0]],
};
/** Scritta centrata nell'origine sul piano XY, faccia +Z, alta h. op: manca (numeri dei tratti che non ci sono più), taglio [x0, y0, x1, y1] tiene solo quello che sta nel rettangolo, w larghezza dei tratti in quadretti */
function mascherina(M, testo, h, op = {}) {
  const k = h / 6, w = (op.w ?? .92) / 2 * k, passo = c => c === 'I' ? 2.5 : c === 'M' ? 4.9 : c === ' ' ? 2.6 : 4.4, tot = [...testo].reduce((a, c) => a + passo(c), 0); let x = -tot / 2, n = 0;
  const mezzo = (P, i, v, g) => P.flatMap((a, j) => { const b = P[(j + 1) % P.length], p = (a[i] - v) * g, q = (b[i] - v) * g, o = p >= 0 ? [a] : []; if (p * q < 0) o.push(V.mix(a, b, p / (p - q))); return o; });
  for (const c of testo) { const c0 = x + passo(c) / 2 - 1.5; x += passo(c); for (const [a, b, d, e] of TRATTI[c] || []) { if ((op.manca || []).includes(n++)) continue; const p = [(c0 + a) * k, (b - 3) * k, 0], q = [(c0 + d) * k, (e - 3) * k, 0], t = V.n(V.sub(q, p)), m = V.per([-t[1], t[0], 0], w); let P = [V.add(p, m, -1), V.add(q, m, -1), V.add(q, m), V.add(p, m)]; if (op.taglio) { const [x0, y0, x1, y1] = op.taglio; for (const [i, v, g] of [[0, x0, 1], [0, x1, -1], [1, y0, 1], [1, y1, -1]]) P = mezzo(P, i, v, g); } if (P.length > 2) M.poli(P, Z); } }
}

// ------------------------------------------------------------------ donatori: la scocca del magazzino, spogliata e bruciata dal sole, e attorno quello che racconta com'è finita
/** Dove la vernice è rimasta: sulle portiere (e sulla fiancata del furgone), il resto è ferro. Coordinate della scocca, prima di girarla */
const fianco = (x, z0, z1, y1) => p => Math.abs(p[0]) > x && p[2] > z0 && p[2] < z1 && p[1] < y1, ZONE = { taxi: fianco(.70, -1.0, .84, .85), pattuglia: fianco(.70, -1.04, .88, .85), furgone: fianco(.70, -2.0, .62, 1.62), coupe: fianco(.70, -1.0, .60, .72), campagna: fianco(.70, -.30, .82, 1.0), utilitaria: fianco(.52, -.32, .62, .84) };
/** op: quelle di relitto(), più posa e giro */
function scocca(M, d, op) { const S = new Modello(); relitto(S, d, op); invecchia(S, 0, { seme: op.seme, zona: ZONE[d], k: op.k, q: op.q, rug: op.rug }); monta(M, S, op.posa, ruota(...op.giro || [])); }
/** I suoi blocchi solidi, con la stessa posa */
const solidi = (d, posa, giro = []) => gusciRelitto(d).map(b => b.map(p => V.add(ruota(...giro)(p), posa)));
/** Tre pali legati in cima: per tirare su un motore o tenere una pentola. cima, piedi: punti */
function treppiede(M, cima, piedi, r = .036) { piedi.forEach((p, k) => { ferro(M, 1.1 + .3 * k, .5); const d = V.n(V.sub(cima, p)); asta(M, p, V.add(V.add(cima, d, .22), [0, 0, 0]), r * (1 - .1 * k), 6); }); tela(M, [.17, .125, .080]); for (const h of [-.05, 0, .05]) M.tornio([[r * 2.0, -.022], [r * 2.35, 0], [r * 2.0, .022]], 7, V.add(cima, Y, h), V.n([.1 * h, 1, .06])); }

// taxi: qui hanno tirato fuori il motore. Il treppiede con la catena è rimasto; il motore, il cofano, le ruote e due portiere girano addosso a qualcun altro
const TAXI = { posa: [0, -.14, -.40], giro: [.012, 0, -.035] };
function taxi() {
  const M = new Modello(), cima = [.03, 2.72, .98]; scocca(M, 'taxi', { seme: 2, senza: ['ruote', 'portieraSx', 'cofano'], ...TAXI });
  treppiede(M, cima, [[1.42, -.25, .55], [-1.34, -.25, .35], [-.12, -.25, 2.62]]); ferro(M, 1.6); trave(M, [.03, 2.60, .98], [.03, 2.40, .98], .13, .11, Z); catenella(M, [[.03, 2.42, .98], [.035, 1.9, .99], [.03, 1.32, .985]], .13, .018); corda(M, [[.09, 2.44, 1.0], [.14, 1.6, 1.05], [.12, .98, 1.04], [.16, 1.5, 1.0]], .014, 3, 3); vecchio(M, () => M.con([.03, 1.34, .985], ruota(0, .5, 0), 1, () => gancio(M, { det: .5, fune: 0 })));
  // il sedile di chi ci ha lavorato, la cassetta dei bulloni, l'olio colato
  vecchio(M, () => M.con([1.62, .15, -.95], ruota(-.10, 1.95, .05), 1, () => sedileDi(M, 'taxi', { det: .5, seme: 3 })), { q: .7 }); cassetta(M, [1.50, -.03, 1.62], .5); ferro(M, 2); for (const [x, z, g] of [[1.42, 1.60, .4], [1.55, 1.66, 1.3]]) M.con([x, .10, z], ruota(MEZZO, g, 0), 1, () => M.tornio([[.045, -.06], [.045, .05], [.0004, .05]], 7, [0, 0, 0], Y)); chiazza(M, 1.25, .95, .40, .26, .012, 3, [.030, .024, .020]);
  coppa(M, [-1.35, .04, 1.85], [.12, 1, .10], .17); return M.fine();
}

// furgone delle consegne: adesso è una casa. Il tubo della stufa esce dal tetto, una tenda fa da porta, la grondaia porta la rugiada nel bidone
const FURGONE = { posa: [-.35, -.20, .30], giro: [.02, 0, -.045] };
function furgone() {
  const M = new Modello(), r = caso(8); scocca(M, 'furgone', { seme: 7, senza: ['ruote', 'portieraDx', 'fari'], ...FURGONE }); const su = (x, z) => tocca(M, [x, 4, z], [0, -1, 0]) || [x, 1.5, z];
  // tubo della stufa: lamiera di riparo, tre tratti spaiati, il cappello a cono; attorno il tetto è nero di fuliggine
  const t = su(-.52, -.85), T = [t[0], t[1] - .10, t[2]]; for (let i = 0; i < M.p.length / 3; i++) { const d = Math.hypot(M.p[i * 3] - t[0], (M.p[i * 3 + 1] - t[1]) * .7, M.p[i * 3 + 2] - t[2]); if (M.p[i * 3 + 1] > 1.2 && d < .8) for (let j = 0; j < 3; j++) M.c[i * 3 + j] *= mix(.30, 1, sm(.1, .8, d)); }
  ferro(M, 1.7); M.con([t[0], t[1] + .012, t[2]], ruota(.02, .3, -.05), 1, () => trave(M, [-.21, 0, 0], [.21, 0, 0], .40, .02, Y)); M.con(T, ruota(.03, 0, .05), 1, () => { ferro(M, .8, .3); M.tornio([[.066, 0], [.066, .42]], 8, [0, 0, 0], Y); ferro(M, 1.5, .6); M.tornio([[.074, .38], [.074, .74], [.068, .75]], 8, [0, 0, 0], Y); bruciato(M); M.tornio([[.066, .72], [.066, 1.02]], 8, [0, 0, 0], Y); scuro(M); M.poli(Array.from({ length: 8 }, (_, k) => [Math.cos(k * TAU / 8) * .064, 1.0, Math.sin(k * TAU / 8) * .064]), Y); ferro(M, 1.2, .5); for (const a of [.4, 2.5, 4.6]) asta(M, [Math.cos(a) * .066, .98, Math.sin(a) * .066], [Math.cos(a) * .10, 1.13, Math.sin(a) * .10], .007, 3); M.tornio([[.155, 1.10], [.150, 1.115], [.0004, 1.21]], 9, [0, 0, 0], Y); });
  // la tenda nel vano della portiera che manca, a destra, tirata a metà su un filo; davanti la cassetta che fa da gradino
  const o = tocca(M, [-3, .55, .10], [1, 0, 0]) || [-1.22, .55, .1], a = [-o[0], o[1], o[2]]; M.destra(() => { tenda(M, [a[0] - .02, 1.40, 1.12], V.n([.02, 0, -1]), [1, 0, 0], .56, 1.28, [.150, .118, .082], 5, 6); ferro(M); asta(M, [a[0] - .03, 1.42, 1.72], [a[0] - .03, 1.42, .52], .010, 4); });
  // grondaia di lamiera piegata lungo il tetto, con il tubo che scende nel bidone
  const g0 = tocca(M, [2.5, 1.30, .30], [-1, 0, 0]), g1 = tocca(M, [2.5, 1.22, -1.75], [-1, 0, 0]); if (g0 && g1) { acciaio(M, .9, .5); const A = V.add(g0, [.05, .05, .15]), B = V.add(g1, [.05, 0, -.30]), sez = [[-.06, .05], [-.035, -.02], [.035, -.02], [.06, .05]]; M.griglia((i, j) => { const p = V.mix(A, B, j / 3); return [p[0] + sez[i][0], p[1] + sez[i][1] - (j === 1 ? .03 : 0), p[2]]; }, 3, 3); ferro(M, 1.3); corda(M, [V.add(B, [0, -.01, .04]), V.add(B, [.02, -.16, -.02]), V.add(B, [.30, -.34, -.16]), [1.02, .84, -2.22]], .032, 2, 6); }
  tinta(M, [.10, .15, .16], .6); bidone(M, [1.05, .36, -2.25], Y, .29, .86, { seg: 10, aperto: true, seme: 4, ammacca: .8 });
  // i panni stesi fra il furgone e un palo
  const A = [.42, 1.44, -1.90], B = [2.55, 1.66, -.62]; ferro(M, 1.2, .5); asta(M, [2.62, -.5, -.58], [2.52, 1.78, -.63], .032, 5); tela(M, [.15, .11, .075]); fune(M, A, B, .13, .012, 6); for (const [k, l, h, c] of [[.30, .42, .62, [.215, .175, .125]], [.55, .30, .48, [.150, .112, .075]], [.78, .46, .70, [.095, .098, .088]]]) { const p = V.add(V.mix(A, B, k), Y, -4 * .13 * k * (1 - k)), u = V.n(V.sub(B, A)); tenda(M, V.add(p, u, -l / 2), u, V.n(V.x(u, Y)), l, h, c, k * 9, 4); }
  cassetta(M, [-2.0, -.01, .62], .25, 1.2, true); sassi(M, [[2.72, -.42, .14], [2.44, -.50, .12]], 3); void r; return M.fine();
}

// utilitaria: chi scappava dalla costa l'ha caricata così. Le valigie le hanno aperte lì accanto; portiera e fari sono finiti su altri mezzi
const UTILITARIA = { posa: [0, -.17, 0], giro: [-.035, 0, .050] };
/** Valigia di cartone rigido con le cinghie e la maniglia: c centro, h mezze misure, r rotazione */
const valigia = (M, c, h, r, col) => M.con(c, r, 1, () => { tela(M, col); M.scatola([0, 0, 0], h, .020); tela(M, CUOIO, .8); for (const x of [-h[0] * .5, h[0] * .5]) { trave(M, [x, h[1] + .002, -h[2] - .003], [x, h[1] + .002, h[2] + .003], .045, .010, Y, false); trave(M, [x, -h[1], h[2] + .003], [x, h[1], h[2] + .003], .045, .010, Z, false); } M.tubo([[-.07, 0, h[2]], [-.05, 0, h[2] + .05], [.05, 0, h[2] + .05], [.07, 0, h[2]]], .013, 4, { aperto: true }); });
/** La stessa valigia, aperta per terra: guscio vuoto e coperchio ribaltato */
function valigiaAperta(M, c, [a, h, b], r, col) { M.con(c, r, 1, () => { tela(M, col); for (const s of [1, -1]) { trave(M, [s * a, h, -b], [s * a, h, b], .018, h * 2, Y); trave(M, [-a, h, s * b], [a, h, s * b], .018, h * 2, Y, false); } tela(M, [.16, .135, .098]); M.poli([[-a, .014, -b], [a, .014, -b], [a, .014, b], [-a, .014, b]], Y); tela(M, col); M.con([0, h * 2, -b], ruota(-1.95, 0, .03), 1, () => { trave(M, [-a, 0, b], [a, 0, b], b * 2, .020, Y); for (const s of [1, -1]) trave(M, [s * a, .03, .01], [s * a, .03, b * 2], .018, .06, Y, false); trave(M, [-a, .03, b * 2], [a, .03, b * 2], .018, .06, Y, false); }); }); }
function utilitaria() {
  const M = new Modello(), R = ruota(...UTILITARIA.giro); scocca(M, 'utilitaria', { seme: 1, senza: ['ruote', 'portieraSx'], malconcia: .5, ...UTILITARIA });
  M.con(UTILITARIA.posa, R, 1, () => { // portapacchi di tubi, due valigie e una coperta arrotolata, legate con la corda
    const y = 1.42; ferro(M, 2.0, .4); for (const s of [1, -1]) { asta(M, [s * .43, y, .30], [s * .43, y, -.80], .015, 4); for (const z of [.14, -.62]) asta(M, [s * .38, 1.20, z], [s * .43, y, z], .014, 4); } for (const z of [.30, .03, -.25, -.52, -.80]) asta(M, [.43, y, z], [-.43, y, z], .012, 4);
    valigia(M, [-.03, y + .145, -.42], [.38, .13, .27], ruota(0, .10, 0), [.115, .058, .036]); valigia(M, [.06, y + .125, .10], [.31, .11, .20], ruota(0, -.22, 0), [.070, .078, .070]); tela(M, [.20, .165, .115]); M.tubo([[-.30, y + .35, -.40], [0, y + .36, -.44], [.33, y + .35, -.48]], .10, 7); tela(M, [.19, .145, .090]); corda(M, [[.43, y, -.10], [.24, y + .30, -.30], [.02, y + .47, -.42], [-.22, y + .30, -.52], [-.43, y, -.64]], .013, 2); corda(M, [[-.43, y, .02], [-.16, y + .27, .02], [.10, y + .26, .10], [.32, y + .24, .16], [.43, y, .18]], .012, 2);
  });
  valigiaAperta(M, [1.42, -.02, -.50], [.33, .055, .24], ruota(.02, .6, .05), [.135, .108, .070]); straccio(M, [1.50, .10, -.30], [1, 0, .2], [.45, -.05, .8], .34, .75, [.085, .095, .092], 3); straccio(M, [1.22, .08, -.45], [.4, 0, 1], [-.5, -.05, .75], .28, .60, [.21, .165, .110], 6); straccio(M, [1.62, .09, -.62], [.2, 0, -1], [.9, -.04, -.1], .24, .50, SCIALBO, 8);
  duna(M, [-.52, 0, 1.0], [-.56, 0, -1.4], [-1, 0, 0], .24, .75, 4, 9); return M.fine();
}

// auto di pattuglia: la portiera sinistra è sull'Ariete. L'hanno fermata con gli arpioni. Uno ha ancora la sua corda, tagliata
const PATTUGLIA = { posa: [0, -.12, 0], giro: [0, 0, .035] };
/** Arpione piantato dove il raggio da o verso d incontra la lamiera. l quanto sporge; corda: punti per terra del pezzo di corda rimasto */
function arpione(M, o, d, l, coda) { d = V.n(d); const p = tocca(M, o, d); if (!p) return; const e = V.add(p, d, -l), u = V.n(V.x(d, Y)), w = V.x(d, u); scuro(M); M.poli(Array.from({ length: 7 }, (_, k) => V.add(V.add(V.add(p, d, -.012), u, Math.cos(k * TAU / 7) * (.045 + .02 * (k % 2))), w, Math.sin(k * TAU / 7) * (.045 + .02 * (k % 2)))), V.per(d, -1)); acciaio(M, .9, .45); asta(M, V.add(p, d, .10), e, .017, 6); ferro(M, 1.5); for (const g of [u, w]) M.poli([V.add(e, d, .02), V.add(V.add(e, d, .05), g, .075), V.add(V.add(e, d, .24), g, .06), V.add(e, d, .30), V.add(V.add(e, d, .24), g, -.06), V.add(V.add(e, d, .05), g, -.075)], V.x(d, g)); if (coda) { tela(M, [.175, .130, .080]); M.tornio([[.030, -.03], [.036, 0], [.030, .03]], 6, V.add(e, d, .36), d); corda(M, [V.add(e, d, .36), ...coda], .016, 3); } }
function pattuglia() {
  const M = new Modello(); scocca(M, 'pattuglia', { seme: 4, senza: ['ruote', 'portieraSx', 'fari'], dritta: true, malconcia: .8, q: .30, ...PATTUGLIA });
  arpione(M, [3, 1.45, -1.9], [-1, -.36, .42], 1.05, [[1.75, .55, -1.02], [1.86, .03, -1.0], [2.05, .015, -.55], [1.70, .015, .15], [2.10, .015, .75], [2.35, .015, .70]]); arpione(M, [2.2, 2.2, -2.6], [-.55, -.62, .72], .95); arpione(M, [2.8, 1.3, 1.9], [-1, -.30, -.28], .80);
  // la targhetta del tetto divelta, un pneumatico squarciato rimasto indietro
  pneumatico(M, [-1.75, .10, 1.55], V.n([.12, 1, .08]), .33, .10, { seg: 12, nero: .030 }); duna(M, [-.80, 0, 1.2], [-.84, 0, -2.1], [-1, 0, 0], .20, .70, 2, 9); return M.fine();
}

// il pickup di chi coltivava: sul cassone hanno teso un telo che raccoglie la rugiada e, con un sasso in mezzo, la fa gocciolare nel bidone
const CAMPAGNA = { posa: [0, -.13, .10], giro: [.030, 0, .022] };
function campagna() {
  const M = new Modello(); scocca(M, 'campagna', { seme: 3, det: .5, senza: ['ruote', 'cofano', 'portieraSx', 'fari'], ...CAMPAGNA });
  tinta(M, [.13, .16, .17], .55); bidone(M, [.02, .72, -1.18], Y, .27, .80, { seg: 9, aperto: true, seme: 4 });
  const N = [[1.02, 2.02, -.02], [-.98, 1.86, -.10], [-1.05, 1.72, -2.35], [1.00, 1.90, -2.28]], f = (s, t) => { const p = V.mix(V.mix(N[0], N[1], s), V.mix(N[3], N[2], s), t), d = Math.hypot((s - .49) * 2.0, (t - .52) * 2.2), orlo = .16 * (Math.sin(s * Math.PI) * (t < .01 || t > .99 ? 1 : 0) + Math.sin(t * Math.PI) * (s < .01 || s > .99 ? 1 : 0)); return [p[0] - (s - .5) * .16 * Math.sin(t * Math.PI), p[1] - .62 * Math.exp(-((d / .52) ** 1.35)) - orlo * .55 + .03 * rum(s * 5, t * 5), p[2] - (t - .5) * .18 * Math.sin(s * Math.PI)]; };
  foglio(M.stoffa([.225, .180, .125], .95) && M, (i, j) => f(i / 9, j / 9), 9, 9, { nudo: true, tagli: false, colore: (i, j) => V.per([.225, .180, .125], .62 + .5 * sm(.0, .55, Math.hypot((i / 9 - .49) * 2, (j / 9 - .52) * 2.2)) + .18 * rum(i * .9, j * .8)), buco: (i, j) => Math.hypot(i - 7.4, (j - 2.1) * 1.3) - .75 + .4 * rum(i * 1.7, j * 1.9) }); sassi(M, [[N[0][0] * 0 + .02, -1.18, .11, 1.36]], 5);
  N.forEach((p, k) => { ferro(M, 1.1 + .3 * k, .5); asta(M, [p[0] + .05 * (k % 2 ? -1 : 1), k === 1 || k === 2 ? .30 : -.4, p[2]], V.add(p, Y, .12), .030 - .003 * (k % 2), 5); tela(M, [.17, .125, .080]); M.tornio([[.040, -.03], [.047, 0], [.040, .03]], 5, V.add(p, Y, -.01), Y); });
  tanica(M, [1.42, .17, -1.05], ruota(0, .6, 0)); cassetta(M, [-.38, .36, -.86], .10); duna(M, [-.82, 0, 2.2], [-.86, 0, -1.6], [-1, 0, 0], .22, .80, 3, 9); return M.fine();
}

// coupé: è uscita di strada a fari alzati e si è piantata in una duna, che negli anni le è salita addosso
const COUPE = { posa: [0, -.02, -.45], giro: [.115, 0, .060] };
function coupe() {
  const M = new Modello(); scocca(M, 'coupe', { seme: 5, senza: ['ruote', 'portieraDx'], malconcia: .9, q: .30, ...COUPE });
  sabbia(M); M.griglia((i, j) => { const t = i / 13 * 2 - 1, q = j / 8, a = Math.max(0, 1 - Math.abs(t) ** 2.2), g = .5 * rum(t * 1.4 + 2, .7); return [t * 2.15 + .10, -.08 + .80 * a * (1 + .25 * rum(t * 2.2, 4)) * Math.exp(-(((q - .46) / .26) ** 2)) + .035 * rum(t * 4, q * 5) * a, mix(3.55 + g, .55 - g * .3, q)]; }, 13, 8, {});
  duna(M, [-.80, 0, .9], [-.78, 0, -1.9], [-1, 0, 0], .26, .80, 6, 9); straccio(M, [-.62, .98, -1.02], [0, 0, 1], [-.7, -.35, -.6], .16, .80, SCIALBO, 4); return M.fine();
}

// ------------------------------------------------------------------ pezzi che tornano in più oggetti
/** Pannello di lamiera ondulata: parte da o, largo lu verso A (n falde), lungo lv verso B, guarda verso A x B. dentro(M): materiale del lato di sotto; tratti: vedi grecata */
const ondulata = (M, o, A, B, lu, lv, n, dentro, tratti = () => [[0, 1]], nv = 1) => { const N = V.n(V.x(A, B)); grecata(M, n, tratti, (u, v, h) => V.add(V.add(V.add(o, A, u / n * lu), B, v * lv), N, h * .045 + .030 * rum(u * .23 + o[0], v * 2 + o[1])), { nv, sotto: dentro || (Q => ferro(Q, .7, .55)) }); };
/** Plinto di cemento storto, da un metro sotto terra a pochi centimetri sopra */
const plinto = (M, x, z, w, g = .2, alto = .10) => { cemento(M, .72); M.con([x, 0, z], ruota(.03, g, -.035), 1, () => trave(M, [0, -1.25, 0], [0, alto, 0], w, w * .92, Z)); };
/** Macchia con il bordo strappato su un piano verticale che guarda +Z, tenuta dentro il rettangolo R [x0, y0, x1, y1] */
const macchia = (M, x, y, a, b, z, seme, R, n = 22) => { const C = Array.from({ length: n }, (_, k) => { const t = k / n * TAU, q = 1 + .62 * rum(Math.cos(t) * 1.5 + seme * 3, Math.sin(t) * 1.5 + seme) + .20 * rum(k * 1.9, seme * 7); return [lim(x + Math.cos(t) * a * q, R[0], R[2]), lim(y + Math.sin(t) * b * q, R[1], R[3]), z]; }); C.forEach((p, k) => { const e = C[(k + 1) % n]; if (V.l(V.sub(p, e)) > .004) M.poli([[lim(x, R[0], R[2]), lim(y, R[1], R[3]), z], p, e], Z); }); };
/** Cerchio di ruota visto di fronte: orlo, razze e coppa tenuta lucida. Asse Z, origine al centro */
const ruotino = (M, r = .32, lucida = true) => { ferro(M, 1.7, .55); cerchio(M, [0, 0, 0], Z, r * .80, r, .075, 14); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + .3; trave(M, [Math.cos(a) * r * .22, Math.sin(a) * r * .22, .015], [Math.cos(a) * r * .84, Math.sin(a) * r * .84, -.005], .075, .030, Z, false); } if (lucida) coppa(M, [0, 0, .010], Z, r * .46, .24); else { ferro(M, 1); M.tornio([[r * .36, 0], [r * .30, .04], [.0004, .04]], 8, [0, 0, 0], Z); } };
/** Scheggia di vetro rimasta nella cornice: punti [x, y] a quota z */
const scheggia = (M, P, z) => { vetro(M, 1.3); M.poli(P.map(([x, y]) => [x, y, z]), Z); };

// ------------------------------------------------------------------ totem: il segnavia. Un palo della luce tagliato con la fiamma, e addosso quello che luccica, che suona nel vento e che si vede da lontano
function totem() {
  const M = new Modello(); plinto(M, 0, 0, .56, .3); const R = ruota(0, 0, .028);
  M.con([0, 0, 0], R, 1, () => {
    tinta(M, [.17, .19, .185], .62, .6); M.tornio([[.118, -.4], [.118, 1.16], [.086, 1.28]], 8, [0, 0, 0], Y); ferro(M, 1.7, .60); M.tubo([[0, 1.24, 0], [0, 2.6, 0], [0, 3.96, 0]], t => .086 - .020 * t, 8, { aperto: true }); bruciato(M); M.tornio([[.067, 3.80], [.069, 3.96], [.080, 4.02], [.060, 4.05], [.050, 3.90]], 8, [0, 0, 0], Y);
    scuro(M); M.poli([[-.045, .55, .112], [.045, .55, .112], [.045, .83, .112], [-.045, .83, .112]], Z);
    // in cima un cerchione con la coppa lucida: di giorno manda lampi
    M.con([0, 3.98, .135], ruota(-.06, .10, .2), 1, () => ruotino(M, .36)); pneumatico(M, [0, 3.98, .10], V.n([.10, .06, 1]), .47, .11, { seg: 9, da: 2.7, a: 5.4, nero: .028 });
    // la traversa: un pezzo di trave, legato con la catena
    ferro(M, 1.4, .55); putrella(M, [-1.02, 2.98, .02], [1.04, 3.20, .02], .11, .15, Y, .022); tela(M, [.15, .11, .07]); for (const h of [2.98, 3.09, 3.19]) M.tornio([[.092, -.035], [.108, 0], [.092, .035]], 8, [0, h, .01], V.n([.12 * (h - 3), 1, .08]));
    // tre coppe di ruota infilate in una catena
    catenella(M, [[-.80, 2.96, .03], [-.81, 2.3, .04], [-.80, 1.52, .03]], .115, .016); coppa(M, [-.80, 2.62, .055], [.10, .05, 1], .215, .30); coppa(M, [-.815, 2.17, .055], [-.18, -.05, 1], .165, .42); coppa(M, [-.80, 1.76, .055], [.22, .06, 1], .195, .34); ferro(M, 1.6); M.tornio([[.05, -.10], [.075, .06], [.0004, .10]], 7, [-.80, 1.46, .03], Y);
    // il semaforo morto
    catenella(M, [[.74, 3.10, .02], [.745, 2.86, .03]], .11, .016); vecchio(M, () => M.con([.75, 2.40, .03], ruota(.05, -.18, -.10), 1.06, () => semaforo(M, { acceso: null, det: .5 })), { seme: 3 });
    // lamiere appese: una striscia di sbarra e un pezzo di cofano
    M.con([-.36, 2.88, .05], ruota(.08, .35, .07), 1, () => { tinta(M, BIANCO, .55, .5); ritaglio(M, [[-.085, -.78], [.05, -.72], [.085, 0], [-.085, 0]], .014, [0, 0, 0], X, Y); tinta(M, ROSSO, .45, .3); for (const h of [-.20, -.50]) M.poli([[-.080, h - .07, .010], [.078, h - .03, .010], [.080, h + .10, .010], [-.080, h + .06, .010]], Z); });
    M.con([.32, 3.0, .02], ruota(-.05, -.5, -.05), 1, () => { ferro(M, 2.1, .7); ritaglio(M, [[-.11, -.60], [.02, -.66], [.13, -.50], [.11, 0], [-.10, 0]], .014, [0, 0, 0], X, Y); });
    // il cartello, chiodato sul palo
    vecchio(M, () => M.con([.02, 1.92, .125], ruota(-.04, .06, .10), 1, () => segnale(M, 'pericolo', .46, { storto: .8, det: .5, seme: 4, staffe: false })), { q: .35, seme: 6, rug: .26 }); acciaio(M); for (const y of [2.10, 1.76]) dado(M, [.02, y, .135], Z, .022);
    // catena girata attorno al palo
    catenella(M, Array.from({ length: 9 }, (_, k) => [Math.cos(k * 1.5 + .6) * .135, 1.36 + k * .030, Math.sin(k * 1.5 + .6) * .135]), .11, .015);
  });
  straccio(M, [-1.02, 3.02, .02], [0, 1, 0], [-.35, -.25, -.85], .26, 1.25, STRACCIO, 2); straccio(M, [.96, 3.22, .04], [0, 1, 0], [.25, -.30, -.90], .30, 1.05, STRACCIO, 5); straccio(M, [-.13, 3.70, .0], [0, 1, 0], [-.55, -.2, -.75], .30, 1.45, STRACCIO, 7); straccio(M, [-.20, 1.52, .10], [0, 1, 0], [-.7, -.55, -.2], .16, .55, [.19, .15, .10], 3);
  pneumatico(M, [.02, .15, .02], V.n([.05, 1, -.06]), .50, .16, { seg: 12, nero: .034 }); sassi(M, [[.62, .30, .20], [-.55, .42, .24], [-.48, -.46, .19], [.38, -.60, .22], [.10, .70, .15]], 2);
  return M.fine();
}

// ------------------------------------------------------------------ cartello: freccia tagliata da un cofano, indica +X. Sotto, il segnale che c'era già
function cartello() {
  const M = new Modello(); sassi(M, [[-.70, .22, .20], [.22, .30, .16], [-.30, -.32, .19], [.72, -.20, .17]], 4);
  acciaio(M, .62, .62); for (const [x, a] of [[-.45, .015], [.42, -.030]]) { trave(M, [x, -1.2, -.02], [x + a * 3, 2.96, -.02], .070, .060); }
  ferro(M, 1.5); trave(M, [-.62, 2.02, -.005], [.60, 2.08, -.005], .06, .04, Z); trave(M, [-.60, 2.62, -.005], [.60, 2.66, -.005], .06, .04, Z);
  const F = [[-1.12, -.34], [.50, -.34], [.48, -.58], [1.22, .02], [.52, .60], [.50, .34], [-1.06, .36], [-.84, .02]], FB = [[-1.02, -.27], [-.30, -.285], [.20, -.255], [.565, -.28], [.55, -.42], [1.09, .02], [.58, .45], [.565, .27], [.05, .285], [-.50, .265], [-.96, .29], [-.75, .02]];
  M.con([.02, 2.36, .055], ruota(-.03, 0, .035), 1, () => {
    ferro(M, 1.5, .55); ritaglio(M, F, .016, [0, 0, 0], X, Y); tinta(M, BIANCO, .50, .45); ritaglio(M, FB, .006, [0, 0, .014], X, Y, { retro: false, buchi: [[[-.62, .10], [-.50, .16], [-.36, .10], [-.30, .02], [-.42, -.04], [-.60, -.02]], [[.22, -.22], [.40, -.18], [.44, -.08], [.32, -.02], [.20, -.09]], [[.70, .10], [.78, .20], [.88, .12], [.80, .02]]] });
    tinta(M, ROSSO, .42, .3); for (const x of [-.12, .10]) M.poli([[x - .07, -.26, .026], [x + .05, -.26, .026], [x + .15, .02, .026], [x + .05, .27, .026], [x - .07, .27, .026], [x + .03, .02, .026]], Z); scuro(M); for (const [x, y, r] of [[-.80, .20, .022], [-.22, -.20, .026], [.52, .19, .022], [-.55, -.19, .020], [.86, -.06, .022]]) M.poli(Array.from({ length: 6 }, (_, k) => [x + Math.cos(k * 1.05) * r, y + Math.sin(k * 1.05) * r, .028]), Z);
    acciaio(M, 1.2); for (const [x, y] of [[-.47, .28], [-.45, -.27], [.42, .29], [.43, -.27]]) dado(M, [x, y, .018], Z, .032);
  });
  vecchio(M, () => M.con([-.01, 1.32, .035], ruota(.03, 0, -.07), 1, () => segnale(M, 'pericolo', .50, { storto: .7, det: .5, seme: 4 })), { q: .35, seme: 6, rug: .06 }); ferro(M, 1.4); trave(M, [-.52, 1.25, -.005], [.50, 1.28, -.005], .05, .03, Z);
  straccio(M, [.52, 2.93, -.02], [0, 1, 0], [.55, -.35, -.65], .20, .85, STRACCIO, 4); catenella(M, [[-.48, 1.98, .03], [-.60, 1.70, .05], [-.47, 1.34, .03]], .10, .014); coppa(M, [-.60, 1.66, .075], [-.1, .1, 1], .13, .35);
  return M.fine();
}

// ------------------------------------------------------------------ cartellone: una volta portava la gente al mare. Dietro c'è il posto di chi guarda la strada
function cartellone() {
  const M = new Modello(), S = [-3, 2.90, 1.5, 6.40], D = [1.5, 2.90, 3, 4.62], P = (Q, x, y, a, b, z, s, n) => macchia(M, x, y, a, b, z, s, Q, n);
  for (const x of [-1.95, 1.95]) { plinto(M, x, -.42, .85, .1, .14); ferro(M, 1.5, .5); putrella(M, [x, -1.5, -.42], [x, 6.30, -.42], .24, .30, X, .030); trave(M, [x, .1, -1.70], [x, 2.7, -.55], .10, .10, X); }
  ferro(M, 1.3, .55); for (const y of [3.05, 4.64, 6.26]) trave(M, [-2.96, y, -.19], [2.96, y, -.19], .10, .14, Y); for (const x of [-2.9, -1.5, 0, 1.5, 2.9]) trave(M, [x, 2.95, -.09], [x, x > 2 ? 6.1 : 6.36, -.09], .08, .06, Z, false); asta(M, [-1.95, 3.1, -.30], [1.95, 6.2, -.30], .035, 5);
  // otto fogli di lamiera; quello in alto a destra è caduto, l'ultimo pende da un bullone
  for (let k = 0; k < 4; k++) for (const j of [0, 1]) { if (k === 3 && j) continue; ferro(M, 1.7 + .5 * rum(k * 3.1, j * 2 + 1), .62); M.con([-2.25 + 1.5 * k, 3.775 + 1.75 * j, -.025], ruota(.004 * (k % 2 ? 1 : -1), .006 * (j ? 1 : -1), 0), 1, () => trave(M, [0, -.868, 0], [0, .868, 0], 1.488, .03, Z)); }
  M.con([2.88, 6.10, -.03], ruota(.10, -.10, -.62), 1, () => { ferro(M, 1.9, .7); storci(M, botte([[[-.9, -1.1, 0], [.1, .1, .5], .9]]), () => foglio(M, (i, j) => [-1.40 + i * .35, -1.50 + j * .39, 0], 4, 4, { sp: .02 })); });
  // la carta: cielo, sole, mare e una vela, quasi cancellati. Ogni strato ha i suoi strappi
  const carta = (c, k = .84) => osso(M, stinto(c, .35), k), banda = (x0, x1, su, giu, z, n = 10) => M.griglia((i, j) => { const x = mix(x0, x1, i / n); return [x, j ? su(x) : giu(x), z]; }, n, 1), onda = (y, a, f, s) => x => y + a * Math.sin(x * f + s) + a * .5 * rum(x * 3, s);
  carta([.33, .295, .215]); banda(-2.97, 1.47, () => 6.36, () => 4.30, .006, 1); carta([.27, .245, .185]); banda(-2.97, 1.47, onda(5.05, .05, 2, 1), () => 4.2, .010); carta([.30, .085, .038]); M.poli(Array.from({ length: 18 }, (_, k) => { const a = k / 17 * Math.PI; return [-.55 + Math.cos(a) * .98, 4.32 + Math.sin(a) * .98, .016]; }), Z); for (let k = 0; k < 7; k++) { const a = .28 + k * .43, w = .045, q = (r, s) => [-.55 + Math.cos(a + s) * r, 4.32 + Math.sin(a + s) * r, .016]; M.poli([q(1.12, -w), q(1.72 + .2 * (k % 2), -w * .8), q(1.72 + .2 * (k % 2), w * .8), q(1.12, w)], Z); }
  carta([.115, .165, .155]); banda(-2.97, 1.47, onda(4.34, .05, 3.2, 0), () => 2.93, .022, 14); banda(1.51, 2.97, onda(4.34, .05, 3.2, 0), () => 2.93, .022, 5); carta([.17, .215, .195]); banda(-2.97, 1.47, onda(3.92, .06, 3.6, 2), onda(3.76, .06, 3.6, 2.3), .028, 14); banda(1.51, 2.97, onda(3.50, .06, 3.6, 1), onda(3.36, .06, 3.6, 1.4), .028, 5); banda(-2.2, 1.47, onda(3.36, .05, 4, .4), onda(3.24, .05, 4, .8), .028, 12);
  carta([.37, .335, .26]); M.poli([[.62, 4.22, .030], [1.32, 4.26, .030], [.74, 5.42, .030]], Z); M.poli([[.55, 4.24, .030], [.62, 5.18, .030], [.22, 4.28, .030]], Z); carta([.13, .07, .045]); M.poli([[.16, 4.18, .032], [.30, 4.02, .032], [1.18, 4.02, .032], [1.40, 4.20, .032]], Z);
  // un manifesto più recente, incollato di traverso in basso a sinistra: ne resta mezzo
  carta([.20, .040, .025]); P(S, -2.35, 3.60, .74, .62, .036, 5); carta([.33, .29, .21]); M.poli([[-2.90, 3.30, .040], [-2.80, 3.16, .040], [-1.82, 3.80, .040], [-1.92, 3.95, .040]], Z);
  // gli strappi: prima il bordo bianco della carta, sopra la lamiera
  for (const [x, y, a, b, s, Q] of [[-1.62, 5.72, .74, .48, 1, S], [.42, 3.38, .60, .34, 2, S], [1.28, 5.95, .52, .62, 3, S], [-2.72, 4.72, .36, .62, 4, S], [2.35, 3.20, .62, .36, 6, D], [-.10, 5.28, .20, .30, 8, S]]) { carta([.35, .315, .245]); P(Q, x, y, a * 1.13, b * 1.15, .046, s); ferro(M, 1.8, .68); P(Q, x, y, a, b, .052, s); }
  // strisce che si staccano e ricadono
  for (const [x, y, w, l, s] of [[-1.55, 5.40, .62, 1.05, 1], [.95, 4.95, .46, .85, 2], [2.10, 4.55, .52, .95, 3], [-2.65, 4.35, .36, .70, 4]]) { osso(M, [.30, .265, .195], .8 + .1 * s); M.griglia((i, j) => { const t = j / 5, q = i / 2 - .5; return [x + q * w * (1 - .55 * t * t) + .10 * t * Math.sin(s), y - l * Math.sin(t * 1.35) * .85, .06 + .34 * Math.sin(t * 2.4) * (.8 + .3 * Math.sin(s * 2 + i))]; }, 2, 5, { gira: true }); }
  // passerella: tavole su mensole, corrimano a metà, sacchi di sabbia, il telo per l'ombra e la scaletta
  ferro(M, 1.3); for (const x of [-2.5, -1.95, 0, 1.95, 2.5]) trave(M, [x, 3.02, -.25], [x, 3.02, -1.42], .07, .09, Y); for (const x of [-1.95, 1.95]) asta(M, [x, 2.2, -.5], [x, 2.98, -1.36], .035, 4); for (let k = 0; k < 4; k++) { legno(M, 1 + .3 * rum(k * 2.3, 4)); trave(M, [-2.72 + .12 * rum(k, 1), 3.09, -.58 - k * .235], [2.70 + .14 * rum(k, 7), 3.09 + .01 * (k % 2), -.58 - k * .235], .215, .045, Y); }
  ferro(M, 1.6); for (const x of [-2.6, -1.2, .2, 1.5]) asta(M, [x, 3.0, -1.42], [x + .03, 4.12, -1.44], .026, 4); asta(M, [-2.6, 4.10, -1.44], [1.53, 4.12, -1.44], .026, 4); asta(M, [-2.6, 3.62, -1.44], [.22, 3.60, -1.44], .022, 4);
  for (const [x, y, g, s] of [[-2.30, 3.21, .05, 1], [-1.72, 3.21, -.08, 2], [-1.15, 3.21, .06, 3], [-2.02, 3.37, .0, 4], [-1.42, 3.37, .10, 5], [-1.75, 3.53, -.04, 6]]) saccone(M, [x, y, -1.26], g, s); cassetta(M, [.55, 3.12, -1.05], .2, 1.2, true); vecchio(M, () => M.con([1.35, 3.26, -1.02], ruota(0, 1.35, 0), 1, () => telo(M, 1.0, .13, { det: .5, col: [.12, .10, .07] })), { q: .7 });
  tenda(M, [-2.5, 5.35, -.62], X, V.n([0, .5, -1]), 2.4, 1.05, [.17, .135, .09], 3, 7); vecchio(M, () => M.con([2.42, 0, -1.62], ruota(0, Math.PI, 0), 1, () => scaletta(M, 4.0, { det: .5, staffe: false }))); straccio(M, [-3.0, 6.30, -.10], [0, 1, 0], [-.6, -.3, -.6], .30, 1.30, SCIALBO, 3);
  return M.fine();
}

// ------------------------------------------------------------------ lampioni e semaforo: morti, storti, svuotati del rame
/** Un palo che ha preso il vento e le botte: piega la cima verso d */
const piega = (d, h, k = 2) => p => { const t = Math.max(0, p[1]) / h; return [p[0] + d[0] * t ** k, p[1] - (d[0] ** 2 + d[2] ** 2) / h * .55 * t ** k, p[2] + d[2] * t ** k]; };
function lampioneDritto(M, h, F, seme) { // il palo in tratti corti, così la piega si vede tonda
  plinto(M, 0, 0, .56, seme, .08); storci(M, F, () => { ferro(M, 1.8, .55); trave(M, [0, .05, 0], [0, .10, 0], .40, .40, Z); tinta(M, [.17, .19, .185], .62, .6); M.tornio([[.110, .08], [.110, 1.10], [.078, 1.22]], 8, [0, 0, 0], Y); ferro(M, 1.7, .60); M.tubo(Array.from({ length: 9 }, (_, k) => [0, mix(1.2, h, k / 8), 0]), t => .078 - .026 * t, 8, { aperto: true }); M.tornio([[.060, h - .14], [.066, h], [.0004, h + .04]], 8, [0, 0, 0], Y);
    scuro(M); M.poli([[-.045, .45, .106], [.045, .45, .106], [.045, .78, .106], [-.045, .78, .106]], Z); tinta(M, [.17, .19, .185], .6, .6); M.con([-.05, .61, .108], ruota(0, -1.9, .10), 1, () => trave(M, [.05, -.165, 0], [.05, .165, 0], .10, .008, Z)); ferro(M, 2.2, .3); for (const [x, l] of [[-.015, .30], [.02, .45]]) corda(M, [[x, .70, .10], [x * 2, .66, .20], [x * 3, .60 - l * .5, .23], [x * 5, .58 - l, .21]], .009, 2, 3);
    ferro(M, 1.8); for (let k = 0; k < 6; k++) { const y = 1.5 + k * .34, s = k % 2 ? 1 : -1; asta(M, [0, y, 0], [s * .20, y + .01, 0], .014, 4); } });
}
/** Testa del lampione a campana, con il vetro rotto. Origine dove finisce il braccio, il braccio arriva da -Z */
const testaLampione = M => { tinta(M, [.19, .20, .19], .55, .6); M.griglia((i, j) => { const a = i / 10 * TAU, [r, z, y] = [[.02, -.16, .02], [.10, -.10, .05], [.19, .12, .075], [.21, .38, .055], [.17, .62, .03], [.02, .70, .0]][j]; return [Math.cos(a) * r, Math.sin(a) > 0 ? y * Math.sin(a) + .02 : .02 + .035 * Math.sin(a), z]; }, 10, 5, { chiusa: true }); scuro(M); M.poli([[-.15, -.018, .10], [.15, -.018, .10], [.13, -.018, .56], [-.13, -.018, .56]], [0, -1, 0]); vetro(M, 1.6); M.poli([[-.15, -.02, .10], [-.02, -.09, .14], [.02, -.10, .30], [-.13, -.02, .42]], V.n([-.4, -1, 0])); };
function lampioneFermo() {
  const M = new Modello(), h = 6.6, F = piega([-.75, 0, .20], h, 2.4); lampioneDritto(M, h, F, .3);
  storci(M, F, () => { ferro(M, 1.7, .55); const e = [.06, h + .02, 1.55]; M.tubo(morbida([[0, h - .12, -.06], [0, h + .20, .45], [.02, h + .24, 1.0], e], 3), t => .042 - .012 * t, 6, { aperto: true }); asta(M, [0, h - .75, .04], [.01, h + .18, .62], .020, 4); M.con(e, ruota(.42, .1, -.25), 1.25, () => testaLampione(M)); });
  const q = F([0, 3.4, 0]); ferro(M, 1.6); M.con(F([0, 2.65, .085]), ruota(-.05, 0, -.12), 1, () => { tinta(M, BIANCO, .55, .5); ritaglio(M, [[-.15, -.22], [.15, -.22], [.15, .20], [-.15, .22]], .012, [0, 0, 0], X, Y); tinta(M, ROSSO, .4, .3); M.poli([[-.13, -.06, .010], [.13, .0, .010], [.13, .10, .010], [-.13, .04, .010]], Z); }); straccio(M, V.add(q, [-.06, 0, 0]), [0, 1, 0], [-.6, -.35, -.55], .24, 1.05, SCIALBO, 6); corda(M, [F([0, h - .3, .04]), F([.05, h - .9, .22]), F([.03, h - 1.7, .20]), F([.06, h - 2.5, .30])], .018, 3, 4);
  return M.fine();
}
// qualcuno ci è finito contro: il palo si è piegato in due verso +X e la testa è per terra
function lampioneRotto() {
  const M = new Modello(), G = [.04, 2.42, 0], C = [3.02, .30, .22], E = [4.18, .08, .62]; plinto(M, 0, 0, .56, .2, .08); ferro(M, 1.8, .55); trave(M, [0, .05, 0], [0, .10, 0], .40, .40, Z);
  tinta(M, [.17, .19, .185], .62, .6); storci(M, botte([[[-.10, .62, 0], [.075, 0, 0], .45]]), () => M.tornio([[.110, .08], [.110, .45], [.110, .65], [.110, 1.10], [.078, 1.22]], 8, [0, 0, 0], Y)); ferro(M, 1.7, .60); M.tubo([[0, 1.20, 0], [.01, 1.9, 0], [.02, 2.30, 0]], t => .078 - .006 * t, 8, { aperto: true });
  // la piega: il tubo si è schiacciato e strappato
  ferro(M, 2.0, .72); M.griglia((i, j) => { const a = i / 8 * TAU, [x, y, r, k] = [[.02, 2.26, .072, 1], [.05, 2.42, .078, .55], [.16, 2.46, .076, .38], [.30, 2.36, .070, .70], [.46, 2.21, .066, 1]][j], d = [V.n([.05, 1, 0]), V.n([.5, 1, 0]), V.n([1, .1, 0]), V.n([1, -.55, 0]), V.n([1, -.72, 0])][j], n = [-d[1], d[0], 0]; return [x + n[0] * Math.cos(a) * r * k, y + n[1] * Math.cos(a) * r * k, Math.sin(a) * r * (1.25 - .25 * k)]; }, 8, 4, { chiusa: true });
  ferro(M, 1.7, .60); M.tubo([[.46, 2.21, 0], [1.6, 1.32, .08], C], t => .066 - .012 * t, 8, { aperto: true }); M.tubo(morbida([V.add(C, [-.12, .08, -.01]), [3.40, .20, .32], [3.8, .15, .46], E], 3), t => .040 - .010 * t, 6, { aperto: true }); asta(M, [2.62, .60, .20], [3.45, .22, .34], .020, 4); M.con(E, ruota(.10, 1.22, -.30), 1.25, () => testaLampione(M));
  scuro(M); M.poli([[-.045, .45, .106], [.045, .45, .106], [.045, .78, .106], [-.045, .78, .106]], Z); ferro(M, 2.2, .3); corda(M, [[.30, 2.32, .02], [.42, 1.95, .10], [.36, 1.30, .14], [.55, .75, .10]], .018, 3, 4); corda(M, [[.0, .70, .10], [.02, .62, .24], [.05, .20, .30], [.30, .02, .44]], .012, 2, 3); return M.fine();
}
function semaforoMorto() {
  const M = new Modello(), h = 5.5, F = piega([-.30, 0, .55], h, 2); lampioneDritto(M, h, F, .4);
  const T = (x, y, z) => F([x, y, z]), a = 3.0; ferro(M, 1.7, .55); M.tubo([T(0, h - .25, -.35), T(0, h - .22, 0), T(0, h - .05, a * .5), T(0, h - .12, a)], t => .050 - .014 * t, 6, { aperto: true }); fune(M, T(0, h + .02, .02), T(0, h - .06, a * .62), .06, .018, 3);
  // la lanterna pende da un cavo solo, coricata; guarda chi arriva lungo la strada
  const p = T(0, h - .10, a - .35), c = V.add(p, [.02, -1.02, .05]); ferro(M, 2.2, .3); corda(M, [p, V.add(p, [.01, -.25, .01]), V.add(c, [.04, .50, .14])], .020, 2, 4); corda(M, [T(0, h - .08, a - 1.05), T(.02, h - .75, a - .95), V.add(c, [.03, .32, -.10])], .016, 3, 4); vecchio(M, () => M.con(c, ruota(.40, MEZZO + .15, 0), 1.18, () => semaforo(M, { acceso: null, seme: 2 })), { seme: 5, k: 1.2 });
  // l'altra, sul palo, è aperta: hanno preso le lenti (sono occhiali, adesso)
  const g = T(.0, 2.9, .0); M.con(g, ruota(0, MEZZO, .06), 1, () => { ferro(M, 1.7); for (const y of [.34, -.34]) trave(M, [0, y, 0], [0, y, .22], .05, .04, Y); tinta(M, [.055, .085, .065], .45, .4); for (const s of [1, -1]) trave(M, [s * .16, -.48, .30], [s * .16, .48, .30], .20, .02, X, false); trave(M, [0, .47, .30], [0, .49, .30], .34, .20, Z); trave(M, [0, -.49, .30], [0, -.47, .30], .34, .20, Z); scuro(M); M.poli([[-.15, -.47, .24], [.15, -.47, .24], [.15, .47, .24], [-.15, .47, .24]], Z); ferro(M, 1.6); for (const y of [.30, 0, -.30]) M.tornio([[.115, .0], [.09, -.05]], 9, [0, y, .39], Z); M.con([.17, 0, .40], ruota(0, -2.0, -.05), 1, () => { tinta(M, [.055, .085, .065], .45, .4); ritaglio(M, [[0, -.48], [.32, -.48], [.32, .48], [0, .48]], .02, [0, 0, 0], X, Y, { buchi: [.30, 0, -.30].map(y => Array.from({ length: 8 }, (_, k) => [.16 + Math.cos(k * TAU / 8) * .105, y + Math.sin(k * TAU / 8) * .105])) }); }); });
  straccio(M, T(0, h - .15, a), [0, 1, 0], [-.55, -.3, .5], .20, .80, SCIALBO, 5); return M.fine();
}

// ------------------------------------------------------------------ autobus di linea: la cabina l'hanno tagliata via (adesso è sul camion della cava). Il resto è rimasto nella sabbia, e fa ombra
const BUS = { posa: [0, -.16, -.10], giro: [.020, 0, .060] };
function autobus() {
  const M = new Modello(), S = new Modello(), w = 1.17, y0 = .20, H = 2.25, L = 4.26, r = caso(17), Q = y0 + H;
  for (const s of [1, -1]) S.con([s * w, y0, 0], s > 0 ? null : ruota(0, Math.PI, 0), 1, () => fiancoBus(S, { n: 7, passo: 1.2, h: H, det: .5, seme: s > 0 ? 3 : 5, vetri: s > 0 ? [1, 5] : [2], interno: false, ammacca: .7 }));
  // coda: il pannello con i fanali e, sopra, il lunotto
  S.con([0, y0, -L - .02], null, 1, () => coda(S, 'autobus', { det: .5, seme: 3 })); S.vernice([.52, .46, .34], .5, .6); const arco = [[-1.16, 1.10], [1.16, 1.10], [1.165, 2.02], [1.10, 2.26], [.92, 2.40], [0, 2.50], [-.92, 2.40], [-1.10, 2.26], [-1.165, 2.02]]; ritaglio(S, arco, .03, [0, 0, -L - .05], X, Y, { buchi: [[[-.86, 1.36], [.86, 1.36], [.92, 1.44], [.92, 2.02], [.84, 2.12], [-.84, 2.12], [-.92, 2.02], [-.92, 1.44]]] });
  // tetto: centina leggera, sfondato in due punti, strappato davanti
  S.vernice([.52, .46, .34], .6, .6); const tetto = (i, j) => { const a = i / 6 * 2 - 1, z = mix(-L - .06, L + .02, j / 11); return [a * 1.03, Q - .005 + .085 * (1 - a * a) - .16 * Math.exp(-((a - .3) ** 2) * 4 - ((z - 1.4) / .9) ** 2), z + (j === 11 ? -.30 * Math.abs(rum(a * 3, 2)) : 0)]; };
  foglio(S, tetto, 6, 11, { gira: true, sp: .03, buco: (i, j, p) => Math.min(Math.hypot((p[0] - .35) / .42, (p[2] - 1.5) / .62), Math.hypot((p[0] + .45) / .36, (p[2] + 2.0) / .40)) - 1 + .30 * Math.sin(p[0] * 9 + p[2] * 7), retro: Q_ => Q_.ferro(.9, [.05, .042, .036]) });
  invecchia(S, 0, { seme: 6, zona: p => p[1] > .45 && p[1] < 2.2 && (Math.abs(p[2] + 2.3) < 1.1 || Math.abs(p[2] - 2.2) < .85), q: .5, rug: .5, k: 1.2 });
  // dentro: pavimento, centine, mancorrenti, i sedili che nessuno ha voluto
  ferro(S, .9, .6); trave(S, [0, y0 + .02, -L], [0, y0 + .02, L - .06], w * 2 - .1, .05, Y); ferro(S, 1.5, .5); for (const z of [L - .12, 1.2, -1.2]) S.tubo([[w - .09, y0 + .1, z], [w - .09, Q - .30, z], [w - .22, Q - .07, z], [0, Q + .015, z], [-w + .22, Q - .07, z], [-w + .09, Q - .30, z], [-w + .09, y0 + .1, z]], .032, 4, { aperto: true }); acciaio(S, 1.1, .4); for (const x of [.42, -.42]) asta(S, [x, Q - .16, -3.6], [x, Q - .18, x > 0 ? 3.6 : .4], .020, 4); for (const [x, z] of [[.42, 2.6], [-.42, -.9], [.42, -2.2]]) asta(S, [x, y0, z], [x, Q - .16, z], .018, 4);
  for (const [x, z, g, a] of [[.66, 3.0, .10, 0], [.66, 1.95, -.05, 0], [-.66, 2.3, .3, .1], [.66, .3, 0, 0], [-.66, -.6, .05, 0], [.66, -1.6, 0, -.1], [-.66, -2.4, .12, 0], [.66, -3.0, 0, 0], [-.66, -3.5, 0, 0]]) S.con([x, y0 + .04, z], ruota(a, g, 0), 1, () => { ferro(S, 1.2); trave(S, [0, 0, 0], [0, .36, 0], .60, .05, Z, false); tela(S, [.075, .085, .078], .7 + .5 * r()); trave(S, [0, .42, -.22], [0, .42, .22], .84, .11, Y); trave(S, [0, .46, -.24], [0, 1.10, -.34], .84, .09, Z); });
  // davanti: il pavimento tagliato con la fiamma, una tenda tirata a metà
  bruciato(S); trave(S, [-w + .06, y0 + .02, L - .05], [w - .06, y0 + .02, L - .03], .05, .07, Y); tenda(S, [-1.02, Q - .10, L - .16], X, Z, 1.05, 1.75, [.150, .118, .080], 4, 6); vetro(S, 1.3); for (const P of [[[-.90, 1.42], [-.70, 1.38], [-.88, 1.72]], [[.90, 1.40], [.90, 1.80], [.62, 1.40]], [[.86, 2.10], [.40, 2.10], [.90, 1.92]]]) S.poli(P.map(([x, y]) => [x, y, -L - .05]), [0, 0, -1]);
  // sul tetto: due gomme e una lamiera che tappa il buco
  S.con([-.42, Q + .085, -2.0], ruota(.02, .4, .10), 1, () => ondulata(S, [-.55, 0, .5], X, [0, 0, -1], 1.1, 1.0, 12)); pneumatico(S, [-.55, Q + .24, -2.05], V.n([.12, 1, .05]), .46, .14, { seg: 11, nero: .032 }); pneumatico(S, [.62, Q + .17, -.40], V.n([-.10, 1, .02]), .44, .13, { seg: 11, nero: .028 });
  for (const s of [1, -1]) pneumatico(S, [s * (w - .12), .30, -2.45], X, .50, .15, { seg: 12, nero: .030, molle: .3 });
  monta(M, S, BUS.posa, ruota(...BUS.giro)); duna(M, [w - .10, 0, 3.6], [w - .06, 0, -4.4], X, .52, 1.35, 3, 14); duna(M, [-w + .05, 0, -4.5], [-w + .05, 0, 2.4], [-1, 0, 0], .34, 1.0, 7, 12); duna(M, [-1.25, 0, 3.35], [1.25, 0, 3.35], Z, .30, 1.65, 5, 8); straccio(M, [w + .02, 2.28, 3.9], [0, 1, 0], [.5, -.4, -.6], .26, 1.1, SCIALBO, 2);
  return M.fine();
}
const pezziBus = (() => { const R = ruota(...BUS.giro), b = (c, h) => blocco(c, h).map(p => V.add(R(p), BUS.posa)); return [b([1.14, 1.25, 0], [.06, 1.12, 4.3]), b([-1.14, 1.25, 0], [.06, 1.12, 4.3]), b([0, 2.46, -.05], [1.05, .07, 4.28]), b([0, 1.3, -4.29], [1.16, 1.18, .08]), b([0, .1, 0], [1.1, .13, 4.28])]; })();

// ------------------------------------------------------------------ distributore di bibite: morto da quarant'anni. Sotto la sua tettoia adesso è l'armadio di chi passa: si lascia una cosa, se ne prende un'altra
function bibite() {
  const M = new Modello(), y = .10, H = 1.92, W = .52, D = .40, z = -.35; cemento(M, .62); trave(M, [0, -.5, z], [0, y, z], 1.35, 1.05, Z);
  M.con([0, y, z], ruota(-.025, .04, .030), 1, () => {
    storci(M, botte([[[W, .5, .1], [-.10, 0, 0], .55], [[-W, 1.5, 0], [.06, 0, 0], .5]]), () => {
      tinta(M, ROSSO, .60, .30); for (const s of [1, -1]) foglio(M, (i, j) => [s * W, j * H / 4, mix(-D, D, i / 3)], 3, 4, { gira: s > 0, sp: .03 }); ferro(M, 1.3); trave(M, [0, 0, -D], [0, H, -D], W * 2, .03, Z); tinta(M, ROSSO, .7, .4); trave(M, [0, H, -D], [0, H, D], W * 2 + .02, .04, Y); ferro(M, 1.1); trave(M, [0, .05, -D], [0, .05, D], W * 2, .10, Y);
    });
    // davanti: fascia di sopra con il disegno mezzo andato, colonna delle monete, bocca in basso
    tinta(M, ROSSO, .50, .25); trave(M, [0, 1.60, D], [0, H, D], W * 2, .05, Z); trave(M, [.375, .10, D], [.375, 1.60, D], .29, .05, Z); trave(M, [-.145, .10, D], [-.145, .44, D], .75, .05, Z); trave(M, [-.50, .44, D], [-.50, 1.60, D], .045, .05, Z, false);
    tinta(M, BIANCO, .45, .45); M.griglia((i, j) => { const x = mix(-.48, .48, i / 10); return [x, 1.75 + .055 * Math.sin(x * 7) + (j - .5) * (.13 - .06 * Math.abs(x)), D + .030]; }, 10, 1); scuro(M); trave(M, [-.40, .27, D + .02], [.10, .27, D + .02], .17, .02, Y); ferro(M, 1.6); M.con([-.15, .355, D + .03], ruota(.55, 0, .04), 1, () => trave(M, [0, -.17, 0], [0, 0, 0], .50, .012, Z)); acciaio(M, 1.1, .4); trave(M, [.375, .98, D + .025], [.375, 1.20, D + .025], .17, .015, Z); scuro(M); M.poli([[.355, 1.10, D + .036], [.370, 1.10, D + .036], [.370, 1.17, D + .036], [.355, 1.17, D + .036]], Z); for (let k = 0; k < 4; k++) trave(M, [.375, 1.30 + k * .065, D + .026], [.375, 1.335 + k * .065, D + .026], .15, .014, Z); ferro(M, 1.4); M.tornio([[.028, 0], [.028, .05], [.0004, .055]], 6, [.375, .86, D + .025], Z);
    // il vetro rotto nella cornice e quello che c'è dentro
    for (const P of [[[-.48, 1.58], [-.48, 1.20], [-.36, 1.50], [-.30, 1.58]], [[.23, 1.58], [.02, 1.58], [.14, 1.42], [.23, 1.12]], [[-.48, .46], [-.26, .46], [-.40, .60], [-.48, .80]], [[.23, .46], [.23, .70], [.12, .54], [.04, .46]]]) scheggia(M, P, D + .012);
    const dentro = [-.13, 1, -.05]; for (const h of [.46, .76, 1.05, 1.33]) { ferro(M, 1.5, .5); M.con([dentro[0], h, dentro[2]], ruota(0, 0, h === 1.05 ? .05 : 0), 1, () => trave(M, [0, 0, -.32], [0, 0, .34], .72, .018, Y)); }
    for (const [x, h, zz, r, a, c] of [[-.40, .47, .18, .055, .17, [.10, .12, .10]], [-.27, .47, .20, .06, .13, [.13, .09, .05]], [-.12, .47, .16, .075, .20, [.07, .075, .07]], [.08, .47, .18, .05, .22, [.14, .055, .035]], [-.38, 1.34, .20, .05, .14, [.16, .14, .10]], [-.02, 1.35, .18, .045, .19, [.07, .10, .09]], [.10, 1.35, .20, .04, .12, [.17, .10, .04]]]) { osso(M, c); vaso(M, [x, h, zz], r, a); }
    tela(M, [.20, .16, .11]); M.scatola([-.30, .83, .10], [.13, .055, .14], .03); tela(M, SCIALBO, 1); M.scatola([-.29, .92, .10], [.12, .035, .13], .025); acciaio(M, 1, .5); for (const [x, g, l] of [[.02, .15, .26], [.10, -.1, .30]]) M.con([x, .79, .15], ruota(0, g, 0), 1, () => trave(M, [0, 0, -l / 2], [0, 0, l / 2], .035, .018, Y)); ottone(M, .8); M.tornio([[.06, 0], [.06, .09], [.02, .13], [.0004, .14]], 7, [-.34, 1.075, .15], Y); tela(M, CUOIO, 1.3); M.scatola([-.06, 1.13, .12], [.12, .065, .09], .02);
  });
  // tettoia: quattro pali spaiati e lamiera ondulata, con le gomme sopra perché il vento non la porti via
  const T = (x, k) => [x, mix(2.72, 2.30, k) + .06 * x * .3, mix(1.15, -1.05, k)]; for (const [x, k, c] of [[-1.85, .04, 1.5], [1.10, .06, 1.1], [-1.80, .95, 1.8], [1.06, .95, 1.3]]) { ferro(M, c, .55); const t = T(x, k); trave(M, [x + .04 * c, -1.0, t[2]], [t[0], t[1] - .04, t[2]], .075, .075, Z); } legno(M, 1.1); for (const k of [.05, .95]) trave(M, V.add(T(-2.0, k), [0, -.02, 0]), V.add(T(1.28, k), [0, -.02, 0]), .07, .09, Y);
  ferro(M, 1.8, .66); ondulata(M, [-2.05, 2.72, 1.28], X, V.n([0, -.19, -1]), 3.36, 2.50, 30, null, k => k > 21 && k < 25 ? [[.26, 1]] : [[0, 1]]); tinta(M, [.10, .13, .14], .6, .5); M.con([-.6, 2.62, .35], ruota(-.185, .18, 0), 1, () => trave(M, [-.55, 0, 0], [.55, 0, 0], .80, .02, Y)); pneumatico(M, [-1.35, 2.62, -.10], V.n([.05, 1, -.19]), .42, .13, { seg: 10, nero: .030 }); pneumatico(M, [.62, 2.60, -.35], V.n([-.04, 1, -.19]), .38, .11, { seg: 10, nero: .036 });
  tenda(M, [-1.93, 2.32, -.98], Z, X, 1.35, 1.55, [.165, .125, .080], 2, 6); vecchio(M, () => M.con([-1.15, .42, -.25], ruota(0, .20, 0), 1, () => sedileBus(M, { det: .5, seme: 2 })), { q: .8 }); cassetta(M, [-.98, -.01, .62], .35, 1.2, true); osso(M, [.12, .10, .075]); vaso(M, [-.94, .26, .60], .05, .17); sassi(M, [[1.35, 1.15, .15], [1.0, 1.38, .12], [-2.05, 1.30, .16]], 6); straccio(M, [1.22, 2.60, 1.16], [0, 1, 0], [.6, -.45, -.4], .20, .80, SCIALBO, 3);
  return M.fine();
}

// ------------------------------------------------------------------ pompa di benzina: la corrente non c'è, e allora si tira su a mano, dal fusto
function pompa() {
  const M = new Modello(), y = .17; cemento(M, .82); ritaglio(M, [[-1.35, -.42], [-1.15, -.62], [1.10, -.62], [1.40, -.36], [1.40, .40], [1.15, .62], [-1.12, .62], [-1.35, .38]], .80, [0, y - .40, 0], X, [0, 0, -1], { retro: false }); chiazza(M, .75, .30, .30, .20, y + .008, 4, [.030, .024, .020]);
  M.con([-.42, y, -.02], ruota(.02, -.10, -.045), 1, () => {
    ferro(M, 1.5); trave(M, [0, 0, 0], [0, .10, 0], .70, .50, Z); storci(M, botte([[[.30, .55, .2], [-.09, 0, -.03], .5]]), () => { tinta(M, ROSSO, .36, .25); for (const s of [1, -1]) foglio(M, (i, j) => [s * .30 * (1 - .16 * (j / 4) ** 2), .10 + j * .315, mix(-.20, .20, i / 2)], 2, 4, { gira: s > 0, sp: .02 }); });
    // sportello davanti: aperto. Dentro la puleggia e i tubi
    tinta(M, ROSSO, .36, .25); trave(M, [0, .98, .19], [0, 1.36, .19], .54, .03, Z); trave(M, [0, .10, -.19], [0, 1.36, -.19], .56, .03, Z); trave(M, [0, .10, .19], [0, .20, .19], .58, .03, Z); scuro(M); M.poli([[-.28, .2, -.10], [.28, .2, -.10], [.26, 1.0, -.10], [-.26, 1.0, -.10]], Z); ferro(M, 1.9, .5); M.tornio([[.14, -.02], [.14, .02], [.10, .015], [.03, .03], [.0004, .03]], 11, [.07, .66, .06], Z); M.tornio([[.075, -.02], [.075, .02], [.0004, .02]], 9, [-.13, .38, .06], Z); acciaio(M, .8); M.tubo([[-.12, .20, .02], [-.13, .85, .02], [.05, .92, .02], [.10, 1.0, .02]], .026, 5, { aperto: true }); trave(M, [-.02, .22, 0], [-.02, .34, 0], .26, .16, Z); M.con([-.29, .20, .20], ruota(0, -1.95, .04), 1, () => { tinta(M, ROSSO, .36, .3); trave(M, [.27, 0, 0], [.27, .77, 0], .53, .018, Z); acciaio(M); trave(M, [.44, .40, .02], [.44, .52, .02], .03, .03, Z); });
    // il quadrante tondo
    ferro(M, 1.4); trave(M, [0, 1.34, 0], [0, 1.44, 0], .34, .30, Z); tinta(M, ROSSO, .32, .25); M.tornio([[.33, -.17], [.335, .17]], 18, [0, 1.74, 0], Z); M.tornio([[.33, -.17], [.0004, -.19]], 18, [0, 1.74, 0], Z); lucido(M, .30); M.tornio([[.335, .15], [.355, .165], [.345, .20], [.295, .19]], 18, [0, 1.74, 0], Z); osso(M, [.27, .235, .165]); M.poli(Array.from({ length: 18 }, (_, k) => [Math.cos(k * TAU / 18) * .30, 1.74 + Math.sin(k * TAU / 18) * .30, .176]), Z);
    scuro(M); for (let k = 0; k < 11; k++) { const a = -.45 + k / 10 * 4.04, q = (r, s) => [Math.cos(a) * r - Math.sin(a) * s, 1.74 + Math.sin(a) * r + Math.cos(a) * s, .180], w = k % 5 ? .006 : .013; M.poli([q(k % 5 ? .245 : .225, -w), q(.280, -w), q(.280, w), q(k % 5 ? .245 : .225, w)], Z); } tinta(M, ROSSO, .2, .2); M.con([0, 1.74, .186], ruota(0, 0, 2.75), 1, () => M.poli([[-.05, -.014, 0], [.23, -.004, 0], [.23, .004, 0], [-.05, .014, 0]], Z)); ferro(M, 1.6); M.tornio([[.030, .176], [.026, .20], [.0004, .204]], 7, [0, 1.74, 0], Z); trave(M, [0, 1.585, .17], [0, 1.585, .195], .30, .085, Y); osso(M, [.30, .27, .20]); for (let k = 0; k < 4; k++) M.poli([[-.125 + k * .065, 1.557, .197], [-.072 + k * .065, 1.557, .197], [-.072 + k * .065, 1.613, .197], [-.125 + k * .065, 1.613, .197]], Z);
    vetro(M, 1.6); M.poli([[-.29, 1.74, .192], [-.26, 1.60, .192], [-.12, 1.68, .192], [-.17, 1.82, .192]], Z); M.poli([[.10, 2.02, .192], [.24, 1.90, .192], [.12, 1.88, .192]], Z);
    // la palla di vetro in cima: rotta, la coprono con una latta
    ferro(M, 1.6); M.tornio([[.10, 2.05], [.10, 2.12], [.13, 2.13], [.13, 2.16]], 9, [0, 0, 0], Y); osso(M, [.20, .18, .135]); foglio(M, (i, j) => { const a = i / 10 * TAU, t = .45 + j / 5 * 2.2; return [Math.cos(a) * Math.sin(t) * .19, 2.32 - Math.cos(t) * .19, Math.sin(a) * Math.sin(t) * .19]; }, 10, 5, { chiusa: true, gira: true, sp: .012, buco: (i, j, p) => .10 - (p[1] - 2.32) + .10 * Math.sin(Math.atan2(p[2], p[0]) * 3) - .10 * p[0] });
    // gomma e pistola
    M.gomma(.028); corda(M, [[.29, 1.22, .02], [.44, 1.16, .05], [.50, .70, .16], [.40, .16, .30], [.46, .05, .52], [.62, .30, .42], [.44, .82, .20], [.36, .98, .14]], .024, 3, 6); acciaio(M, 1.1, .4); M.tubo([[.36, .96, .13], [.33, 1.12, .12], [.24, 1.18, .16]], .024, 6); trave(M, [.36, 1.0, .16], [.33, 1.13, .17], .02, .05, X); ferro(M, 1.6); trave(M, [.29, 1.02, .08], [.38, 1.02, .08], .05, .10, Y);
  });
  // il fusto con la pompa a manovella e il secchio
  M.con([.78, y, .02], ruota(0, .3, .02), 1, () => { tinta(M, [.10, .15, .16], .60); bidone(M, [0, .44, 0], Y, .30, .88, { seg: 11, seme: 4, ammacca: .7 }); ferro(M, 1.8, .45); M.tornio([[.055, .84], [.055, .94], [.030, .95], [.030, 1.22]], 8, [.08, 0, 0], Y); acciaio(M, .9, .40); M.tornio([[.0004, -.07], [.135, -.065], [.145, -.03], [.145, .03], [.135, .065], [.0004, .07]], 12, [.08, 1.34, 0], Z); lucido(M, .3); M.tornio([[.04, .06], [.04, .11], [.0004, .115]], 7, [.08, 1.34, 0], Z); ferro(M, 1.9, .35); trave(M, [.08, 1.34, .10], [.24, 1.66, .10], .045, .025, Z); legno(M, 1.6); M.tornio([[.024, .0], [.028, .07], [.022, .14], [.0004, .145]], 6, [.24, 1.66, .10], Z); ferro(M, 1.7); M.tubo(morbida([[.21, 1.36, 0], [.34, 1.38, 0], [.42, 1.32, 0], [.43, 1.18, 0]], 2), .028, 6, { aperto: true }); M.gomma(.03); corda(M, [[.43, 1.20, 0], [.45, 1.0, .02], [.44, .82, .02]], .030, 2, 5); });
  ferro(M, 2.2, .45); const S = [1.17, y, -.10]; M.tornio([[.11, 0], [.145, .27], [.150, .27], [.140, .26], [.108, .02], [.0004, .02]], 10, S, Y); corda(M, [V.add(S, [.14, .26, 0]), V.add(S, [.10, .44, .06]), V.add(S, [-.10, .44, .06]), V.add(S, [-.14, .26, 0])], .008, 2, 3);
  // l'archetto che la riparava dalle auto, piegato da una di loro
  ferro(M, 1.8, .6); M.tubo(morbida([[-1.18, -.5, .50], [-1.18, .25, .50], [-1.24, .74, .42], [-1.20, .80, .10], [-1.20, .74, -.34], [-1.18, .2, -.42], [-1.18, -.5, -.42]], 2), .045, 6, { aperto: true }); tanica(M, [-1.62, .20, .10], ruota(0, .5, 0), [.10, .045, .030]); straccio(M, [-1.22, .72, .30], [0, 0, 1], [-.5, -.7, .1], .18, .42, SCIALBO, 4); duna(M, [-1.3, 0, -.60], [1.25, 0, -.60], [0, 0, -1], .15, .7, 4, 8);
  return M.fine();
}

// ------------------------------------------------------------------ falò: il fuoco che di notte segna la strada, e di giorno l'ombra per fermarsi
const BOCCA = 1.02;
function falo() {
  const M = new Modello(); ferro(M, 1.6, .6); cerchio(M, [0, .09, 0], Y, .26, .35, .10, 12); sassi(M, [[.42, .20, .13], [-.36, .32, .15], [-.30, -.38, .13], [.30, -.42, .14]], 3);
  // il bidone: bruciato, con le finestre tagliate per l'aria, le braci dentro
  bruciato(M); M.con([0, 0, 0], ruota(.015, 0, -.03), 1, () => { bidone(M, [0, .60, 0], Y, .30, .86, { seg: 12, aperto: true, seme: 7, ammacca: .8 }); ferro(M, 2.0, .7); M.tornio([[.300, .99], [.312, 1.03], [.290, 1.035]], 12, [0, 0, 0], Y); M.mat([.36, .075, .018], .9, 0, 0, TIPO.OSSO); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + .25, q = (s, y) => [Math.cos(a + s) * .309, y, Math.sin(a + s) * .309]; M.poli([q(.13, .30), q(-.13, .30), q(-.02, .46)], [Math.cos(a), 0, Math.sin(a)]); } M.poli(Array.from({ length: 8 }, (_, k) => [Math.cos(k * TAU / 8) * .26, .93, Math.sin(k * TAU / 8) * .26]), Y); osso(M, [.028, .022, .018]); for (const [a, l] of [[.3, .40], [1.5, .46], [2.7, .36], [4.1, .44]]) trave(M, [Math.cos(a) * -.16, .80, Math.sin(a) * -.16], [Math.cos(a) * l * .72, 1.06 + l * .34, Math.sin(a) * l * .72], .055, .045, Y); });
  // la griglia con il pentolino, girata di lato
  ferro(M, 1.8, .5); asta(M, [-.46, -.4, -.10], [-.46, 1.92, -.10], .026, 5); asta(M, [-.50, 1.84, -.10], [.06, 1.90, -.06], .020, 4); catenella(M, [[.02, 1.88, -.06], [.02, 1.56, -.06]], .09, .012); bruciato(M); M.tornio([[.0004, 1.33], [.10, 1.33], [.12, 1.36], [.115, 1.49], [.125, 1.50]], 9, [.02, 0, -.06], Y); ferro(M, 1.6); M.tubo([[-.095, 1.49, -.06], [-.05, 1.58, -.06], [.09, 1.58, -.06], [.135, 1.49, -.06]], .009, 3, { aperto: true });
  // due gomme per sedersi, una con la coperta
  pneumatico(M, [-1.25, .15, .75], V.n([.06, 1, .04]), .47, .16, { seg: 13, nero: .034 }); pneumatico(M, [-1.23, .44, .74], V.n([-.05, 1, .06]), .45, .15, { seg: 13, nero: .028 }); pneumatico(M, [.70, .16, 1.42], V.n([.04, 1, -.06]), .50, .17, { seg: 13, nero: .036 }); tela(M, SCIALBO, .9); M.griglia((i, j) => { const x = (i / 5 - .5) * 1.05, z = (j / 4 - .5) * .62, d = Math.max(0, Math.hypot(x, z * 1.1) - .38); return [-1.23 + x, .605 + .012 * Math.sin(i * 2 + j) - d * 1.5, .74 + z]; }, 5, 4, { gira: true });
  // legna: tavole di cassa, un traverso di ferrovia, rami secchi
  const L = [[1.30, .06, -.40, .12, 1.25, .16, .11], [1.52, .06, -.28, .02, 1.10, .15, .10], [1.76, .05, -.42, -.06, 1.05, .12, .09], [1.38, .17, -.36, .30, 1.15, .14, .09], [1.62, .16, -.32, -.18, 1.20, .13, .08], [1.50, .26, -.36, .10, 1.00, .16, .06]]; L.forEach(([x, y, z, g, l, w, h], k) => { legno(M, .75 + .22 * ((k * 3) % 4)); M.con([x, y, z], ruota(0, g, .02 * k), 1, () => trave(M, [0, 0, -l / 2], [0, 0, l / 2], w, h, Y)); }); legno(M, 1.3); for (const [a, b] of [[[1.0, .05, .55], [1.75, .10, .75]], [[1.15, .08, .85], [1.70, .05, .48]]]) M.tubo([a, V.add(V.mix(a, b, .5), Y, .07), b], .030, 5); ferro(M, 1.9, .3); M.con([1.52, .30, -.10], ruota(.5, .4, 0), 1, () => { trave(M, [0, 0, -.03], [0, 0, .15], .04, .10, Y); legno(M, 1.6); trave(M, [0, -.02, .02], [.0, .42, -.04], .035, .035, Z); });
  // il telo: tre pali e il bordo di dietro picchettato a terra
  const N = [[-1.72, 2.22, -1.25], [1.62, 2.46, -1.15], [1.88, .22, -3.15], [-1.95, .16, -3.20]]; for (const [k, p] of [[0, N[0]], [1, N[1]]]) { ferro(M, 1.3 + .4 * k, .5); asta(M, [p[0] * 1.03, -.8, p[2] + .06], V.add(p, Y, .16), .036, 6); tela(M, [.16, .12, .08]); corda(M, [V.add(p, Y, .06), V.add(p, [Math.sign(p[0]) * .45, -1.1, .50]), [p[0] + Math.sign(p[0]) * .95, .02, p[2] + .95]], .013, 1, 4); }
  tela(M); foglio(M, (i, j) => { const s = i / 9, t = j / 6, p = V.mix(V.mix(N[0], N[1], s), V.mix(N[3], N[2], s), t); return [p[0], p[1] - .30 * Math.sin(s * Math.PI) * (1 - t * .5) * (t < .01 ? .6 : 1) - .22 * Math.sin(t * Math.PI) + .035 * rum(s * 7, t * 6), p[2] + .10 * Math.sin(s * Math.PI) * (t < .01 ? -1 : 0)]; }, 9, 6, { nudo: true, tagli: false, gira: false, colore: (i, j) => V.per([.215, .165, .108], .70 + .28 * rum(i * .9, j * .8) + .25 * (j / 6)), buco: (i, j) => Math.min(Math.hypot(i - 6.6, (j - 3.1) * 1.2), Math.hypot(i - 1.2, j - 4.8) + .3) - .72 + .35 * rum(i * 1.7, j * 1.9) }); tinta(M, [.10, .13, .15], .5); M.con([-.75, 1.36, -2.12], ruota(.80, .1, 0), 1, () => { tela(M, [.10, .105, .085]); trave(M, [-.32, 0, 0], [.32, 0, 0], .50, .012, Y); });
  vecchio(M, () => M.con([-.55, .15, -2.0], ruota(0, 1.4, 0), 1, () => telo(M, 1.2, .14, { det: .5, col: [.12, .085, .055] })), { q: .6 }); cassetta(M, [.75, -.01, -1.85], .3, 1.2, true); tanica(M, [1.30, .19, -1.75], ruota(0, -.4, 0)); straccio(M, V.add(N[1], Y, .14), [0, 1, 0], [.5, -.25, -.7], .28, 1.15, SCIALBO, 5);
  return M.fine();
}

// ------------------------------------------------------------------ colonnina SOS: la porta è stata forzata, i fili del telefono pendono. Ci lasciano i messaggi, e una borraccia per chi arriva a piedi
function soccorso() {
  const M = new Modello(), w = .27, d = .20, h = 1.62; plinto(M, 0, 0, .80, .1, .09);
  M.con([0, .08, 0], ruota(-.03, .06, .055), 1, () => {
    const OC = [.105, .135, .115]; storci(M, botte([[[-w, .45, .1], [.08, 0, 0], .45]]), () => { tinta(M, OC, .42, .30); for (const s of [1, -1]) foglio(M, (i, j) => [s * w, j * h / 4, mix(-d, d, i / 2)], 2, 4, { gira: s > 0, sp: .02 }); trave(M, [0, 0, -d], [0, h, -d], w * 2, .02, Z); trave(M, [0, 0, d], [0, .62, d], w * 2, .02, Z); }); ferro(M, 1.3); trave(M, [0, .60, -d], [0, .60, d], w * 2, .03, Y); trave(M, [0, 1.06, -d], [0, 1.06, d * .8], w * 2, .02, Y);
    // la testa, con la scritta sui quattro lati
    ferro(M, 1.5); trave(M, [0, h, 0], [0, h + .04, 0], w * 2 + .05, d * 2 + .05, Z); tinta(M, OC, .32, .25); trave(M, [0, h + .04, 0], [0, h + .60, 0], w * 2 + .10, d * 2 + .10, Z); ferro(M, 1.7, .7); M.con([0, h + .628, 0], ruota(.055, 0, .02), 1, () => trave(M, [0, 0, -.34], [0, 0, .40], w * 2 + .30, .025, Y)); osso(M, [.33, .295, .22]); for (const [g, x, z] of [[0, 0, d + .054], [MEZZO, w + .054, 0], [-MEZZO, -w - .054, 0]]) M.con([x * 1.03, h + .315, z + (g ? 0 : .010)], ruota(0, g, 0), 1, () => mascherina(M, 'SOS', g ? .20 : .27, { manca: g > 0 ? [2, 3] : [], w: 1.05 }));
    // dentro: cornetta appesa ai fili, barattoli, messaggi inchiodati
    scuro(M); M.poli([[-w + .01, .62, -d + .015], [w - .01, .62, -d + .015], [w - .01, h, -d + .015], [-w + .01, h, -d + .015]], Z); osso(M, [.09, .13, .085], .6); M.poli([[.03, 1.12, -d + .02], [.20, 1.14, -d + .02], [.19, 1.46, -d + .02], [.02, 1.44, -d + .02]], Z); osso(M, [.36, .32, .24]); for (const [x, y, g] of [[-.15, 1.30, .12], [-.06, 1.42, -.2], [-.13, 1.12, -.06]]) M.con([x, y, -d + .025], ruota(0, 0, g), 1, () => M.poli([[-.05, -.06, 0], [.05, -.06, 0], [.05, .06, .012], [-.05, .06, .012]], Z)); osso(M, [.11, .12, .10]); vaso(M, [-.14, .615, .02], .055, .17); osso(M, [.15, .075, .035]); vaso(M, [.0, .615, .05], .05, .13); tela(M, CUOIO, 1.6); M.scatola([.15, .70, .02], [.075, .085, .06], .025); ottone(M); M.tornio([[.022, 0], [.022, .04], [.0004, .045]], 6, [.15, .785, .02], Y);
    M.gomma(.03); corda(M, [[.10, 1.02, .10], [.13, .94, .26], [.12, .60, .30], [.09, .42, .27]], .012, 3, 4); M.con([.09, .36, .27], ruota(.1, .4, .15), 1, () => { M.tubo([[0, .10, .0], [0, 0, .02], [0, -.10, 0]], .020, 6); for (const s of [1, -1]) M.tornio([[.034, -.02], [.038, .02], [.0004, .022]], 8, [0, s * .10, .025], Z); });
    // la porta, aperta, con le tacche di chi è passato
    M.con([-w, .62, d + .01], ruota(0, -2.05, .03), 1, () => { tinta(M, OC, .16, .3); ritaglio(M, [[.0, 0], [w * 2, 0], [w * 2, h - .64], [0, h - .64]], .018, [0, 0, 0], X, Y); acciaio(M); trave(M, [.44, .44, .02], [.44, .56, .02], .03, .03, Z); osso(M, [.36, .32, .24]); for (let k = 0; k < 9; k++) M.poli([[.08 + k * .034, .62, -.011], [.092 + k * .034, .62, -.011], [.098 + k * .034, .74, -.011], [.086 + k * .034, .74, -.011]], [0, 0, -1]); });
    straccio(M, [w + .10, h + .55, -.10], [0, 1, 0], [.7, -.35, -.5], .22, .85, SCIALBO, 2);
  });
  sassi(M, [[.62, .35, .17], [-.60, -.30, .20], [.45, -.48, .14]], 5); osso(M, [.12, .125, .10]); vaso(M, [.40, .09, .20], .055, .20); return M.fine();
}

// ------------------------------------------------------------------ guardrail: sei metri lungo X, faccia verso la strada (+Z), sfondato da qualcuno che non ha frenato
const URTO = p => { const k = Math.exp(-(((p[0] - .35) / 1.15) ** 2)); return [p[0], Math.max(-1, p[1] - .16 * k * sm(0, .5, p[1]) + .10 * sm(1.4, 3.2, p[0]) * sm(.2, .6, p[1])), p[2] - (.95 * k + .25 * sm(1.8, 3.4, p[0])) * sm(-.2, .55, p[1])]; };
function barrieraStrada() {
  const M = new Modello(); vecchio(M, () => storci(M, URTO, () => M.con([0, .62, 0], ruota(0, -MEZZO, 0), 1, () => { guardrail(M, 6, { pali: true, storto: .7, seme: 3 }); M.con([0, 0, 3], null, 1, () => terminaleGuardrail(M, { seme: 2 })); })), { seme: 4, k: 1.7 });
  // un paraurti e una coppa sono rimasti lì; un pezzo di rete legato con il fil di ferro chiude il buco
  const Q = (x, y, z) => URTO([x, y, z]); vecchio(M, () => M.con([.95, .10, .62], ruota(.25, .35, .10), 1, () => { lucido(M, .5); storci(M, botte([[[.2, 0, 0], [0, .05, -.22], .6]]), () => M.griglia((i, j) => { const x = (i / 8 - .5) * 1.6, [y, z] = [[-.07, -.02], [-.05, .03], [.05, .03], [.07, -.02]][j]; return [x, y, z - .10 * (x * 1.2) ** 2]; }, 8, 3)); }), { zona: () => true }); coppa(M, [-.62, .05, .70], [.15, 1, .25], .18, .4);
  straccio(M, Q(-2.55, .72, .06), [0, 1, 0], [.35, -.35, .8], .20, .62, SCIALBO, 4); duna(M, [-3.2, 0, -.10], [-.5, 0, -.35], [0, 0, -1], .34, .95, 3, 9); duna(M, [1.2, 0, -.62], [3.3, 0, -.30], [0, 0, -1], .26, .85, 6, 7); sassi(M, [[-1.35, .55, .14], [2.35, .55, .17]], 3); return M.fine();
}

// ------------------------------------------------------------------ barriera: un posto di blocco abbandonato. Tre blocchi di cemento di traverso, gomme, e mezzo cancello
const NJ = [[[-2.42, -.10, .10], .10, .02], [[-.02, -.12, -.10], -.05, -.03], [[2.38, -.14, .16], .16, .07]];
function barriera() {
  const M = new Modello(), da = M.p.length / 3; NJ.forEach(([o, g, t], k) => M.con(o, ruota(t, MEZZO + g, 0), 1, () => newJersey(M, 2.25, { strisce: true, det: k === 1 ? 1 : .5, seme: k + 2 }))); invecchia(M, da, { seme: 3, q: .6 }); for (let i = da * 3; i < M.c.length; i++) M.c[i] *= .80;
  // cancello: due montanti piantati dietro, sbarre storte, una lamiera chiodata
  M.con([.95, 0, -.62], ruota(-.10, .06, .03), 1, () => { ferro(M, 1.7, .55); for (const s of [1, -1]) trave(M, [s * 1.12, -.8, 0], [s * 1.12, 2.30, 0], .09, .09, Z); trave(M, [-1.12, .55, 0], [1.12, .55, 0], .06, .05, Z); trave(M, [-1.12, 1.92, 0], [1.12, 1.88, 0], .06, .05, Z); for (let k = 0; k < 9; k++) { if (k === 5) continue; const x = -.90 + k * .225, s = .07 * rum(k * 1.7, 3); ferro(M, 1.3 + .7 * ((k * .37) % 1), .5); trave(M, [x, .30, 0], [x + s, 2.18 + .10 * rum(k * 2.1, 5), .02 + s], .034, .034, Z); } M.con([-.48, 1.18, .05], ruota(0, 0, -.06), 1, () => { ferro(M, 1.7, .7); ritaglio(M, [[-.58, -.46], [.52, -.42], [.58, .36], [.10, .48], [-.56, .42]], .016, [0, 0, 0], X, Y); tinta(M, ROSSO, .45, .3); M.con([0, 0, .012], ruota(0, 0, .72), 1, () => { for (const g of [0, MEZZO]) M.con([0, 0, .002 * (g ? 1 : 0)], ruota(0, 0, g), 1, () => M.poli([[-.40, -.055, 0], [.40, -.045, 0], [.38, .055, 0], [-.36, .05, 0]], Z)); }); acciaio(M); for (const [x, y] of [[-.48, -.36], [.44, -.33], [.46, .30], [-.47, .33]]) dado(M, [x, y, .012], Z, .024); }); });
  // gomme: una pila a sinistra, una per terra, una infilata sul blocco
  for (let k = 0; k < 4; k++) pneumatico(M, [-1.55 + .05 * Math.sin(k * 3), .15 + k * .275, -.95 + .05 * Math.cos(k * 2)], V.n([.04 * Math.sin(k), 1, .03]), .47, .15, { seg: 11, coperto: k < 3, nero: .028 + .003 * k }); pneumatico(M, [-3.05, .88, .02], V.n([.10, 1, .06]), .45, .14, { seg: 12, nero: .034 }); pneumatico(M, [2.45, .40, .82], V.n([.12, .45, 1]), .47, .15, { seg: 12, nero: .030 });
  // filo spinato: una matassa tirata da un capo all'altro
  ferro(M, 1.9, .55); const n = 66; M.tubo(Array.from({ length: n }, (_, k) => { const t = k / (n - 1), a = t * TAU * 8.2, x = mix(-2.7, -.25, t); return [x, .90 + .17 * Math.sin(a) + .03 * rum(k * .5, 2), -.02 + .19 * Math.cos(a) + .06 * Math.sin(t * 5)]; }), .013, 3, { aperto: true });
  straccio(M, [2.10, 2.22, -.60], [0, 1, 0], [.6, -.3, -.6], .26, 1.0, SCIALBO, 3); vecchio(M, () => M.con([-.10, .33, .335], ruota(-.30, .04, .10), 1, () => segnale(M, 'divieto', .36, { det: .5, storto: .8, staffe: false, seme: 2 })), { q: .35, rug: .26 }); duna(M, [-3.6, 0, -.25], [3.5, 0, -.30], [0, 0, -1], .30, .95, 5, 13); return M.fine();
}

// ------------------------------------------------------------------ officina: un container aperto su un fianco. Il fianco alzato fa da tettoia, la trave con il paranco esce fuori e tiene un motore
/** Motore a V spoglio, poche facce ma le parti giuste: basamento, teste inclinate, coperchi, collettori, carburatore, puleggia. Origine al centro del basamento, albero lungo Z */
function motoreSpoglio(M) {
  ferro(M, 2.0, .42); M.griglia((i, j) => { const [x, y] = [[-.13, -.16], [-.19, -.02], [-.15, .13], [.15, .13], [.19, -.02], [.13, -.16]][i % 6]; return [x, y, j ? .31 : -.31]; }, 6, 1, { chiusa: true, gira: true }); for (const s of [1, -1]) M.poli([[-.13, -.16], [.13, -.16], [.19, -.02], [.15, .13], [-.15, .13], [-.19, -.02]].map(([x, y]) => [x, y, s * .31]), [0, 0, s]); bruciato(M); trave(M, [0, -.22, -.27], [0, -.22, .22], .22, .13, Y);
  for (const s of [1, -1]) M.con([s * .06, .08, 0], ruota(0, 0, -s * .74), 1, () => { ferro(M, 2.4, .40); trave(M, [0, .13, -.29], [0, .13, .29], .20, .22, Y); acciaio(M, 1.5, .30); trave(M, [0, .275, -.28], [0, .275, .28], .15, .075, Y); });
  for (const s of [1, -1]) for (let k = 0; k < 4; k++) { M.mat([.13, .085, .055], .7, .5, .55, TIPO.FERRO); const z = -.21 + k * .14; M.tubo([[s * .30, .16, z], [s * .41, .06, z * .8], [s * .36, -.13, -.18]], .026, 4, { aperto: true }); } ferro(M, 2.2, .4); trave(M, [0, .25, -.20], [0, .25, .20], .17, .09, Y); acciaio(M, 1.7, .3); M.tornio([[.055, .29], [.055, .38], [.13, .40], [.13, .47], [.0004, .48]], 9, [0, 0, 0], Y); ferro(M, 2.4, .35); M.tornio([[.12, .31], [.12, .37], [.05, .36], [.04, .38], [.0004, .38]], 11, [0, -.06, 0], Z); M.tornio([[.07, .31], [.07, .36], [.0004, .36]], 9, [.13, .15, 0], Z);
}
function officina() {
  const M = new Modello(), L = 3.0, D = 1.22, H = 2.55, col = [.105, .13, .125], dentro = Q => ferro(Q, 1.1, .55), y = .04;
  M.con([0, -.02, -.60], ruota(.008, 0, -.012), 1, () => {
    // la scatola: fondo, fianchi, tetto, telaio
    tinta(M, col, .60, .45); ondulata(M, [L, .10, -D], [-1, 0, 0], Y, L * 2, H - .16, 28, dentro); ondulata(M, [L, .10, D], [0, 0, -1], Y, D * 2, H - .16, 12, dentro); ondulata(M, [-L, .10, -D], Z, Y, D * 2, H - .16, 14, dentro, k => k > 4 && k < 9 ? [[0, .42], [.80, 1]] : [[0, 1]]); ondulata(M, [-L, H, D], X, [0, 0, -1], L * 2, D * 2, 28, dentro); legno(M, .8); trave(M, [-L, y, 0], [L, y, 0], D * 2, .06, Y);
    tinta(M, V.per(col, .9), .62, .45); for (const z of [D, -D]) { for (const x of [L, -L]) trave(M, [x, -.12, z], [x, H + .03, z], .13, .13, Z); trave(M, [-L, H - .02, z], [L, H - .02, z], .11, .12, Y); trave(M, [-L, .02, z], [L, .02, z], .11, .16, Y); } for (const x of [L, -L]) { trave(M, [x, H - .02, -D], [x, H - .02, D], .11, .12, Y); trave(M, [x, .02, -D], [x, .02, D], .11, .16, Y); }
    // il fianco alzato, su due pali spaiati
    tinta(M, col, .62, .5); const B = V.n([0, .16, 1]); ondulata(M, [L - .05, H + .02, D + .05], [-1, 0, 0], B, L * 2 - .1, 2.05, 28, dentro, k => k > 20 && k < 24 ? [[0, .70]] : [[0, 1]]); for (const [x, c] of [[-2.55, 1.4], [2.60, 1.9]]) { ferro(M, c, .55); asta(M, [x * 1.02, -.9, D + 1.95], [x, H + .33, D + 1.88], .042, 6); } ferro(M, 1.5); trave(M, [-2.85, H + .27, D + 1.88], [2.85, H + .27, D + 1.88], .07, .08, Y);
    // la trave del paranco, il motore appeso
    ferro(M, 1.5, .5); putrella(M, [.55, H - .20, -D + .1], [.55, H - .12, D + 1.62], .13, .18, Y, .025); M.con([.55, H - .24, D + .95], null, 1, () => { ferro(M, 2.2, .4); trave(M, [0, .04, -.09], [0, .04, .09], .20, .16, Y); M.tornio([[.15, -.055], [.15, .055], [.08, .06], [.0004, .06]], 11, [0, -.13, 0], X); ferro(M, 1.7); M.tornio([[.15, -.055], [.0004, -.055]], 11, [0, -.13, 0], X); catenella(M, [[0, -.24, 0], [.01, -.50, 0], [0, -.70, 0]], .10, .014); corda(M, [[.02, -.14, .14], [.06, -.8, .17], [.03, -1.45, .15], [.0, -.9, .22], [-.02, -.14, .13]], .013, 2, 3); });
    M.con([.55, 1.18, D + .95], ruota(.06, .55, .05), 1.15, () => motoreSpoglio(M)); ferro(M, 1.8); for (const s of [1, -1]) asta(M, [.55 + s * .16, 1.40, D + .95 - s * .1], [.55, 1.70, D + .95], .014, 4);
    // il banco: tavola grossa, morsa, sotto le casse
    legno(M, 1.3); trave(M, [-2.55, .94, -.72], [.0, .94, -.72], .78, .07, Y); legno(M, .9); trave(M, [-2.45, .40, -.72], [-.1, .40, -.72], .62, .035, Y); ferro(M, 1.4); for (const x of [-2.42, -.14]) for (const z of [-.42, -1.02]) trave(M, [x, .05, z], [x, .91, z], .06, .06, Z, false); M.con([-.45, .98, -.45], ruota(0, .3, 0), 1, () => { ferro(M, 2.3, .35); trave(M, [0, 0, 0], [0, .11, 0], .14, .16, Z); trave(M, [0, .14, -.13], [0, .14, .05], .15, .12, Y); trave(M, [0, .14, .12], [0, .14, .18], .15, .12, Y); acciaio(M, 1.5, .2); M.tornio([[.018, .0], [.018, .20], [.0004, .20]], 6, [0, .12, .16], Z); asta(M, [-.12, .12, .34], [.12, .12, .34], .010, 4); });
    for (const [x, z, r, h, c] of [[-2.25, -.85, .075, .22, [.13, .05, .03]], [-2.05, -.90, .06, .16, [.10, .11, .08]], [-1.80, -.55, .09, .10, [.07, .065, .06]]]) { osso(M, c); vaso(M, [x, .975, z], r, h, 7); } ferro(M, 2.3, .35); M.con([-1.25, 1.02, -.62], ruota(0, .4, 0), 1, () => { trave(M, [-.25, 0, 0], [.25, 0, 0], .13, .08, Y); M.tornio([[.10, 0], [.10, .05], [.06, .06], [.06, .10], [.0004, .10]], 9, [.02, .04, 0], Y); }); tanica(M, [-.45, .62, -.75], ruota(0, 1.5, 0));
    // gli attrezzi sul muro, in fila per grandezza su una tavola
    legno(M, .85); trave(M, [-2.5, 1.72, -D + .09], [-.05, 1.72, -D + .09], .03, .72, Y); for (let k = 0; k < 7; k++) { const x = -2.30 + k * .19, l = .60 - k * .055; acciaio(M, 1.5 + .4 * (k % 3), .30); M.con([x, 1.99, -D + .12], ruota(0, 0, .03 * Math.sin(k * 2)), 1, () => { trave(M, [0, -l, 0], [0, 0, 0], .034, .014, Z); M.poli([[-.042, -.01, .010], [-.036, -.075, .010], [.036, -.075, .010], [.042, -.01, .010], [.016, -.035, .010], [-.016, -.035, .010]], Z); M.poli([0, 1, 2, 3, 4, 5].map(q => [Math.cos(q * 1.05) * .036, -l + Math.sin(q * 1.05) * .036, .010]), Z); }); }
    legno(M, 1.5); trave(M, [-.72, 1.46, -D + .13], [-.72, 1.94, -D + .13], .035, .03, Z); ferro(M, 2.2, .35); trave(M, [-.84, 1.93, -D + .13], [-.60, 1.93, -D + .13], .07, .07, Y); M.con([-.32, 1.72, -D + .13], ruota(0, 0, .25), 1, () => { acciaio(M, 1.4); ritaglio(M, [[-.05, -.30], [.0, -.30], [.09, .18], [-.07, .18]], .010, [0, 0, 0], X, Y); legno(M, 1.6); trave(M, [.01, .17, 0], [.01, .29, 0], .14, .03, Z); });
    // a destra: scaffale di lamiera con gomme e cerchioni, il bidone dell'olio
    pneumatico(M, [2.35, .24, -.55], V.n([.02, 1, .03]), .46, .16, { seg: 11, coperto: true, nero: .030 }); pneumatico(M, [2.38, .55, -.53], V.n([.03, 1, -.04]), .45, .15, { seg: 11, coperto: true, nero: .034 }); pneumatico(M, [2.40, .84, -.55], V.n([-.05, 1, .03]), .43, .14, { seg: 11, nero: .028 }); tinta(M, [.17, .045, .028], .6, .4); bidone(M, [1.45, .52, -.82], Y, .29, .88, { seg: 8, seme: 5, ammacca: .6 }); M.con([1.40, 1.72, -D + .14], null, 1, () => coppa(M, [0, 0, 0], Z, .20, .3));
    // una lampada a olio, spenta; la tenda a un capo
    ottone(M, .8); M.tornio([[.055, 0], [.06, .05], [.035, .06], [.05, .13], [.03, .19], [.05, .20], [.0004, .24]], 8, [-1.55, H - .52, .30], Y); ferro(M, 1.4); asta(M, [-1.55, H - .28, .30], [-1.55, H - .06, .30], .010, 3); tenda(M, [-2.90, H - .10, D + .02], X, Z, .85, 1.95, [.16, .125, .082], 3, 4);
  });
  // fuori: una gomma appoggiata
  pneumatico(M, [2.62, .42, 1.25], V.n([1, .30, .15]), .46, .15, { seg: 12, nero: .032 }); straccio(M, [2.66, 2.80, 1.32], [0, 1, 0], [.65, -.35, -.3], .24, .95, SCIALBO, 2); duna(M, [3.05, 0, -1.9], [-3.05, 0, -1.9], [0, 0, -1], .40, 1.1, 4, 12); return M.fine();
}

// ------------------------------------------------------------------ quello che c'era già: rampa, serbatoio, container, traliccio, copertoni
const tondo = (M, c, asse, r, h, seg = 10) => M.tornio([[r, -h], [r, h], [r * .55, h * 1.02], [.0004, h * .9]], seg, c, asse);
const RL = 4.5, RH = 1.7, RW = 2.8, LT = RW - .18, LP = RW + .12, profilo = z => RH * Math.pow(lim((z + RL) / (2 * RL), 0, 1), 1.45);
function rampa() {
  const M = new Modello(), r = caso(71), n = 24;
  for (let k = 0; k < n; k++) { // tavole di traverso, qualcuna sporge e qualcuna è spezzata
    const z0 = -RL + 2 * RL * k / n + .012, z1 = -RL + 2 * RL * (k + 1) / n - .012, a = RW + .02 + .16 * r(), b = k === 7 ? .95 : k === 15 ? 1.3 : RW + .02 + .16 * r(), c = mix(z0, z1, .5), i = Math.atan2(profilo(z1) - profilo(z0), z1 - z0), y = profilo(c) - .030; legno(M, .72 + .55 * r());
    M.con([0, y, c], ruota(-i, (r() - .5) * .012, 0), 1, () => trave(M, [a, 0, 0], [-b, 0, 0], (z1 - z0) / Math.cos(i), .05, [0, 1, 0]));
  }
  M.due(s => { // due corsie di lamiera, imbullonate, con le frecce dipinte
    for (let k = 0; k < 3; k++) { const z0 = -RL + 3 * k + .05, z1 = z0 + 3.02; M.vernice(k === 2 ? [.24, .045, .028] : k === 1 ? [.23, .155, .062] : [.21, .20, .18], .74 + .1 * r(), .55); foglio(M, (i, j) => { const z = mix(z0, Math.min(z1, RL + .06), j / 5), x = .62 + i * .68 + (s > 0 ? .04 : 0) * k; return [x, profilo(z) + .012 + .004 * k + .010 * Math.max(0, rum(x * 2 + k * 5, z * 1.7)), z]; }, 2, 5, { gira: true, sp: .012, nudo: true }); M.ferro(.6); for (const z of [z0 + .12, z1 - .2]) for (const x of [.74, 1.86]) dadi(M, [x, profilo(z) + .015, z], [x, profilo(z) + .015, z], 1, [0, 1, 0], .032); }
    M.vernice([.40, .35, .26], .40, .7); for (const zc of [.4, 2.1, 3.7]) for (const u of [1, -1]) { const p = (x, z) => [1.30 + x, profilo(z) + .030, z]; M.poli([p(u * .40, zc - .42), p(u * .40, zc - .18), p(0, zc + .30), p(0, zc + .06)], [0, 1, 0]); }
  });
  M.due(() => { // fianchi: traliccio di tubi sotto le tavole
    M.ferro(.85, [.17, .13, .10]); const Z = [-2.4, -.7, 1.0, 2.7, 4.35]; asta(M, [LT, .06, -2.6], [LT, .06, 4.45], .045, 5); for (let k = 1; k < 5; k++) trave(M, [LT, profilo(Z[k - 1]) - .11, Z[k - 1]], [LT, profilo(Z[k]) - .11, Z[k]], .10, .10, [0, 1, 0], false); Z.forEach((z, k) => { asta(M, [LT, -1.2, z], [LT, profilo(z) - .06, z], .05, 5); if (k) asta(M, [LT, .08, Z[k - 1]], [LT, profilo(z) - .12, z], .032); });
    trave(M, [LP, -1.2, 4.42], [LP, 3.3, 4.42], .13, .13); M.vernice([.24, .15, .055], .6, .6); trave(M, [LP, 2.1, 4.42], [LP, 2.5, 4.42], .15, .15, [0, 0, 1], false);
    tela(M, [.17, .125, .080]); for (const y of [2.86, 2.95]) trave(M, [LP, y - .035, 4.42], [LP, y + .035, 4.42], .165, .165, [0, 0, 1], false);
  });
  M.ferro(.85, [.17, .13, .10]); for (const z of [1.0, 2.7, 4.35]) trave(M, [LT, profilo(z) - .11, z], [-LT, profilo(z) - .11, z], .11, .11); asta(M, [LT, .08, 4.35], [-LT, profilo(4.35) - .16, 4.35], .035); asta(M, [-LT, .08, 4.35], [LT, profilo(4.35) - .16, 4.35], .035);
  for (const [x, z, k] of [[1.75, 3.55, 5], [-1.8, 3.5, 5], [-.1, 3.7, 2]]) for (let i = 0; i < k; i++) pneumatico(M, [x + .05 * Math.sin(i * 3 + x), .15 + i * .275, z + .05 * Math.cos(i * 2)], [0, 1, 0], .43, .137, { seg: 9, coperto: i < k - 1 });
  M.vernice([.13, .24, .22], .7, .5); bidone(M, [-.1, .98, 3.7], [0, 1, 0], .28, .84, { seg: 9 }); straccio(M, [LP + .06, 3.05, 4.42], [0, 1, 0], [.35, -.1, -.95], .34, .95, STRACCIO, 1); straccio(M, [-LP - .06, 3.0, 4.42], [0, 1, 0], [-.2, -.2, -.95], .30, 1.1, STRACCIO, 4);
  return M.fine();
}
const pezziRampa = Array.from({ length: 6 }, (_, k) => { const a = -RL + 1.5 * k, b = a + 1.5; return [RW, -RW].flatMap(x => [[x, -.8, a], [x, -.8, b], [x, profilo(a) + .012, a], [x, profilo(b) + .012, b]]); });

// ------------------------------------------------------------------ serbatoio dell'acqua, vuoto
function serbatoio() {
  const M = new Modello(), S = [[1, 1], [-1, 1], [-1, -1], [1, -1]], g = (y, k) => { const q = mix(2.0, 1.28, lim((y + 1.5) / 7.0, 0, 1)); return [S[k & 3][0] * q, y, S[k & 3][1] * q]; }, R = 1.95, Y0 = 5.75, Y1 = 8.45;
  M.ferro(.88, [.19, .15, .12]); for (let k = 0; k < 4; k++) { trave(M, g(-1.5, k), g(5.55, k), .20, .20, [0, 0, 1], false); for (const y of [.35, 2.95, 5.45]) trave(M, g(y, k), g(y, k + 1), .11, .11, [0, 1, 0], false); for (const [a, b] of [[.4, 2.9], [3.0, 5.4]]) { if (!(k === 1 && a > 1)) asta(M, g(a, k), g(b, k + 1), .034); if (!(k === 2 && a < 1)) asta(M, g(a, k + 1), g(b, k), .034); } }
  legno(M, .8); for (let k = -5; k <= 5; k++) { const w = Math.sqrt(Math.max(.1, 2.35 ** 2 - (k * .42) ** 2)); trave(M, [-w, 5.62, k * .42], [w, 5.62, k * .42], .38, .07); }
  M.vernice([.24, .215, .165], .46, .72); foglio(M, (i, j) => { const a = i / 20 * TAU, q = R + .035 * (j % 2) - .10 * Math.max(0, rum(Math.cos(a) * 2 + 3, j * .8 + Math.sin(a) * 2)); return [Math.cos(a) * q, mix(Y0 - .08, Y1, j / 5), Math.sin(a) * q]; }, 20, 5, { chiusa: true, gira: true, sp: .03, buco: (i, j, p) => Math.hypot((p[0] + 1.1) / .75, (p[1] - 7.3) / .62, p[2] < 0 ? 0 : 5) - 1 + .25 * Math.sin(p[1] * 9), retro: M => M.ferro(1, [.08, .05, .035]) });
  M.ferro(.95, [.20, .13, .09]); foglio(M, (i, j) => { const a = i / 20 * TAU, q = [R + .16, R * .55, .10][j]; return [Math.cos(a) * q, [Y1 - .02, Y1 + .42, Y1 + .74][j] + .05 * Math.sin(i * 2.5) * (j === 0 ? 1 : 0), Math.sin(a) * q]; }, 20, 2, { chiusa: true, gira: true, sp: .025, buco: (i, j) => i > 3 && i < 6 && j < 1.5 ? -.4 : 1, retro: M => M.ferro(1, [.08, .05, .035]) }); M.ferro(.8); tondo(M, [0, Y1 + .78, 0], [0, 1, 0], .16, .06, 8);
  for (const y of [Y0 + .25, Y0 + 1.35, Y1 - .20]) M.tornio([[R + .045, -.035], [R + .06, 0], [R + .045, .035]], 20, [0, y, 0], [0, 1, 0]);
  const tr = M.tr; M.tr = { p: p => { const a = p[0] / R; return [Math.sin(a) * (R + p[2]), p[1], Math.cos(a) * (R + p[2])]; }, n: n => n }; M.vernice([.30, .045, .028], .45, .5); scritta(M, 'VUOTO', [0, 7.08, .075], [1, 0, 0], [0, 1, 0], .82, { sp: .03, retro: false, ogni: k => k === 3 ? { storta: -.22, giu: 1 } : {} }); M.tr = tr;
  M.ferro(.8, [.20, .16, .13]); M.due(() => asta(M, [.24, -.8, 2.02], [.24, 5.9, 1.98], .026)); for (let k = 0; k < 13; k++) if (k !== 4 && k !== 9) asta(M, [-.24, .35 + k * .42, 2.01], [.24, .35 + k * .42, 2.01], .018);
  M.tubo(morbida([[-.4, 5.6, -.4], [-.4, 3, -.4], [-.42, .9, -.42], [-.2, .55, -.5], [.6, .5, -.6]], 3), .085, 7); M.vernice([.33, .05, .03], .5, .5); M.tornio([[.22, -.02], [.24, 0], [.22, .02], [.18, 0]], 10, [.05, .78, -.52], [0, 1, 0]);
  M.mat([.30, .265, .225], .92, 0, 0, TIPO.OSSO); for (let k = 0; k < 4; k++) { const p = g(0, k); M.scatola([p[0], -.35, p[2]], [.34, .52, .34], .04); }
  return M.fine();
}

// ------------------------------------------------------------------ container ammaccato con un'anta aperta
function container() {
  const M = new Modello(), X = 1.22, H = 2.59, Z = 3.03, col = [.115, .058, .042], p = .40, n = Math.floor(2 * Z / p) * 4, onda = [[0, 0], [.32 * p, 0], [.5 * p, 1], [.82 * p, 1], [p, 0]], botta = (z, y) => .34 * Math.exp(-(((z - .9) / .8) ** 2) - (((y - 1.5) / .7) ** 2)), dentro = M => M.ferro(1, [.10, .062, .044]);
  M.con([0, -.10, 0], ruota(.012, 0, -.03), 1, () => {
    M.due(s => { M.vernice(col, .36, .72); grecata(M, n, () => [[.14, H - .10]], (u, v, h) => [X - .045 + h * .036 - (s > 0 ? botta(u - Z, v) : 0), v, u - Z + .06], { onda, nv: 3, sotto: dentro, gira: true }); });
    M.vernice(col, .44, .75); grecata(M, n, k => k > 19 && k < 29 ? [[-X, -.35], [.55, X]] : [[-X, X]], (u, v, h) => [v, H - .03 + h * .02 - .12 * Math.exp(-(((u - 2.1) / 1.0) ** 2) - v * v), u - Z + .06], { onda, nv: 2, sotto: dentro, gira: false });
    M.vernice(V.per(col, .85), .40, .7); for (const x of [X, -X]) { for (const z of [Z, -Z]) trave(M, [x * .985, 0, z * .99], [x * .985, H, z * .99], .11, .11, [0, 0, 1]); for (const y of [.07, H - .05]) trave(M, [x * .985, y, -Z], [x * .985, y, Z], .10, y < 1 ? .15 : .10, [0, 1, 0], false); } for (const z of [Z * .99, -Z * .99]) for (const y of [.07, H - .05]) trave(M, [X, y, z], [-X, y, z], .10, .14, [0, 1, 0], false);
    M.vernice(col, .40, .72); grecata(M, 22, () => [[.14, H - .10]], (u, v, h) => [X - .08 - u, v, -Z + .05 + (1 - h) * .036 + .03 * rum(u, v)], { onda, nv: 1, sotto: dentro, gira: true }); legno(M, .7); M.poli([[X, .15, Z], [-X, .15, Z], [-X, .15, -Z], [X, .15, -Z]], [0, 1, 0]);
    const anta = (o, g, s) => M.con(o, ruota(0, g, 0), 1, () => { M.vernice(V.per(col, 1.1), .38, .7); trave(M, [s * .58, .12, 0], [s * .58, H - .12, 0], 1.14, .05, [0, 0, 1]); M.ferro(.7, [.24, .22, .20]); for (const x of [.32, .86]) { asta(M, [s * x, .05, .06], [s * x, H - .08, .06], .022, 5); trave(M, [s * x, 1.05, .08], [s * (x + .24), 1.05, .10], .05, .03); } }); anta([X - .04, 0, Z], -.03, -1); anta([-X + .04, 0, Z], -1.95, 1);
    legno(M, .9); M.scatola([.55, .47, -2.2], [.42, .32, .45], .02, ruota(0, .15, 0)); legno(M, 1.15); M.scatola([-.45, .39, -1.9], [.33, .24, .36], .02, ruota(0, -.35, 0)); M.vernice([.13, .24, .22], .7, .5); bidone(M, [.62, .57, -.9], [0, 1, 0], .28, .84, { seg: 8 }); bidone(M, [-.35, .30, .5], [.94, 0, .34], .28, .84, { seg: 9, base: true });
    M.vernice([.33, .285, .205], .22, .7); for (const g of [1, -1]) M.con([g * (X + .004), 1.5, g > 0 ? -1.2 : .2], ruota(0, g * 1.5708, 0), 1, () => scritta(M, 'SALE', [0, 0, 0], [1, 0, 0], [0, 1, 0], .72, { sp: .012, retro: false }));
  });
  return M.fine();
}

// ------------------------------------------------------------------ traliccio della corrente, senza cavi: le pendenze diverse le dà posti.js
function traliccio() {
  const M = new Modello(), L = [[1, 1], [-1, 1], [-1, -1], [1, -1]], Y = [-1.6, 1.2, 3.6, 5.7, 7.5, 9.0, 10.3, 11.5, 12.7, 13.9, 15.0], w = y => y < 9 ? mix(1.62, .52, lim((y + 1.6) / 10.6, 0, 1)) : mix(.52, .36, (y - 9) / 6), P = (k, i) => { const q = w(Y[k]); return [L[i & 3][0] * q, Y[k], L[i & 3][1] * q]; }, via = new Set(['3/1', '6/2', '7/0', '2/3']);
  M.ferro(.72, [.27, .255, .235], .55); for (let i = 0; i < 4; i++) for (const [a, b] of [[0, 5], [5, 10]]) trave(M, P(a, i), P(b, i), a ? .085 : .12, a ? .085 : .12, [0, 0, 1], false); for (let k = 1; k <= 10; k++) for (let i = 0; i < 4; i++) { if (!via.has(`${k}/${i}`)) asta(M, P(k - 1, i), P(k, i + 1), .034); if (k < 7) asta(M, P(k - 1, i + 1), P(k, i), .034); if (k % 2 === 0 || k > 6) asta(M, P(k, i), P(k, i + 1), .032); }
  for (const [k, l, giu] of [[8, 2.7, [0, -.55]], [6, 3.2, [-.9, 0]]]) M.due(s => { const y = Y[k], q = w(y), g = giu[s > 0 ? 0 : 1], T = [l, y + .12 + g, 0]; for (const z of [q, -q]) { trave(M, [q, y, z], V.add(T, [0, 0, z * .2]), .07, .07, [0, 1, 0], false); asta(M, [w(Y[k + 1]), Y[k + 1], z], V.add(T, [0, .04, z * .2]), .03); } for (const t of [.35, .68]) { const a = V.mix([q, y, q], V.add(T, [0, 0, q * .2]), t), b = V.mix([q, y, -q], V.add(T, [0, 0, -q * .2]), t); asta(M, a, b, .026); asta(M, a, V.mix([w(Y[k + 1]), Y[k + 1], q], V.add(T, [0, .04, q * .2]), t), .024); }
    if (g > -.8) { M.mat([.16, .075, .045], .25, 0, .2, TIPO.VERNICE); M.tornio([[.03, -.95], [.10, -.90], [.04, -.80], [.10, -.74], [.04, -.64], [.10, -.58], [.04, -.48], [.10, -.42], [.03, -.32], [.02, 0]], 7, T, [0, 1, 0]); M.ferro(.72, [.27, .255, .235], .55); if (g < 0) fune(M, V.add(T, [0, -.95, 0]), [l - .9, y - 5.2, .8], -.35, .028, 5); } });
  trave(M, [0, 14.9, .36], [0, 14.9, -.36], .06, .06); asta(M, [.36, 15, .36], [0, 16.1, 0], .034); asta(M, [-.36, 15, .36], [0, 16.1, 0], .034); asta(M, [.36, 15, -.36], [0, 16.1, 0], .034); asta(M, [-.36, 15, -.36], [0, 16.1, 0], .034);
  M.vernice([.30, .20, .055], .6, .6); ritaglio(M, [[-.36, -.30], [.36, -.30], [0, .34]], .012, [0, 2.7, w(2.7) + .06], [1, 0, 0], [0, 1, 0]); scuro(M); ritaglio(M, [[-.05, -.20], [.08, .02], [.015, .02], [.06, .19], [-.08, -.03], [-.015, -.03]], .012, [0, 2.7, w(2.7) + .072], [1, 0, 0], [0, 1, 0], { retro: false }); M.mat([.30, .265, .225], .92, 0, 0, TIPO.OSSO); for (let i = 0; i < 4; i++) { const p = P(0, i); M.scatola([p[0] * .93, -.42, p[2] * .93], [.30, .60, .30], .04); }
  return M.fine();
}

// ------------------------------------------------------------------ mucchio di gomme
function copertoni() {
  const M = new Modello(), r = caso(12), G = []; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + .3; G.push([[Math.cos(a) * .98, .10, Math.sin(a) * .92], [.12 * Math.cos(a), 1, .12 * Math.sin(a)], .46, .15]); } for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + .8; G.push([[Math.cos(a) * .55, .40 + .03 * k, Math.sin(a) * .52], [.22 * Math.cos(a), 1, .20 * Math.sin(a)], .45, .15]); }
  G.push([[.05, .72, .02], [.12, 1, -.10], .47, .16], [[1.58, .30, .55], [.86, .50, .12], .46, .14], [[-1.42, .33, -.75], [-.72, .60, -.30], .44, .15], [[-.35, .16, 1.62], [.05, 1, .06], .55, .19], [[.20, .92, -.05], [.45, .85, .20], .40, .12]);
  for (const [c, a, q, b] of G) pneumatico(M, c, V.n([a[0] + .06 * (r() - .5), a[1], a[2] + .06 * (r() - .5)]), q, b, { seg: 11, nero: .030 + .016 * r() }); M.ferro(.8, [.24, .20, .17]); trave(M, [.1, -.8, .05], [.22, 2.35, -.05], .07, .07); straccio(M, [.22, 2.20, -.05], [0, 1, 0], [-.45, .02, -.85], .34, 1.0, SCIALBO, 3);
  return M.fine();
}



export default {
  relitto: { corpo: taxi, gusci: [...solidi('taxi', TAXI.posa, TAXI.giro), blocco([1.62, .25, -.95], [.27, .27, .30], .3)], basso: [.62, .32], raggio: 3 },
  furgone: { corpo: furgone, gusci: [...solidi('furgone', FURGONE.posa, FURGONE.giro), tronco([1.05, -.1, -2.25], [1.05, .80, -2.25], .30, .30, 8)], basso: [.62, .32], raggio: 3.2 },
  utilitaria: { corpo: utilitaria, gusci: solidi('utilitaria', UTILITARIA.posa, UTILITARIA.giro).concat([blocco([-.02, 1.42, -.25], [.40, .20, .46])]), basso: [.62, .32], raggio: 2.4 },
  pattuglia: { corpo: pattuglia, gusci: solidi('pattuglia', PATTUGLIA.posa, PATTUGLIA.giro), basso: [.62, .32], raggio: 3 },
  campagna: { corpo: campagna, gusci: solidi('campagna', CAMPAGNA.posa, CAMPAGNA.giro), basso: [.62, .32], raggio: 3 },
  coupe: { corpo: coupe, gusci: solidi('coupe', COUPE.posa, COUPE.giro).concat([[[-1.5, -.1, 2.2], [1.6, -.1, 2.2], [-.9, .55, 1.95], [1.0, .55, 1.95], [-1.4, -.1, 1.1], [1.5, -.1, 1.1], [-.8, .5, 1.6], [.9, .5, 1.6]]]), basso: [.62, .32], raggio: 3 },
  rampa: { corpo: rampa, gusci: pezziRampa, basso: [.62, .32], raggio: 6 },
  autobus: { corpo: autobus, gusci: pezziBus, basso: [.62, .32], raggio: 6 },
  totem: { corpo: totem, gusci: [tronco([0, -1, 0], [-.11, 3.9, 0], .15, .09, 6), tronco([.02, -.1, .02], [.02, .30, .02], .50, .48, 8), blocco([-.88, 2.2, .04], [.18, .85, .06]), blocco([.68, 2.42, .05], [.18, .50, .16])], basso: [.62, .32], raggio: 1.2 },
  cartello: { corpo: cartello, gusci: [tronco([-.45, -1.2, -.02], [-.41, 2.96, -.02], .055, .055, 4), tronco([.42, -1.2, -.02], [.33, 2.96, -.02], .055, .055, 4), blocco([-.14, 2.34, .05], [.95, .35, .05]), blocco([-.01, 1.30, .04], [.42, .42, .04])], basso: [.62, .32], raggio: 1.4 },
  cartellone: { corpo: cartellone, gusci: [blocco([-1.95, 2.4, -.42], [.15, 3.9, .15]), blocco([1.95, 2.4, -.42], [.15, 3.9, .15]), blocco([-.75, 4.65, -.03], [2.25, 1.75, .10]), blocco([2.25, 3.77, -.03], [.75, .87, .10]), blocco([0, 3.07, -.95], [2.72, .08, .48]), blocco([-1.75, 3.35, -1.26], [.85, .25, .15]), blocco([2.42, 1.95, -1.62], [.22, 2.0, .06])], basso: [.62, .32], raggio: 3.6 },
  bibite: { corpo: bibite, gusci: [blocco([0, 1.02, -.33], [.54, 1.05, .43]), [[-2.05, 2.62, 1.28], [1.31, 2.68, 1.28], [-2.05, 2.78, 1.28], [1.31, 2.82, 1.28], [-2.05, 2.16, -1.18], [1.31, 2.20, -1.18], [-2.05, 2.32, -1.18], [1.31, 2.36, -1.18]], tronco([-1.82, -.8, 1.06], [-1.85, 2.62, 1.06], .06, .06, 4), tronco([1.12, -.8, 1.02], [1.10, 2.66, 1.02], .06, .06, 4), tronco([-1.75, -.8, -.94], [-1.80, 2.28, -.94], .06, .06, 4), tronco([1.10, -.8, -.94], [1.06, 2.32, -.94], .06, .06, 4), blocco([-1.15, .42, -.27], [.26, .48, .28], .2)], basso: [.62, .32], raggio: 2.6 },
  pompa: { corpo: pompa, gusci: [blocco([.02, -.2, 0], [1.36, .37, .60]), blocco([-.39, .92, -.02], [.34, .76, .24]), tronco([-.34, 1.91, -.20], [-.34, 1.91, .22], .36, .36, 8), tronco([.78, .1, .02], [.78, 1.05, .02], .31, .31, 8), blocco([-1.20, .40, .02], [.07, .42, .50])], basso: [.62, .32], raggio: 1.9 },
  lampione: { corpo: lampioneFermo, gusci: [tronco([0, -1.2, 0], [0, .08, 0], .36, .36, 4), tronco([0, 0, 0], [-.14, 3.3, .04], .12, .09, 6), tronco([-.14, 3.3, .04], [-.75, 6.6, .20], .09, .08, 6)], basso: [.62, .32], raggio: 1.8 },
  lampione_rotto: { corpo: lampioneRotto, gusci: [tronco([0, -1.2, 0], [0, .08, 0], .36, .36, 4), tronco([0, 0, 0], [.03, 2.40, 0], .12, .09, 6), tronco([.10, 2.45, 0], [3.02, .30, .22], .08, .07, 6), tronco([2.95, .32, .21], [4.18, .08, .62], .06, .06, 5), blocco([4.48, .08, .74], [.42, .10, .24], -.35)], basso: [.62, .32], raggio: 5 },
  semaforo: { corpo: semaforoMorto, gusci: [tronco([0, -1.2, 0], [0, .08, 0], .36, .36, 4), tronco([0, 0, 0], [-.30, 5.4, .55], .12, .08, 6), tronco([-.28, 5.2, .5], [-.30, 5.35, 3.5], .06, .06, 5), blocco([-.28, 4.30, 3.25], [.30, .55, .34]), blocco([.24, 2.88, .16], [.24, .50, .20])], basso: [.62, .32], raggio: 3.6 },
  falo: { corpo: falo, gusci: [tronco([0, 0, 0], [-.03, 1.03, 0], .33, .31, 8), tronco([-1.25, 0, .75], [-1.23, .60, .74], .47, .45, 8), tronco([.70, 0, 1.42], [.70, .33, 1.42], .50, .48, 8), blocco([1.52, .14, -.36], [.38, .16, .60]), tronco([-1.77, -.8, -1.19], [-1.72, 2.36, -1.25], .05, .05, 4), tronco([1.67, -.8, -1.09], [1.62, 2.60, -1.15], .05, .05, 4), [[-1.72, 2.20, -1.25], [1.62, 2.44, -1.15], [1.88, .20, -3.15], [-1.95, .14, -3.20], [-1.72, 1.92, -1.25], [1.62, 2.16, -1.15], [1.88, -.2, -3.05], [-1.95, -.2, -3.10]]], fuochi: [{ p: [0, .97, 0], r: .30, l: 1.35, notte: true }], basso: [.62, .32], raggio: 3.6 },
  guardrail: { corpo: barrieraStrada, gusci: [[-3, -.9].flatMap(x => [.10, .80].flatMap(y => [-.17, .05].map(z => [x, y, URTO([x, .62, z])[2]]))), [-.9, .35].flatMap(x => [.05, x > 0 ? .64 : .76].flatMap(y => [-.17, .05].map(z => [x, y, URTO([x, .62, z])[2]]))), [.35, 1.7].flatMap(x => [.05, x < 1 ? .64 : .78].flatMap(y => [-.17, .05].map(z => [x, y, URTO([x, .62, z])[2]]))), [1.7, 3].flatMap(x => [.10, .86].flatMap(y => [-.17, .05].map(z => [x, y, URTO([x, .62, z])[2]])))], basso: [.62, .32], raggio: 3.6 },
  barriera: { corpo: () => opaco(barriera), gusci: [...NJ.map(([o, g, t]) => [-1.13, 1.13].flatMap(z => [[-.30, 0], [.30, 0], [-.27, .20], [.27, .20], [-.10, .82], [.10, .82]].map(([x, y]) => V.add(ruota(t, MEZZO + g, 0)([x, y, z]), o)))), blocco([.92, 1.2, -.72], [1.18, 1.1, .16], .06), tronco([-1.55, 0, -.95], [-1.55, 1.12, -.95], .49, .47, 8), tronco([-3.05, .74, .02], [-3.05, 1.02, .02], .46, .46, 8), tronco([2.40, .34, .64], [2.49, .46, .98], .46, .46, 8)], basso: [.62, .32], raggio: 4 },
  soccorso: { corpo: soccorso, gusci: [blocco([-.05, .80, 0], [.29, .92, .23]), blocco([-.11, 2.0, 0], [.36, .34, .28]), blocco([-.38, 1.22, .45], [.12, .48, .24], -.35)], basso: [.62, .32], raggio: 1.3 },
  officina: { corpo: () => opaco(officina), gusci: [blocco([0, 1.25, -1.84], [3.05, 1.38, .07]), blocco([3.0, 1.25, -.60], [.07, 1.38, 1.26]), blocco([-3.0, 1.25, -.60], [.07, 1.38, 1.26]), blocco([0, 2.54, -.60], [3.05, .07, 1.26]), blocco([0, -.05, -.60], [3.05, .11, 1.26]), blocco([-1.28, .52, -1.32], [1.28, .48, .40]), blocco([.55, 1.20, 1.57], [.40, .48, .42], .55), [[-2.95, 2.52, .68], [2.95, 2.52, .68], [-2.95, 2.64, .68], [2.95, 2.64, .68], [-2.95, 2.84, 2.70], [2.95, 2.84, 2.70], [-2.95, 2.96, 2.70], [2.95, 2.96, 2.70]]], basso: [.62, .32], raggio: 4.4 },
  serbatoio: { corpo: () => opaco(serbatoio), gusci: [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, z]) => tronco([x * 2.0, -1.5, z * 2.0], [x * 1.28, 5.5, z * 1.28], .16, .16, 4)).concat([tronco([0, 5.6, 0], [0, 8.6, 0], 2.05, 2.05, 8)]), basso: [.62, .32], raggio: 3 },
  container: { corpo: () => opaco(container), gusci: [blocco([1.18, 1.18, 0], [.07, 1.38, 3.03]), blocco([-1.18, 1.18, 0], [.07, 1.38, 3.03]), blocco([0, 2.48, 0], [1.22, .07, 3.03]), blocco([0, 1.18, -3.0], [1.22, 1.38, .06]), blocco([.60, 1.18, 3.03], [.60, 1.30, .05]), blocco([0, -.12, 0], [1.22, .16, 3.03])], basso: [.62, .32], raggio: 4 },
  traliccio: { corpo: traliccio, gusci: [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, z]) => tronco([x * 1.62, -1.6, z * 1.62], [x * .52, 9, z * .52], .10, .08, 4)).concat([blocco([0, 12, 0], [.46, 3, .46])]), basso: [.62, .32], raggio: 4 },
  copertoni: { corpo: copertoni, gusci: [[...tronco([0, -.2, 0], [0, .30, 0], 1.42, 1.36, 8)], [...tronco([0, .28, 0], [0, .92, 0], 1.02, .48, 7)], blocco([-.35, .12, 1.62], [.42, .24, .42]), tronco([.1, 0, .05], [.22, 2.3, -.05], .05, .05, 4)], basso: [.62, .32], raggio: 2.2 },
};
