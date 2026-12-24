// In fondo alla gola: il casello dell'autostrada, diventato una fortezza. La strada arriva da +Z; in mezzo al cortile aspetta l'Ariete.
//
// Che cos'era. L'autostrada passava di qui: il casello, un piazzale, poi la galleria sotto la montagna. La galleria è franata il giorno del crollo
// e il piazzale è rimasto un sacco chiuso con una bocca sola: il posto più facile da difendere di tutta la costa.
// Chi ci vive. Quelli che quel giorno erano in coda, e i loro figli. Le auto della coda sono passate sotto la pressa e fanno le due torri; la lamiera
// della pensilina fa le mura; i guardrail piantati in piedi tengono lontano chi vuole scavalcare. In cima alle torri ci sono la cabina di una motrice e il muso di un furgone.
// Il portone. I tabelloni delle corsie, imbullonati su un telaio di longheroni, scorrono su e giù davanti alle torri. Li tengono in equilibrio due grappoli di
// motori appesi a una catena d'ancora che gira su cerchioni di camion: quando i motori scendono il portone sale. Lo alzano a mano due argani, nel cortile.
// Il mezzo. Ogni sera il furgone portavalori ritirava l'incasso dalla stanza blindata. Dei soldi oggi non sa che farsene nessuno, della corazza sì:
// la porta tonda della stanza adesso chiude il furgone, il maglio con cui hanno sfondato il muro gli sta sul muso. Il buco è ancora lì.
// La luce. Qui non c'è corrente da quarant'anni: di notte si vede solo dove brucia qualcosa.
import { Modello, TIPO, V, lim, mix, sm, ruota, versoY } from '../attrezzi.js';
import { caso, rum } from '../rumore.js';
import { foglio, trave, putrella, asta, fune, pneumatico, sasso, ritaglio, scritta, traliccio, parete, pietra, mucchio, ringhiera, cemento, blocco, tronco, sposta, dente, disco, cerchio, dado } from '../grandi.js';
import { DONATORI, relitto } from '../recupero/carrozzeria.js';
import { semaforo, newJersey, sbarra, bombola } from '../recupero/strada.js';

const TAU = 6.28318, X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], L5 = { det: .5 };
/** Vernici di prima del crollo, dopo quarant'anni di sole e di sabbia */
const BIANCO = [.37, .335, .265], GIALLO = [.32, .205, .055], ROSSO = [.225, .055, .032], VERDE = [.070, .100, .074], BLU = [.055, .075, .098], NERO = [.030, .028, .026], CERATA = [.105, .105, .078], TELA = [.215, .165, .105], MATTONE = [.165, .072, .046];
const acciaio = (M, k = 1, rug = .78) => M.ferro(rug, V.per([.128, .107, .092], k), .62), sabbiato = (M, k = 1, rug = .38) => M.ferro(rug, V.per([.205, .193, .175], k), .48), grafite = (M, k = 1, rug = .45) => M.vernice(V.per([.056, .052, .047], k), rug, .6), zinco = (M, k = 1, rug = .55) => M.mat(V.per([.27, .265, .25], k), .48, .55, rug, TIPO.FERRO);
/** Ferro appena tagliato con la fiamma: ancora lucido */
const taglioVivo = M => M.mat([.66, .61, .53], .26, 1, .12, TIPO.FERRO);
const beton = (M, k = 1) => cemento(M, V.per([.205, .168, .132], k)), buio = M => M.mat([.013, .011, .010], .95, 0, 0, TIPO.GOMMA), vetro = M => M.mat([.075, .085, .078], .16, .1, 0, TIPO.GOMMA), gomma = (M, c = NERO, ruv = .7) => M.mat(c, ruv, 0, 0, TIPO.GOMMA), carbone = M => M.mat([.045, .034, .027], .95, 0, 0, TIPO.OSSO);
/** Il portone: quota Z delle torri, mezza luce, larghezza, profondità e altezza delle torri, loro centro */
const GZ = 14, LUCE = 4.95, PL = 3.3, PP = 2.7, PH = 9.3, PX = LUCE + PL / 2;
/** La saracinesca: piano in cui scorre, mezza larghezza, altezza, quota del bordo di sotto adesso che è alzata; quota della trave in cima, raggio delle carrucole, dove pendono i contrappesi */
const ZG = 15.74, SL = 5.16, SH = 6, ALZ = 7.6, TY = 14.5, RC = .50, CP = 8.92;
/** Fa f per il lato sinistro (x negative, la corsia è verso +X); s = 1 la specchia a destra */
const lato = (M, s, f) => s > 0 ? M.destra(f) : f();
/** Dentro lato() a destra tutto è allo specchio: f disegna un pezzo con le scritte dal verso giusto */
const dritto = (M, f) => { if (M.mx > 0) return f(); const t = M.tr, v = M.verso, g = p => [-p[0], p[1], p[2]]; M.tr = t ? { p: p => t.p(g(p)), n: n => t.n(g(n)) } : { p: g, n: g }; M.verso = -v; f(); M.tr = t; M.verso = v; };
/** Una vernice bruciata dal sole: del colore resta l'ombra. k = quanto ne sopravvive */
const arso = (c, k = .42) => { const g = c[0] * .38 + c[1] * .44 + c[2] * .18; return [mix(g * 1.06, c[0], k) * .74, mix(g * .95, c[1], k) * .74, mix(g * .82, c[2], k) * .74]; };
/** Fa f e poi brucia dal sole quello che ha disegnato: serve per i pezzi del magazzino, che hanno ancora il loro colore */
const arsi = (M, f, k = .42, rug = .20, scuro = 1) => { const n = M.c.length / 3; f(); for (let i = n; i < M.c.length / 3; i++) { const t = M.m[i * 4 + 3]; if (t > 1.3) continue; const c = arso([M.c[i * 3], M.c[i * 3 + 1], M.c[i * 3 + 2]], k); for (let q = 0; q < 3; q++) M.c[i * 3 + q] = c[q] * scuro; if (t < .1) M.m[i * 4 + 2] = Math.min(.8, M.m[i * 4 + 2] + rug); } };
/** Fila di teste di bullone viste da lontano: 4 triangoli l'una */
const borchie = (M, a, b, n, nn, r = .05) => { const R = versoY(nn); for (let k = 0; k < n; k++) { const c = V.add(V.mix(a, b, n > 1 ? k / (n - 1) : .5), nn, .015); M.poli(Array.from({ length: 6 }, (_, q) => V.add(c, R([Math.cos(q * 1.0472) * r, 0, Math.sin(q * 1.0472) * r]))), nn); } };
/** Lamiera ammaccata da o, lungo i vettori interi U e W, a nu x nw riquadri: guarda U x W, b = quanto è storta */
const lamiera = (M, o, U, W, nu, nw, b = .02, seme = 1) => { const N = V.n(V.x(U, W)); M.griglia((i, j) => V.add(V.add(V.add(o, U, i / nu), W, j / nw), N, i && j && i < nu && j < nw ? b * 2 * rum(i * 1.3 + seme, j * 1.7 + seme * 3) : 0), nu, nw); };
/** Tiene la parte del poligono piano dove p . n <= h */
const taglia = (P, n, h) => { const o = []; P.forEach((a, i) => { const b = P[(i + 1) % P.length], x = a[0] * n[0] + a[1] * n[1] - h, y = b[0] * n[0] + b[1] * n[1] - h; if (x <= 0) o.push(a); if (x * y < 0) o.push([mix(a[0], b[0], x / (x - y)), mix(a[1], b[1], x / (x - y))]); }); return o; };
/** Fusto da 200 litri, leggero: c centro, r raggio, l lunghezza; op.aperto: si vede dentro */
function fusto(M, c, asse, r = .29, l = .88, op = {}) {
  const h = l / 2, n = op.seg ?? 9, R = versoY(asse), giro = (q, y) => Array.from({ length: n }, (_, i) => V.add(c, R([Math.cos(i / n * TAU) * r * q, y, Math.sin(i / n * TAU) * r * q]))), K = [[1, -h], [.97, -h * .36], [1.05, -h * .31], [.98, h * .27], [1.05, h * .33], [.98, h]].map(([q, y]) => giro(q, y));
  M.griglia((i, j) => K[j][i % n], n, 5, { chiusa: true, gira: true }); if (!op.aperto) { M.poli(giro(.95, h - .02), R(Y)); return; } const e = M.mm, ec = M.col; carbone(M); M.griglia((i, j) => giro(.94, h - j * l * .45)[i % n], n, 1, { chiusa: true }); M.poli(giro(.94, h - l * .45), R(Y)); M.mm = e; M.col = ec;
}
/** Nastro di guardrail visto da lontano, da a a b, con la faccia verso n: 12 triangoli */
function nastro(M, a, b, n, piega = 0) { const d = V.sub(b, a), u = V.n(V.x(V.n(d), n)), W = [[-.155, -.02], [-.10, .04], [-.055, .04], [0, -.04], [.055, .04], [.10, .04], [.155, -.02]], m = piega ? 2 : 1; M.griglia((i, j) => { const [p, q] = W[i], t = j / m; return V.add(V.add(V.add(a, d, t), u, p * 1.3), n, q + piega * t * t); }, 6, m); }
/** Cartello stradale: solo forme e colori, bruciati. Guarda +Z. tipo: 'tondo' | 'ottagono' | 'triangolo' | 'curva' */
function cartello(M, tipo, r) {
  const P = (n, q, a = 0) => Array.from({ length: n }, (_, k) => [Math.cos(a + k / n * TAU) * q, Math.sin(a + k / n * TAU) * q]), strato = (C, z, c, rug = .50) => { M.vernice(c, rug, .6); M.poli(C.map(([a, b]) => [a, b, z]), Z); }, tri = q => [[-.87 * q, -.40 * q], [-.80 * q, -.52 * q], [.80 * q, -.52 * q], [.87 * q, -.40 * q], [.08 * q, .98 * q], [-.08 * q, .98 * q]];
  if (tipo === 'tondo') { strato(P(12, r), 0, ROSSO); strato(P(12, r * .74), .008, BIANCO); } else if (tipo === 'ottagono') { strato(P(8, r, .3927), 0, BIANCO); strato(P(8, r * .90, .3927), .008, ROSSO); strato([[-.6 * r, -.13 * r], [.6 * r, -.13 * r], [.6 * r, .13 * r], [-.6 * r, .13 * r]], .014, BIANCO); }
  else if (tipo === 'triangolo') { strato(tri(r), 0, ROSSO); strato(tri(r * .66), .008, BIANCO); strato([[-.07 * r, -.14 * r], [.07 * r, -.14 * r], [.05 * r, .36 * r], [-.05 * r, .36 * r]], .014, NERO, .2); }
  else { strato([[-r, -.34 * r], [r, -.34 * r], [r, .34 * r], [-r, .34 * r]], 0, NERO, .5); for (let k = 0; k < 3; k++) for (const s of [1, -1]) strato(taglia([[-.86, 0], [-.60, 0], [-.30, .32 * s], [-.56, .32 * s]].map(([a, b]) => [(a + k * .56) * r, b * r]), [1, 0], r * .97), .010, BIANCO); }
}
/** Un tabellone delle corsie: lamiera dipinta col bordo bianco. x e y angolo in basso a sinistra; segno: 'giu' = corsia aperta, 'strisce' = corsia chiusa */
function tabellone(M, x, y, l, h, col, segno, storto) {
  M.con([x + l / 2, y + h / 2, .17], ruota(0, 0, storto), 1, () => {
    const a = l / 2, b = h / 2, z = .025, q = (u0, v0, u1, v1) => M.poli([[u0, v0, z], [u1, v0, z], [u1, v1, z], [u0, v1, z]], Z); M.vernice(col, .36, .6); trave(M, [-a, 0, 0], [a, 0, 0], .04, h, Y);
    if (segno === 'strisce') { M.vernice(ROSSO, .30, .6); for (let k = -3; k < 6; k++) { const u = -a + k * .86, P = taglia(taglia([[u, -b], [u + .46, -b], [u + .46 + h, b], [u + h, b]], X, a - .04), [-1, 0], a - .04); if (P.length > 2) M.poli(P.map(([p, w]) => [p, w, z]), Z); } }
    else { M.vernice(BIANCO, .24, .6); q(-a + .09, -b + .09, a - .09, -b + .16); q(-a + .09, b - .16, a - .09, b - .09); q(-a + .09, -b + .16, -a + .16, b - .16); q(a - .16, -b + .16, a - .09, b - .16); q(-.24, -b * .06, .24, b * .70); M.poli([[-.80, -b * .06, z], [0, -b * .74, z], [.80, -b * .06, z]], Z); }
    M.ferro(.6); for (const v of [-b + .05, b - .05]) borchie(M, [-a + .3, v, z], [a - .3, v, z], 3, Z, .055);
  });
}
/** Catena d'ancora lungo una spezzata: l lunghezza della maglia, r raggio del tondino. lati: 6 maglie ovali, 4 a rombo (in alto bastano) */
function catena(M, pt, l, r, lati = 6) {
  const L = [0]; for (let i = 1; i < pt.length; i++) L.push(L[i - 1] + V.l(V.sub(pt[i], pt[i - 1]))); const tot = L[L.length - 1], n = Math.max(1, Math.round(tot / (l - 3.4 * r))), dove = s => { let k = 1; while (k < pt.length - 1 && L[k] < s) k++; return V.mix(pt[k - 1], pt[k], lim((s - L[k - 1]) / (L[k] - L[k - 1] || 1), 0, 1)); };
  for (let k = 0; k < n; k++) { const a = dove(k / n * tot), b = dove((k + 1) / n * tot), c = V.mix(a, b, .5), R = versoY(V.sub(b, a)), g = k % 2 ? 1.5708 : 0, P = Array.from({ length: lati }, (_, i) => { const t = (i + (lati === 6 ? .5 : 0)) / lati * TAU, u = Math.cos(t) * l * .30, v = Math.sin(t) * l * .5; return V.add(c, R([Math.cos(g) * u, v, Math.sin(g) * u])); }); P.push(P[0]); M.tubo(P, r, 3, { aperto: true }); }
}

// ------------------------------------------------------------------ la luce dei fuochi
const FIAMMA = [1, .47, .14];
/** Roba rischiarata da una fiamma: il colore dei vertici è già quello della luce che arriva (lo calcola lume) */
const chiaro = M => M.mat([1, 1, 1], 0, 1, 0, TIPO.NEON);
/** Quanta luce arriva nel punto p, con normale n e tinta c, da una lampada in q: i muri attorno a una lampada si dipingono così */
const lume = (q, forza) => (p, n, c, amb = .05) => { const d = V.sub(q, p), l = V.l(d) + 1e-6, k = forza * (amb + Math.max(0, V.p(d, n) / l) / (1 + l * l * .5)); return [c[0] * FIAMMA[0] * k, c[1] * FIAMMA[1] * k, c[2] * FIAMMA[2] * k]; };
/** Bagliore nell'aria attorno a una fiamma (M.alone è spento per tutti: serviva all'elettronica, qui è fuoco vero). notte: true per le fiamme che si accendono solo al buio */
const bagliore = (M, p, r, forza, notte = false, col = FIAMMA) => M.luci.push({ a: M.qui(p), b: M.qui(p), r, col, forza, guizzo: 0, fase: 0, notte });
/** Lampada a olio: un barattolo con lo stoppino, la gabbietta di fil di ferro e il coperchio. Origine sotto, la fiamma sta a .10 * s */
function lucerna(M, p, s = 1.3) { M.con(p, null, s, () => { M.vernice(MATTONE, .4, .5); M.tornio([[.062, 0], [.066, .055], [.030, .080]], 7, [0, 0, 0], Y); acciaio(M, 1.4, .4); for (let k = 0; k < 3; k++) { const a = k * 2.0944 + .4; asta(M, [Math.cos(a) * .06, .05, Math.sin(a) * .06], [Math.cos(a) * .045, .235, Math.sin(a) * .045], .006, 3); } M.tornio([[.060, .232], [.0004, .285]], 7, [0, 0, 0], Y); asta(M, [0, .28, 0], [0, .40, 0], .006, 3); }); }
/** Torcia a muro: il tamburo di un freno pieno di stracci e olio, su un braccio saldato in a */
function torcia(M, p, a, s = 1) { acciaio(M, .9); asta(M, a, V.add(p, Y, -.12 * s), .045, 5); M.ferro(.85, [.11, .085, .07]); M.tornio([[.10, -.20], [.20, -.16], [.23, .10], [.245, .14], [.17, .12], [.0004, .04]].map(([q, h]) => [q * s, h * s]), 8, p, Y); }
// ------------------------------------------------------------------ le torri: le auto rimaste in coda al casello, passate sotto la pressa
/** Altezza della cintura (sotto i vetri) di ogni donatore: sotto la pressa il tetto finisce lì */
const CINTURA = { utilitaria: .86, taxi: .90, furgone: 1.0, pattuglia: .90, campagna: 1.0, coupe: .72, autobus: 1.05, autocarro: 1.25 };
/** Un relitto del magazzino schiacciato dalla pressa: c centro, h mezze misure, v = 1 il muso guarda +X, -1 guarda -X. Il fianco che si vede dalla strada guarda +Z.
 *  Restano solo i triangoli che si vedono: quelli dentro la pila e quelli minuscoli si buttano (op.minimo in metri quadri) */
function pressata(M, d, c, h, v, seme, op = {}) {
  const T = new Modello(), a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9], y0 = CINTURA[d], kc = .76, P = [], Q = [], F = [], N = []; relitto(T, d, { det: .5, seme, dritta: true, malconcia: .3, senza: ['ruote', ...(op.senza || [])] });
  for (let i = 0; i < T.p.length; i++) { a[i % 3] = Math.min(a[i % 3], T.p[i]); b[i % 3] = Math.max(b[i % 3], T.p[i]); }
  // q: posto nella scatola, da -1 a 1; poi le pieghe
  const posto = p => { const k = i => (p[i] - (a[i] + b[i]) / 2) / ((b[i] - a[i]) / 2), x = lim(k(0) * (1 + .22 * sm(y0 - .05, y0 + .3, p[1])), -1, 1), y = p[1] < y0 ? p[1] / y0 * kc : kc + (p[1] - y0) / (b[1] - y0) * (1 - kc); return [k(2) * v, y * 2 - 1, -x * v]; };
  const piega = ([x, y, z]) => { const e = rum(x * 2.3 + seme * 5, y * 2.6 + z * 1.7), f = rum(y * 3.1 + seme, x * 1.9 - z * 2.2), g = rum(x * 3.4 - seme * 3, z * 3.3); return [h[0] * x * (1 + .05 * f) + .10 * e, h[1] * y + .10 * g * (1 - .5 * y * y), h[2] * z * (1 + .10 * e) + .16 * f]; };
  for (let i = 0; i < T.p.length; i += 3) { const q = posto([T.p[i], T.p[i + 1], T.p[i + 2]]); Q.push(q); P.push(piega(q)); }
  for (let i = 0; i < T.i.length; i += 3) { const t = [T.i[i], T.i[i + 1], T.i[i + 2]], m = [0, 1, 2].map(k => (Q[t[0]][k] + Q[t[1]][k] + Q[t[2]][k]) / 3), muso = m[0] * v; if ((Math.abs(muso) < .80 && Math.abs(m[2]) < .77) || m[1] < -.92) continue; const n = V.x(V.sub(P[t[1]], P[t[0]]), V.sub(P[t[2]], P[t[0]])); if (V.l(n) / 2 < (m[2] > 0 || muso > .8 ? op.minimo ?? .0022 : .014)) continue; F.push(t); for (const k of t) N[k] = V.add(N[k] || [0, 0, 0], n); }
  const nati = new Map(), e = M.mm, ec = M.col; M.con(c, null, 1, () => {
    for (const t of F) M.tri(...t.map(k => { if (!nati.has(k)) { M.col = [T.c[k * 3], T.c[k * 3 + 1], T.c[k * 3 + 2]]; M.mm = [0, 1, 2, 3].map(q => T.m[k * 4 + q]); nati.set(k, M.vert(P[k], V.n(N[k]))); } return nati.get(k); }));
    for (const l of T.luci) M.alone(piega(posto(l.a)), piega(posto(l.b)), .22, l.col, { forza: .5, guizzo: l.guizzo, fase: l.fase }); buio(M); M.scatola([0, -h[1] * .05, 0], [h[0] * .80, h[1] * .82, h[2] * .70], .02); }); M.mm = e; M.col = ec;
}
/** Balla di rottami: un'auto intera diventata un cubo a facce piatte. h mezze misure, d il donatore da cui viene il colore */
function balla(M, c, h, g, d, seme) {
  const r = caso(seme * 91 + 7), nx = 5, nz = 4, giro = [], D = DONATORI[d]; for (let k = 0; k < nx; k++) giro.push([mix(-1, 1, k / nx), 1]); for (let k = 0; k < nz; k++) giro.push([1, mix(1, -1, k / nz)]); for (let k = 0; k < nx; k++) giro.push([mix(1, -1, k / nx), -1]); for (let k = 0; k < nz; k++) giro.push([-1, mix(-1, 1, k / nz)]);
  const K = giro.length, nj = 3, P = giro.map(([x, z]) => Array.from({ length: nj + 1 }, (_, j) => { const f = 1 + (r() - .62) * .17 - (j === 0 || j === nj ? .035 : 0); return [x * h[0] * f + (r() - .5) * .16, mix(-h[1], h[1], j / nj) + (j && j < nj ? (r() - .5) * .22 : (r() - .5) * .05), z * h[2] * f + (r() - .5) * .16]; }));
  M.con(c, ruota(0, g, 0), 1, () => { const tri = (a, b, e, j) => { const m = V.per(V.add(V.add(a, b), e), 1 / 3), n = V.n(V.x(V.sub(b, a), V.sub(e, a))); M.vernice(V.per(r() < (j === 1 ? .55 : .12) ? D.vernice2 : D.vernice, .68 + .62 * r()), .26 + .42 * r(), .5); M.poli([a, b, e], V.p(n, [m[0], 0, m[2]]) < 0 ? V.per(n, -1) : n); };
    for (let k = 0; k < K; k++) for (let j = 0; j < nj; j++) { const a = P[k][j], b = P[(k + 1) % K][j], e = P[(k + 1) % K][j + 1], f = P[k][j + 1]; if (r() < .5) { tri(a, b, e, j); tri(a, e, f, j); } else { tri(a, b, f, j); tri(b, e, f, j); } }
    M.vernice(V.per(D.vernice, .7), .7, .6); for (const s of [1, -1]) M.poli(P.map(q => q[s > 0 ? nj : 0]), [0, s, 0]);
    M.cromo(.7); trave(M, [-h[0] * .8, h[1] * (r() - .5), h[2] + .05], [h[0] * .75, h[1] * (r() - .5), h[2] + .02], .06, .12); if (r() < .6) trave(M, [h[0] * .9, h[1] * (r() - .6), -h[2] - .02], [-h[0] * .5, h[1] * (r() - .4), -h[2] - .06], .06, .12); M.tornio([[.14, -.03], [.15, .04], [.10, .05], [.0004, .01]], 8, [h[0] * (r() * 1.4 - .7), h[1] * .1, h[2] + .02], [0, .1, 1]);
  });
}
/** Dal basso in su: [che cosa, altezza, balla]. A sinistra e a destra non c'è mai lo stesso ordine: le auto erano in coda come capita */
const PILE = { 1: [['autocarro', 1.60, 1], ['taxi', 1.0], ['furgone', 1.20], ['utilitaria', 1.35, 1], ['autobus', 1.30], ['campagna', 1.55, 1], ['taxi', 1.15]], [-1]: [['furgone', 1.60, 1], ['campagna', 1.15], ['coupe', 1.0], ['autobus', 1.45, 1], ['pattuglia', 1.10], ['campagna', 1.55, 1], ['furgone', 1.35]] };
function torri(M) {
  for (const s of [1, -1]) {
    const x = s * PX; let y = 0; arsi(M, () => PILE[s].forEach(([d, h, b], k) => { const c = [x + .08 * Math.sin(k * 2.7 + s), y + h / 2, GZ + .06 * Math.cos(k * 1.9 + s)]; y += h; if (b) balla(M, c, [PL / 2 - .06, h / 2 - .03, PP / 2 - .06], (k % 2 ? .05 : -.04) * s, d, k + (s > 0 ? 0 : 20)); else pressata(M, d, c, [PL / 2 - .10, h / 2 - .01, PP / 2 - .12], -s, k + (s > 0 ? 3 : 24), { minimo: d === 'taxi' ? .0040 : d === 'autobus' ? .0090 : .0064, senza: d === 'pattuglia' ? ['portieraDx'] : d === 'coupe' ? ['portieraSx'] : [] }); }), .5, .12, .60);
    acciaio(M, .9, .55); for (const a of [1, -1]) for (const b of [1, -1]) putrella(M, [x + a * PL / 2, -1.5, GZ + b * PP / 2], [x + a * PL / 2, PH, GZ + b * PP / 2], .24, .26, Z, .035);
    for (const q of [.35, 3.7, 6.5, PH - .12]) { for (const b of [1, -1]) trave(M, [x - PL / 2, q, GZ + b * (PP / 2 + .05)], [x + PL / 2, q, GZ + b * (PP / 2 + .05)], .16, .22); for (const a of [1, -1]) trave(M, [x + a * (PL / 2 + .05), q, GZ - PP / 2], [x + a * (PL / 2 + .05), q, GZ + PP / 2], .16, .22); }
  }
}

// ------------------------------------------------------------------ il portone: la saracinesca di tabelloni, i contrappesi, gli argani
/** Un motore di camion staccato, a pezzi grossi: origine nel mezzo, lungo Z */
function motorone(M, c, R, s, k = 0) {
  M.con(c, R, s, () => {
    k % 3 === 1 ? M.vernice(arso(MATTONE, .7), .5, .6) : grafite(M, 1.5, .5); trave(M, [0, 0, -.5], [0, 0, .5], .42, .46); acciaio(M, .8); trave(M, [0, -.31, -.40], [0, -.31, .34], .28, .18);
    for (const q of [1, -1]) M.con([q * .17, .22, 0], ruota(0, 0, -q * .72), 1, () => { sabbiato(M, .68, .4); trave(M, [0, .10, -.47], [0, .10, .47], .27, .26); sabbiato(M, .85, .35); trave(M, [0, .28, -.43], [0, .28, .43], .18, .11); M.ferro(.9, [.13, .075, .05], .7); trave(M, [q * .19, .08, -.42], [q * .19, .08, .42], .11, .11); });
    sabbiato(M, 1.1, .3); disco(M, [0, -.04, -.54], [0, 0, -1], .30, .05, 9); disco(M, [0, -.10, .53], Z, .17, .06, 8); disco(M, [.15, .16, .53], Z, .09, .05, 6); disco(M, [-.15, .14, .53], Z, .10, .05, 6);
  });
}
/** Carrucola: il cerchione di un camion con la gola, asse Z */
const carrucola = (M, c, r, asse = Z) => { sabbiato(M, .9, .4); M.tornio([[r + .07, -.13], [r - .02, -.07], [r - .02, .07], [r + .07, .13]], 12, c, asse); M.tornio([[r + .07, .13], [r * .72, .10], [r * .55, .03], [r * .2, .10], [.0004, .12]], 12, c, asse); M.tornio([[.0004, -.12], [r * .3, -.11], [r + .07, -.13]], 12, c, asse); };
const ASTE = [5.40, 8.12], CX = 4.0, RX = 3.5; // montanti davanti alle torri; dove la catena e la fune prendono il portone
function portone(M) {
  // la saracinesca alzata
  M.con([0, ALZ, ZG], null, 1, () => {
    acciaio(M, .9, .5); for (const y of [.52, 3.1, 5.82]) putrella(M, [-SL, y, -.06], [SL, y, -.06], .22, .34, Z, .035); for (const x of [-SL + .1, -2.2, 1.7, SL - .1]) putrella(M, [x, .42, -.04], [x, SH, -.04], .20, .22, Z, .03); for (const [a, b] of [[[-5, .6], [-2.2, 3]], [[5, .6], [1.7, 3]], [[-2.2, 3.2], [1.7, 5.7]]]) trave(M, [...a, -.05], [...b, -.05], .06, .12, Z, false);
    for (const [x, y, l, h, col, segno, st] of [[-5.18, .42, 3.42, 2.72, VERDE, 'giu', .012], [-1.70, .36, 3.36, 2.70, BIANCO, 'strisce', -.010], [1.72, .44, 3.44, 2.70, GIALLO, 'giu', .006], [-5.14, 3.16, 2.55, 2.80, BIANCO, 'strisce', -.02], [-2.52, 3.10, 5.02, 2.86, VERDE, 'giu', .008], [2.56, 3.18, 2.60, 2.74, BLU, 'giu', -.028]]) tabellone(M, x, y, l, h, V.per(arso(col, .8), .78), segno, st);
    // toppe imbullonate dove qualcuno ha provato a entrare
    for (const [x, y, l, h, g] of [[-3.0, 1.3, 1.5, 1.0, .10], [3.9, 4.0, 1.2, 1.5, -.08], [.95, 2.7, 1.7, .8, .04]]) M.con([x, y, .235], ruota(0, 0, g), 1, () => { acciaio(M, 1.05, .6); trave(M, [-l / 2, 0, 0], [l / 2, 0, 0], .03, h, Y); M.ferro(.3, [.24, .22, .2]); for (const v of [1, -1]) borchie(M, [-l / 2 + .12, v * (h / 2 - .1), .016], [l / 2 - .12, v * (h / 2 - .1), .016], 4, Z, .05); });
    // in basso, denti tagliati dai guardrail
    sabbiato(M, .95, .35); for (let k = 0; k < 15; k++) dente(M, [-4.9 + k * .7, .40, -.04], [.03 * Math.sin(k * 4), -1, 0], X, Z, .40, .12, .32 + .06 * Math.sin(k * 2.3));
  });
  // montanti e testata: due longheroni di camion con le carrucole in mezzo
  for (const s of [1, -1]) {
    acciaio(M, .85, .5); for (const [x, z, e] of [[ASTE[0], ZG, .95], [ASTE[1], ZG - .1, .55]]) { putrella(M, [s * x, -1.5, z], [s * x, TY + e, z], .30, .30, X, .04); for (const y of [2.1, 5.2, PH - .1]) trave(M, [s * x, y, z - .1], [s * x, y, GZ + PP / 2 - .05], .20, .16); }
    asta(M, [s * ASTE[1], TY - .4, ZG - .2], [s * 8.1, PH + .1, GZ - 1.1], .075, 6); asta(M, [s * ASTE[0], TY - .4, ZG - .2], [s * 5.1, PH + .1, GZ - 1.1], .075, 6);
    carrucola(M, [s * (CX + RC), TY, ZG], RC); carrucola(M, [s * (CP - RC), TY, ZG], RC); acciaio(M, 1.1, .4); for (const x of [CX + RC, CP - RC]) asta(M, [s * x, TY, ZG - .42], [s * x, TY, ZG + .42], .07, 6);
    // la catena d'ancora: dal portone, sopra due carrucole, giù fino ai motori
    M.ferro(.45, [.13, .115, .10], .5); const giro = (c, a, b, n) => Array.from({ length: n + 1 }, (_, k) => { const t = mix(a, b, k / n); return [s * (c + Math.cos(t) * (RC + .05)), TY + Math.sin(t) * (RC + .05), ZG]; }); catena(M, [[s * (CX - .05), ALZ + SH - .1, ZG], ...giro(CX + RC, Math.PI, Math.PI / 2, 4), ...giro(CP - RC, Math.PI / 2, 0, 4), [s * (CP + .05), 7.6, ZG]], .78, .072, 4);
    // il grappolo di motori
    const x0 = s * (CP + .05); acciaio(M, 1.1, .5); trave(M, [x0 - .62, 7.55, ZG], [x0 + .62, 7.55, ZG], .16, .26); [[0, 6.58, .22, 1.52], [.12, 5.12, -.30, 1.46], [-.08, 3.68, .16, 1.50]].forEach(([dx, y, g, e], k) => motorone(M, [x0 + s * dx, y, ZG + .08 * Math.sin(k * 3)], ruota(.05 * Math.sin(k * 2 + s), g * s, .09 * Math.cos(k * 3 + s)), e, k + (s > 0 ? 0 : 1)));
    M.ferro(.5, [.12, .105, .09]); for (const [dx, dz] of [[-.55, .42], [.56, .36], [.5, -.44], [-.5, -.4]]) asta(M, [x0 + dx * 1.1, 7.5, ZG + dz * .3], [x0 + dx * 1.12, 3.22, ZG + dz * 1.2], .038, 4);
    // la fune dell'argano arriva da dietro, passa sulla sua carrucola e prende il portone
    carrucola(M, [s * RX, TY + .1, ZG - .40], .38, X); acciaio(M); for (const e of [-.2, .2]) trave(M, [s * RX + e, TY + .1, ZG - .2], [s * RX + e, TY + .1, ZG - .62], .05, .26, Y);
    const T = tamburo(s); M.ferro(.35, [.15, .14, .13], .45); M.tubo([T, [s * RX, TY + .15, ZG - .80], [s * RX, TY + .42, ZG - .62], [s * RX, TY + .42, ZG - .18], [s * RX, TY + .1, ZG], [s * RX, ALZ + SH - .1, ZG]], .045, 5, { aperto: true }); sabbiato(M); for (const x of [CX - .05, RX]) trave(M, [s * x, ALZ + SH - .1, ZG], [s * x, ALZ + SH + .22, ZG], .22, .10, X);
  }
  acciaio(M, .95, .5); for (const z of [-.36, .36]) putrella(M, [-9.5, TY - .02, ZG + z], [9.5, TY + .02, ZG + z], .20, .46, Y, .04); for (const x of [-9.4, -6.6, -2.4, 0, 2.4, 6.6, 9.4]) trave(M, [x, TY, ZG - .3], [x, TY, ZG + .3], .20, .30);
  // l'argano in riserva: la paletta che ferma il portone, un puntone di traversa infilato sotto ogni lato
  for (const s of [1, -1]) { sabbiato(M, .9); trave(M, [s * 5.02, ALZ + .20, ZG - .28], [s * 5.85, ALZ + .20, ZG - .28], .20, .20); }
}
/** I due argani a mano del cortile: posto, verso della fune, punto dove la fune lascia il tamburo */
const ARG = s => { const o = [s * 7.3, 0, 7.4], g = Math.atan2(s * RX - o[0], ZG - .8 - o[2]); return { o, g }; }, tamburo = s => { const { o, g } = ARG(s); return V.add(ruota(0, g, 0)([0, 1.42, .36]), o); };
function argani(M) {
  for (const s of [1, -1]) {
    const { o, g } = ARG(s), r = caso(s + 12); M.con(o, ruota(0, g, 0), 1, () => {
      for (const x of [-.98, .98]) { beton(M, .62 + .2 * r()); trave(M, [x, .10, -1.2], [x, .06, 1.15], .62, .44, Y); trave(M, [x * 1.01, .42, -1.12], [x, .40, 1.05], .34, .34, Y); acciaio(M, 1, .5); for (const z of [-.62, .62]) putrella(M, [x, .5, z], [x, 1.46, z * .16], .18, .18, X, .03); trave(M, [x, 1.38, -.22], [x, 1.38, .22], .24, .22, Y); }
      // tamburo con la fune avvolta, nato dal mozzo di un ponte di camion
      sabbiato(M, .9); M.tornio([[.52, -.74], [.52, -.68], [.28, -.67], [.28, .67], [.52, .68], [.52, .74]], 12, [0, 1.42, 0], X); M.tornio([[.0004, .75], [.52, .74]].reverse(), 12, [0, 1.42, 0], X); M.tornio([[.0004, -.75], [.52, -.74]], 12, [0, 1.42, 0], X); M.ferro(.4, [.13, .12, .11], .5); M.tornio(Array.from({ length: 13 }, (_, k) => [k % 2 ? .37 : .31, -.5 + k * .075]), 10, [0, 1.42, 0], X); acciaio(M, 1.2, .3); asta(M, [-1.42, 1.42, 0], [1.42, 1.42, 0], .075, 6);
      // le due ruote a pioli: ci si mettono in due per parte
      for (const x of [-1.38, 1.38]) { const a0 = r() * TAU, P = (a, q, e = 0) => [x + e, 1.42 + Math.sin(a) * q, Math.cos(a) * q]; M.ferro(.4, [.17, .155, .14], .4); M.tubo(Array.from({ length: 13 }, (_, k) => P(a0 + k / 12 * TAU, .84)), .05, 4, { aperto: true }); for (let k = 0; k < 3; k++) asta(M, P(a0 + k * TAU / 6, .84), P(a0 + k * TAU / 6 + Math.PI, .84), .042, 4); for (let k = 0; k < 6; k++) { const a = a0 + k * TAU / 6; M.stoffa([.09, .05, .028], .7); asta(M, P(a, .84), P(a, 1.16), .042, 5); } }
      // la ruota dentata e il nottolino che la tiene
      M.ferro(.5, [.20, .18, .155], .45); ritaglio(M, Array.from({ length: 24 }, (_, k) => { const a = k / 24 * TAU, q = k % 2 ? .62 : .50; return [Math.cos(a) * q, Math.sin(a) * q]; }), .07, [.84, 1.42, 0], [0, 0, -1], Y); trave(M, [.84, .92, .74], [.84, 1.46, .60], .09, .12, X);
    });
  }
}

// ------------------------------------------------------------------ in cima: camminamento, posti di guardia, semafori
/** La parte davanti di un'auto o di un camion, tagliata via alla quota z: restano solo i triangoli che servono */
function tagliata(M, d, c, g, s, z, op = {}) {
  const T = new Modello(); arsi(T, () => relitto(T, d, { det: .5, dritta: true, malconcia: .25, senza: ['ruote', ...(op.senza || [])], seme: op.seme ?? 1 }), .40, .14, op.scuro ?? .66); const p = k => [T.p[k * 3], T.p[k * 3 + 1], T.p[k * 3 + 2]], nati = new Map(), e = M.mm, ec = M.col;
  M.con(c, ruota(0, g, 0), s, () => { for (let i = 0; i < T.i.length; i += 3) { const t = [T.i[i], T.i[i + 1], T.i[i + 2]], q = t.map(p); if ((q[0][2] + q[1][2] + q[2][2]) / 3 < z || V.l(V.x(V.sub(q[1], q[0]), V.sub(q[2], q[0]))) < (op.minimo ?? .0012)) continue; M.tri(...t.map(k => { if (!nati.has(k)) { M.col = [T.c[k * 3], T.c[k * 3 + 1], T.c[k * 3 + 2]]; M.mm = [0, 1, 2, 3].map(a => T.m[k * 4 + a]); const v = p(k); nati.set(k, M.vert([v[0], v[1], Math.max(v[2], z)], [T.n[k * 3], T.n[k * 3 + 1], T.n[k * 3 + 2]])); } return nati.get(k); })); } });
  M.mm = e; M.col = ec;
}
const DY = PH + .12, CABZ = 14.15, CABX = 6.76; // quota del camminamento, posto delle cabine
/** Telo cerato teso fra quattro punti (a b davanti, d c dietro), con la pancia: si vede da sopra e da sotto */
function telo(M, a, b, c, d, col, cala = .25, n = 6, seme = 1) { const P = (i, j, e) => { const u = i / n, v = j / 4, p = V.mix(V.mix(a, b, u), V.mix(d, c, u), v); return [p[0], p[1] - cala * 4 * (u * (1 - u) + v * (1 - v)) * .5 + .05 * rum(u * 7 + seme, v * 5) + e, p[2]]; }, K = (i, j) => V.per(col, .8 + .4 * rum(i * .8 + seme, j * 1.3)); M.stoffa(col, .75); const su = V.x(V.sub(b, a), V.sub(d, a))[1] > 0; M.griglia((i, j) => P(i, j, 0), n, 4, { gira: !su, colore: K }); M.griglia((i, j) => P(i, j, -.015), n, 4, { gira: su, colore: (i, j) => V.per(K(i, j), .7) }); }
function cima(M) {
  const r = caso(71);
  // pavimento: grate di tombino e di scolo su due longheroni; sulle torri, piastre
  acciaio(M, .9, .5); for (const z of [12.82, 14.78]) putrella(M, [-LUCE, DY - .22, z], [LUCE, DY - .22, z], .18, .32, Y, .03); sabbiato(M, .7, .5); for (let k = 0; k < 29; k++) trave(M, [-4.86 + k * .347, DY - .03, 12.75], [-4.86 + k * .347, DY - .03 + .012 * r(), 14.85], .16, .05, Y, false); for (const z of [13.3, 14.3]) trave(M, [-LUCE, DY - .06, z], [LUCE, DY - .06, z], .05, .05, Y, false);
  for (const s of [1, -1]) for (const [a, b, c, d] of [[4.93, 6.6, 12.62, 14.0], [6.6, 8.3, 12.62, 13.9], [4.93, 6.5, 14.0, 15.4], [6.5, 8.3, 13.9, 15.4]]) { acciaio(M, .8 + .4 * r(), .5); trave(M, [s * a, DY - .03, (c + d) / 2], [s * b, DY - .03, (c + d) / 2], d - c - .03, .05 + .02 * r()); }
  // ringhiera verso il cortile, con lamiere legate a riparo
  acciaio(M, 1, .5); ringhiera(M, [[-8.25, DY, 12.70], [-5.0, DY, 12.70], [5.0, DY, 12.70], [8.15, DY, 12.70]], { r: .042, manca: (q, k) => q === 2 && (k === 0 || k === 5) }); for (const [x, l, c] of [[-2.4, 1.7, MATTONE], [.9, 1.4, VERDE], [-7.0, 1.6, BLU]]) { M.vernice(arso(c, .6), .5, .6); M.con([x, DY + .62, 12.64], ruota(0, 0, .05 * Math.sin(x * 3)), 1, () => { trave(M, [-l / 2, 0, 0], [l / 2, 0, 0], .03, .72, Y); }); } ringhiera(M, [[-8.3, DY, 12.7], [-8.3, DY, 15.3]], { r: .042 }); ringhiera(M, [[8.3, DY, 13.6], [8.3, DY, 15.3]], { r: .042 });
  // posto di guardia di sinistra: la cabina di una motrice, tagliata e saldata, con il muso fuori dalla torre
  tagliata(M, 'autocarro', [-CABX, DY + .06, CABZ], 0, 1.0, -.55, { seme: 4, senza: ['portieraDx'], minimo: .0065 }); acciaio(M, 1.1, .45); for (let k = 0; k < 7; k++) asta(M, [-CABX - .72 + k * .24, DY + 1.30, CABZ + 1.10], [-CABX - .66 + k * .22, DY + 2.02, CABZ + .60], .028, 4); for (const x of [-.7, .7]) putrella(M, [-CABX + x, DY + .02, CABZ - .5], [-CABX + x, DY + .02, CABZ + 2.3], .16, .16, Y, .03); for (const x of [-.7, .7]) asta(M, [-CABX + x, DY, CABZ + 2.2], [-CABX + x, DY - 1.5, GZ + PP / 2 + .1], .06, 5);
  // a destra: il muso di un furgone
  tagliata(M, 'furgone', [CABX, DY + .06, CABZ - .05], -.03, 1.12, -.45, { seme: 9, senza: ['portieraSx'], minimo: .0065 }); acciaio(M, 1.1, .45); for (let k = 0; k < 6; k++) asta(M, [CABX - .66 + k * .26, DY + 1.18, CABZ + 1.80], [CABX - .60 + k * .24, DY + 1.90, CABZ + 1.28], .028, 4); for (const x of [-.7, .7]) { putrella(M, [CABX + x, DY + .02, CABZ - .5], [CABX + x, DY + .02, CABZ + 2.0], .16, .16, Y, .03); asta(M, [CABX + x, DY, CABZ + 1.9], [CABX + x, DY - 1.4, GZ + PP / 2 + .1], .06, 5); }
  // il tetto rifatto: una lamiera piegata sopra le griglie, saldata ai montanti
  acciaio(M, .8, .45); trave(M, [-CABX, DY + 2.09, CABZ - .62], [-CABX, DY + 2.03, CABZ + .78], 1.92, .06, Y); trave(M, [CABX, DY + 1.95, CABZ - .60], [CABX, DY + 1.93, CABZ + 1.36], 1.74, .06, Y); for (const [x, z, h] of [[-CABX - .82, -.5, 2.05], [-CABX + .82, -.5, 2.05], [CABX - .78, -.48, 1.92], [CABX + .78, -.48, 1.92]]) trave(M, [x, DY, CABZ + z], [x, DY + h, CABZ + z], .09, .09, Z, false);
  // ombra sopra le cabine: teli cerati legati ai montanti
  telo(M, [-8.15, 12.75, 16.4], [-5.45, 12.5, 16.5], [-5.2, 12.0, 12.8], [-8.3, 11.8, 12.9], CERATA, .30, 6, 3); telo(M, [5.45, 12.35, 16.3], [8.15, 12.7, 16.4], [8.3, 11.9, 13.0], [5.3, 11.7, 12.9], TELA, .30, 6, 8); acciaio(M, .9, .5); for (const [x, y] of [[-8.3, 11.85], [-5.2, 12.05], [8.3, 11.95], [5.3, 11.75]]) asta(M, [x, DY, 12.85], [x, y, 12.88], .05, 5);
  // semafori morti: due per torre; nel rosso di uno c'è la lampada a olio
  for (const s of [1, -1]) { M.vernice([.022, .021, .020], .30, .7); trave(M, [s * 5.62, 7.9, ZG + .16], [s * 7.86, 7.9, ZG + .16], .05, 2.0, Y); M.vernice(V.per(BIANCO, .5), .35, .7); for (const y of [6.95, 8.85]) trave(M, [s * 5.66, y, ZG + .20], [s * 7.82, y, ZG + .20], .02, .09, Y); }
  for (const [x, y, s, st, k] of SEM) { acciaio(M, .9, .5); for (const e of [.62, -.62]) trave(M, [x, y + e, GZ + PP / 2], [x, y + e, ZG + .28], .10, .10); arsi(M, () => M.con([x, y, ZG + .42], ruota(.06, k * .05, st), s, () => semaforo(M, { acceso: null, staffe: false, seme: k, ...L5 })), .5, .12); }
  // la scaletta di dietro, sulla torre di sinistra
  sabbiato(M, .9, .5); for (const a of [-.27, .27]) asta(M, [-PX + a, 0, 12.3], [-PX + a, PH + 1.2, 12.42], .042, 4); for (let k = 0; k < 27; k++) asta(M, [-PX - .27, .32 + k * .35, 12.3 + k * .0044], [-PX + .27, .32 + k * .35, 12.3 + k * .0044], .028, 3);
}
const SEM = [[-7.35, 7.85, 1.75, .05, 1], [-6.05, 7.95, 1.75, -.02, 2], [6.10, 7.8, 1.75, -.16, 3], [7.40, 7.95, 1.75, .02, 4]], LAMPA = [-6.05, 7.95 + .305 * 1.75 - .16, ZG + .42 + .26];

// ------------------------------------------------------------------ le mura: lamiera dietro, guardrail piantati in piedi davanti
const MURO = [[LUCE + PL + .1, GZ + .1], [16.6, GZ + .9], [25.2, GZ + 1.7]];
const altoMuro = (s, q, u) => 5.3 + .45 * rum(u * .55 + s * 4 + q * 7, 3) - (q ? .1 * u : 0) * .6;
function mura(M) {
  for (const s of [1, -1]) { const r = caso(s > 0 ? 5 : 6), P = MURO.map(([x, z]) => [s * x, 0, z]);
    for (const q of [0, 1]) { const a = P[q], b = P[q + 1], t = V.n(V.sub(b, a)), L = V.l(V.sub(b, a)), dietro = V.per([-t[2], 0, t[0]], s > 0 ? -1 : 1), f = V.per(dietro, -1), y = u => altoMuro(s, q, u), su = (u, h, d) => { const p = V.add(V.add(a, t, u), dietro, -d); return [p[0], h, p[2]]; };
      M.vernice(arso([[.20, .18, .15], [.125, .070, .052]][q ^ (s > 0 ? 0 : 1)], .6), .24, .7); if (s > 0) parete(M, a, b, -.6, y, [], { passo: .8, nv: 1 }); else parete(M, b, a, -.6, u => y(L - u), [], { passo: .8, nv: 1 }); M.ferro(.85, [.085, .06, .045], .75); const A = V.add(a, dietro, .06), B = V.add(b, dietro, .06); if (s > 0) parete(M, B, A, -.6, u => y(L - u), [], { passo: .8, nv: 1 }); else parete(M, A, B, -.6, y, [], { passo: .8, nv: 1 });
      acciaio(M, .9, .55); for (let k = 0; k <= 2; k++) { const p = V.add(V.add(a, t, L * (k + .15) / 2.4), dietro, .26), h = y(L * (k + .15) / 2.4) + .2; putrella(M, [p[0], -1.5, p[2]], [p[0], h, p[2]], .22, .24, t, .03); if (!(s > 0 && q === 0)) asta(M, [p[0], h * .72, p[2]], V.add([p[0], -.3, p[2]], dietro, 2.6), .075, 5); } for (const h of [1.6, 4.2]) trave(M, V.add(V.add(a, dietro, .18), Y, h), V.add(V.add(b, dietro, .18), Y, h), .12, .16, Y, false);
      // la palizzata: guardrail strappati dall'autostrada e piantati in piedi, uno diverso dall'altro
      const n = q ? 11 : 15; for (let k = 0; k < n; k++) { const u = L * (k + .35 + .3 * r()) / n, h = y(u) - 1.3 + 3.4 * r() ** 1.2, e = (r() - .5) * .55, d = .26 + .14 * (k % 2), p0 = su(u, -1, d), p1 = V.add(su(u, h, d + .10 * r()), t, e), z = r() < .22 ? .30 + .3 * r() : 0; M.mat(V.per([.155, .148, .135], .7 + .6 * r()), .52, .7, .30 + .30 * r(), TIPO.FERRO); nastro(M, p0, p1, f, z); if (h > y(u) - .1) nastro(M, V.mix(p0, p1, (y(u) + .5) / (h + 1)), V.add(p1, f, z - .01), dietro, 0); }
      acciaio(M, .85, .5); for (const h of [1.25, 3.55]) trave(M, su(.2, h, .52), su(L - .1, h + .12 * (r() - .5), .52), .10, .24, Y);
      if (q) continue; const g = Math.atan2(f[0], f[2]); for (const [u, h, tipo, d, st] of s < 0 ? [[4.7, 3.2, 'tondo', .90, .1], [7.2, 2.5, 'triangolo', .75, -.12]] : [[3.4, 3.4, 'curva', 1.25, .06], [3.6, 2.35, 'curva', 1.1, -.05], [6.6, 3.0, 'ottagono', .72, .14]]) { const p = su(u, h, .62); M.con(p, x => ruota(0, g, 0)(ruota(0, 0, st)(x)), 1, () => { acciaio(M, 1); M.poli(Array.from({ length: 8 }, (_, k) => [Math.cos(k * .785) * .3, Math.sin(k * .785) * .3, -.02]), [0, 0, -1]); cartello(M, tipo, d); }); }
    }
    // gomme contro il piede delle mura
    for (let k = 0; k < 4; k++) pneumatico(M, [s * (10.6 + k * 1.7 + .5 * r()), .34 + .1 * r(), 15.45 + k * .16], [.08 * (r() - .5), .34, 1], .50, .16, { seg: 9 });
  }
}
/** La scala: due rampe di gradini di grata contro il muro di destra. [x0, y0, x1, y1, z] */
const RAMPE = [[8.9, 0, 14.5, 4.7, 11.45], [14.5, 4.7, 8.3, DY, 12.87]], SM = .46;
function scala(M) {
  for (const [x0, y0, x1, y1, z] of RAMPE) { const n = Math.round((y1 - y0) / .32); acciaio(M, .9, .5); for (const e of [-SM, SM]) trave(M, [x0, y0 - .12, z + e], [x1, y1 - .12, z + e], .07, .26, Y); sabbiato(M, .75, .5); for (let k = 1; k <= n; k++) { const t = (k - .5) / n; trave(M, [mix(x0, x1, t), mix(y0, y1, t) + .02, z - SM], [mix(x0, x1, t), mix(y0, y1, t) + .02, z + SM], .30, .05, Y, false); } acciaio(M, 1, .5); ringhiera(M, [[x0, y0, z - SM], [x1, y1, z - SM]], { r: .038 }); }
  acciaio(M, .9, .5); trave(M, [14.5, 4.66, 12.16], [15.7, 4.66, 12.16], 2.35, .08); ringhiera(M, [[15.7, 4.7, 11.0], [15.7, 4.7, 13.3]], { r: .038 }); for (const [x, z, y] of [[15.6, 11.05, 4.7], [15.6, 13.25, 4.7], [14.5, 11.05, 4.7], [14.5, 13.3, 4.7], [11.4, 12.42, 7.1], [11.4, 13.3, 7.1]]) { asta(M, [x, -1, z], [x, y - .1, z], .065, 5); } asta(M, [15.6, .3, 11.05], [15.6, 4.4, 13.25], .04, 4); asta(M, [14.5, 4.4, 13.3], [11.4, .4, 13.3], .04, 4); asta(M, [11.4, 7.0, 12.42], [11.4, .4, 13.3], .04, 4);
}

// ------------------------------------------------------------------ davanti: quello che resta della corsia, il casotto, il cancello di traverse
const CAS = [-6.75, 20.6], CAN = [5.45, 18.6, .80], CL = 5.0; // casotto; cancello: cardine e giro, lunghezza
function corsia(M) {
  const r = caso(44);
  // asfalto a placche, con la riga mangiata
  for (const [x, z, a, b, g] of [[-1.7, 20.4, 2.6, 2.2, .06], [2.3, 18.8, 1.9, 2.4, -.05], [-2.2, 15.6, 1.9, 1.9, .1], [1.6, 13.9, 2.4, 1.7, .02], [-1.0, 11.4, 1.7, 1.2, -.2]]) { M.mat(V.per([.075, .068, .062], .8 + .5 * r()), .95, 0, 0, TIPO.OSSO); const P = Array.from({ length: 9 }, (_, k) => { const t = k / 9 * TAU, q = .82 + .3 * r(), c = Math.cos(t), s = Math.sin(t), e = Math.max(Math.abs(c), Math.abs(s)) ** .7; return V.add(ruota(0, g, 0)([c / e * a * q, .035, -s / e * b * q]), [x, 0, z]); }); M.poli(P, Y); } M.mat([.20, .18, .15], .95, 0, 0, TIPO.OSSO); for (const z of [20.6, 18.6, 14.3]) trave(M, [.05, .03, z - .7], [.12, .03, z + .6], .16, .03, Y, false);
  // l'isola del casello e il casotto: adesso ci dorme chi apre
  M.con([CAS[0], 0, CAS[1]], null, 1, () => {
    beton(M, .9); trave(M, [0, -.1, -2.3], [0, -.1, 2.5], 1.9, .62, Y); arsi(M, () => M.con([0, .15, 3.1], ruota(0, 1.5708, .04), 1, () => newJersey(M, 1.9, { seme: 5, strisce: true, ...L5 })), .4, .1, .6);
    const w = .80, d = 1.15, h = 2.55, y0 = .2; acciaio(M, .9, .5); for (const x of [-w, w]) for (const z of [-d, d]) trave(M, [x, y0, z], [x, y0 + h, z], .12, .12, Z);
    M.vernice(arso(VERDE, .8), .30, .65); for (const [a, b, n] of [[[-w, d], [w, d], 0], [[w, d], [w, -d], 0], [[-w, -d], [-w, d], 0], [[w, -d], [-w, -d], 1]]) trave(M, [a[0], y0 + (n ? 1.2 : .52), a[1]], [b[0], y0 + (n ? 1.2 : .52), b[1]], .06, n ? 2.4 : 1.04, Y); acciaio(M, 1, .5); for (const [a, b] of [[[-w, d], [w, d]], [[w, d], [w, -d]], [[-w, -d], [-w, d]]]) { trave(M, [a[0], y0 + 2.30, a[1]], [b[0], y0 + 2.30, b[1]], .07, .40, Y); for (let k = 1; k < 5; k++) { const p = V.mix([a[0], 0, a[1]], [b[0], 0, b[1]], k / 5); asta(M, [p[0], y0 + 1.02, p[2]], [p[0], y0 + 2.12, p[2]], .024, 4); } for (const y of [1.36, 1.74]) asta(M, [a[0], y0 + y, a[1]], [b[0], y0 + y, b[1]], .024, 4); }
    M.vernice(V.per(arso(BIANCO, .7), .7), .36, .7); trave(M, [0, y0 + h + .10, -1.6], [.05, y0 + h + .02, 1.75], 2.4, .20, Y); acciaio(M, .8, .7); trave(M, [-.2, y0 + h + .24, -.9], [-.15, y0 + h + .20, .8], 1.6, .05, Y); for (const [x, z] of [[.6, .5], [-.7, -.8]]) pneumatico(M, [x, y0 + h + .34, z], Y, .44, .13, { seg: 9 }); sabbiato(M); trave(M, [w + .1, y0 + 1.04, -.4], [w + .1, y0 + 1.04, .4], .34, .05, Y);
    lucerna(M, [w - .28, y0 + 1.40, .1], 1.1); acciaio(M); asta(M, [w - .28, y0 + 1.82, .1], [w - .28, y0 + h, .1], .02, 3);
    // la sbarra a strisce, alzata per sempre e rotta
    sabbiato(M, .8); trave(M, [.55, .1, -1.85], [.55, 1.25, -1.85], .34, .34, Z); arsi(M, () => M.con([.55, 1.2, -1.85], ruota(-1.32, .1, 0), 1.25, () => sbarra(M, 3, { penzola: .9, seme: 3, ...L5 })), .55, .1);
  });
  // il cancello di traverse di ferrovia, spalancato
  M.con([CAN[0], 0, CAN[1]], ruota(0, CAN[2], 0), 1, () => {
    acciaio(M, .9, .5); putrella(M, [0, -1.5, 0], [0, 3.1, 0], .30, .30, X, .04); asta(M, [0, 2.95, 0], [2.0, -.3, -.2], .07, 5); for (let k = 0; k < 7; k++) { M.mat(V.per([.085, .062, .045], .75 + .6 * r()), .92, 0, 0, TIPO.OSSO); trave(M, [.06 * r(), .42 + k * .335, .24 + .1 * r()], [.05 * r(), .36 + k * .335 + .05 * r(), CL - .1 + .45 * r()], .16, .27, Y); }
    sabbiato(M, .8, .5); for (const z of [.55, 2.4, 4.4]) for (const x of [-.12, .13]) trave(M, [x, .2, z], [x, 2.68, z], .16, .03, X); trave(M, [.15, .35, 4.3], [.15, 2.55, .5], .04, .14, X, false); pneumatico(M, [-.05, .36, CL + .05], X, .37, .12, { seg: 10 }); M.ferro(.4, [.24, .22, .2]); for (const z of [.55, 2.4, 4.4]) borchie(M, [.15, .42, z], [.15, 2.43, z], 4, X, .05); });
}
// ------------------------------------------------------------------ la galleria franata: il fondo del sacco. Sotto la volta, dietro i teli, ci abitano
const GAL = [-.6, 0, -18.9], AR = 4.2, AY = 2.3, FC = [GAL[0] - 1.5, 3.3, GAL[2] - 2.5]; // centro della bocca, raggio e imposta dell'arco, lampada dentro
/** I teli di camion appesi alla bocca: [bordo sinistro, larghezza, larghezza vera del telo, alto, colore, frecce]. Quello di sinistra è tirato da parte: si passa di lì */
const TELI = [[-4.15, 1.25, 2.6, 5.0, CERATA, 0], [-1.35, 2.85, 2.95, 5.05, MATTONE, 0], [1.58, 2.62, 2.7, 4.75, TELA, 0]];
function galleria(M) {
  const [cx, , z] = GAL, r = caso(33), arco = (n, a, b) => Array.from({ length: n + 1 }, (_, k) => { const t = mix(a, b, k / n); return [Math.cos(t) * AR, AY + Math.sin(t) * AR]; }), P = Math.PI;
  // frontone di cemento, rotto in alto a destra dalla frana
  M.con([cx, 0, z], null, 1, () => {
    beton(M); const C = [[-6.5, -1], [-AR, -1], ...arco(10, P, 0), [AR, -1], [6.5, -1], [6.5, 4.9], [5.7, 6.2], [5.1, 6.35], [4.4, 7.35], [3.3, 7.55], [2.9, 8.0], [-5.2, 8.1], [-6.5, 6.9]]; ritaglio(M, C, .9, [0, 0, -.45], X, Y, { retro: false });
    for (let k = 0; k < 11; k++) { const a = P * (k + .5) / 11, g = .13; if (k === 2) continue; beton(M, .82 + .3 * r()); M.con([Math.cos(a) * (AR + .33), AY + Math.sin(a) * (AR + .33), .04], ruota(0, 0, a - P / 2), 1, () => trave(M, [-.57, 0, 0], [.57, 0, 0], .2 + g * r(), .62)); } for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { beton(M, .82 + .3 * r()); trave(M, [s * (AR + .33), k * .77 - .02, .03], [s * (AR + .33), k * .77 + .72, .03], .62, .24, X); }
    acciaio(M, 1.1, .9); for (const [a, b, c] of [[4.5, 7.2, .5], [5.0, 6.3, .8], [5.5, 6.2, .6], [3.4, 7.5, .5]]) asta(M, [a, b, -.4], [a + .35, b + c, -.2 - .3 * r()], .025, 3);
    // il cornicione e i muri d'ala che scendono verso la roccia
    beton(M, 1.12); trave(M, [-6.7, 7.55, .05], [2.4, 7.55, .05], .3, .34); beton(M, .9); for (const s of [-1, 1]) M.poli([[s * 6.5, -1, -.1], [s * 9.2, -1, -1.8], [s * 9.2, 1.2, -1.8], [s * 6.5, s > 0 ? 4.6 : 6.4, -.1]], [-s * .5, 0, 1]);
    // la volta di fuori, fin dentro la montagna
    beton(M, .7); M.griglia((i, j) => { const a = P * i / 8; return [Math.cos(a) * 5.0, AY + Math.sin(a) * 5.0, -.8 - j * 7]; }, 8, 1);
  });
  // dentro: cemento annerito dal fumo di chi ci abita, più nero in alto e sopra la lampada
  const dentro = (i, j) => { const a = P * i / 10; return [cx + Math.cos(a) * AR, AY + Math.sin(a) * AR, z - .5 - j * 1.5]; }, fumo = p => V.per([.205, .168, .132], mix(.50, .13, sm(1.2, AY + AR, p[1])) * (1 + .45 * rum(p[0] * 1.1 + p[2] * .8, p[1] * 1.2 + p[2])) * mix(.45, 1, sm(.4, 2.8, Math.hypot(p[0] - FC[0], p[2] - FC[2]))));
  beton(M); M.griglia(dentro, 10, 4, { gira: true, colore: (i, j) => fumo(dentro(i, j)) }); for (const s of [-1, 1]) { const w = (i, j) => [cx + s * AR, j * AY / 2, z - .5 - i * 1.5]; M.griglia(w, 4, 2, { gira: s > 0, colore: (i, j) => fumo(w(i, j)) }); }
  // la frana: terra e sassi della montagna fino alla volta, i massi scesi per ultimi, i pezzi di volta con i ferri ancora dentro
  const ROCCIA = k => M.mat(V.per([.27, .150, .092], k), .95, 0, 0, TIPO.OSSO), F = (u, t) => { const b = 4 * t * (1 - t); return [cx + u * (AR + .1), (AY + AR + .2) * t + .5 * b * rum(u * 2.6 + 1, t * 3.1), z - 3.2 - 3.0 * t + .55 * (.35 + .65 * b) * rum(u * 3.1 + 4, t * 3.4 + 2)]; };
  ROCCIA(.4); M.griglia((i, j) => F(i / 3.5 - 1, j / 4), 7, 4, { colore: (i, j) => V.per([.27, .150, .092], (.50 - .06 * j) * (1 + .5 * rum(i * 2.1, j * 1.7 + 3))) });
  for (const [u, t, g, k] of [[-.68, .07, .95, .62], [.12, .05, .78, .72], [.70, .11, 1.0, .55], [-.24, .30, .85, .50], [.42, .37, .78, .46]]) { ROCCIA(k); pietra(M, V.add(F(u, t), Z, -g * .30), g, 830 + (u * 50 | 0), [1.15, .85, 1], { n: 5 }); }
  for (const [u, t, g, k] of [[-.32, .03, .42, .70], [-.90, .26, .55, .50], [-.55, .27, .40, .60], [.05, .20, .36, .66], [.86, .34, .52, .44], [.10, .47, .50, .42], [-.52, .52, .56, .38]]) { ROCCIA(k); sasso(M, V.add(F(u, t), Z, -g * .25), g, 60 + (u * 40 | 0) + (t * 90 | 0)); }
  for (const [u, t, l, w, gy, gz, k] of [[-.40, .16, 1.25, .75, .35, .30, .62], [.48, .24, 1.05, .85, -.40, -.45, .52], [.16, .58, 1.3, .7, .15, .20, .36]]) M.con(V.add(F(u, t), Z, -.07), ruota(1.10, gy, gz), 1, () => { beton(M, k); trave(M, [-l / 2, 0, 0], [l / 2, 0, 0], w, .30, Y); acciaio(M, .8, .9); for (const q of [-.22, .16]) asta(M, [l / 2 - .1, .02, q * w], [l / 2 + .42, .16 + q * .5, q * w * 1.3], .018, 3); });
  bagliore(M, FC, 1.0, .7, true); lucerna(M, V.add(FC, Y, -.06), 1.4); gomma(M); asta(M, V.add(FC, Y, .5), [FC[0] - .1, AY + AR - .3, FC[2]], .015, 3);
  // fune fra due ganci e teli
  const yf = u => 5.32 - .012 * (AR * AR - u * u); acciaio(M, 1.4, .4); M.tubo([-AR, -2, 0, 2, AR].map(u => [cx + u, yf(u), z - .30]), .03, 4, { aperto: true });
  for (const [u0, w, wv, h, col, v] of TELI) {
    const st = w / wv, onda = (u, t) => .10 * Math.sin(t * 4 + u * 3) * t + (st < .8 ? .17 * Math.sin(u * 26) * (1 - .3 * t) : .05 * Math.sin(u * 13 + t * 2)), S = (u, t, e = 0) => { const q = u0 + w * u + (st < .8 ? .10 * Math.sin(t * 3.1) * u : 0); return [cx + q, yf(q) - .05 * Math.sin(u * 9.4) ** 2 - t * h, z - .28 + onda(u, t) + e]; }, nu = st < .8 ? 12 : 8;
    gomma(M, col, .62); M.griglia((i, j) => S(i / nu, j / 5), nu, 5, { gira: true, colore: (i, j) => V.per(col, .80 + .35 * rum(i * .9 + u0, j * 1.1) + (j === 5 ? -.25 : 0) + (j === 0 ? .15 : 0)) });
    gomma(M, col, .7); M.griglia((i, j) => S(i / nu, j / 5, -.03), nu, 5, { colore: (i, j) => V.per(col, .42 + .10 * j / 5) });
    // frecce a V sbiadite: su un camion indicavano la strada
    if (v) for (const [a, k] of [[.16, .7], [.42, 1], [.68, .85]]) for (const s of [1, -1]) { gomma(M, V.mix(col, [.56, .53, .46], .42 + .35 * k * r()), .7); M.griglia((i, j) => { const q = i / 3, p = S(v > 0 ? a + .02 + .13 * j + .16 * (1 - q) : 1 - (a + .02 + .13 * j + .16 * (1 - q)), .36 + s * .22 * q, .012); return p; }, 3, 1, { gira: s * v < 0 }); }
    // cinghie agli angoli
    M.stoffa([.42, .17, .03], .7); for (const u of st < .8 ? [.5] : [.04, .96]) { const a = S(u, .985, .03), b = [a[0] + (u < .5 ? -.12 : .12), .02, z + .30]; trave(M, a, b, .05, .012, Z, false); trave(M, S(u, .0, .03), [a[0], yf(a[0] - cx) + .10, z - .25], .05, .012, Z, false); }
  }
}
// ------------------------------------------------------------------ la stanza blindata: il buco tondo è quello della porta che adesso chiude il furgone
const BLI = [6.7, 0, -12.7], BG = -.24, BU = [0, 1.32], BR = .77, LAM = [.12, 1.72, -1.9], FIAB = V.add(ruota(0, BG, 0)(V.add(LAM, Y, .13)), BLI); // davanti, al centro in basso; giro; buco: centro e raggio; la lampada e la sua fiamma
/** Il buco nella parete di sinistra, aperto a colpi di maglio: distanza dal bordo (negativa dove manca il muro) */
const breccia = (y, z) => { const a = (z + 1.95) / .78, b = (y - .95) / 1.22; return Math.hypot(a, b) - 1 - .28 * rum(z * 2.6, y * 2.1); };
function blindata(M) {
  M.con(BLI, ruota(0, BG, 0), 1, () => {
    const W = 2.25, H = 3.15, D = 3.9, sp = .42, w = W - sp, h = 2.76, d0 = -sp, d1 = -D + sp, r = caso(64), q = V.add(LAM, Y, .13), L = lume(q, .62), luce = () => chiaro(M), muro = [.30, .235, .18], colato = (p, k = 1) => V.per([.185, .150, .118], k * (.88 + .22 * rum(p[0] * 1.3 + p[2] * 1.1, p[1] * .4) - .22 * sm(2.3, 3.2, p[1]) - .16 * sm(.7, 0, p[1])));
    const parete = (f, nu, nw, op = {}) => { beton(M); M.griglia(f, nu, nw, { colore: (i, j) => colato(f(i, j), op.k), ...op }); };
    // davanti: il cemento attorno alla piastra d'acciaio
    for (const [a, b, y0, y1, n] of [[-W, -1.08, -.6, H, 2], [1.08, W, -.6, H, 2], [-1.08, 1.08, 2.40, H, 3]]) parete((i, j) => [mix(a, b, i / n), mix(y0, y1, j / (n === 3 ? 1 : 4)), 0], n, n === 3 ? 1 : 4); parete((i, j) => [mix(-1.08, 1.08, i), mix(-.6, .25, j), 0], 1, 1);
    // fianco destro, dietro, tetto con il cordolo
    parete((i, j) => [W, mix(-.6, H, j / 3), -D * i / 4], 4, 3); parete((i, j) => [W - 2 * W * i / 3, mix(-.6, H, j / 2), -D], 3, 2); beton(M, 1.05); trave(M, [-W - .12, H + .08, -D / 2], [W + .12, H + .08, -D / 2], D + .26, .24, Y);
    // fianco sinistro: la breccia, con lo spessore del muro rotto e i ferri dell'armatura piegati in dentro
    beton(M, 1.12); foglio(M, (i, j) => [-W, mix(-.6, H, j / 9), -D + D * i / 10], 10, 9, { sp, nudo: true, buco: (i, j, p) => breccia(p[1], p[2]), colore: (i, j, p) => V.per(colato(p), 1 + .5 * sm(.35, .0, breccia(p[1], p[2]))) }); luce(); foglio(M, (i, j) => [-w, mix(.1, h, j / 7), d0 - (d0 - d1) * i / 8], 8, 7, { nudo: true, tagli: false, buco: (i, j, p) => breccia(p[1], p[2]) - .04, colore: (i, j, p) => L(p, X, muro) });
    acciaio(M, 1.25, .8); for (const [y, z, l] of [[.55, -1.28, .5], [1.05, -1.18, .75], [1.6, -1.25, .55], [.45, -2.62, .6], [.95, -2.75, .7], [1.55, -2.66, .5], [2.12, -2.2, .45]]) { const s = z > -1.95 ? -1 : 1, su = y > 2; M.tubo([[-W + .2, y, z], [-W + .23, y + (su ? -.22 : 0), z + (su ? 0 : s * l * .55)], [-W + .45 + .25 * r(), y + (su ? -l : .12), z + (su ? .06 : s * l * .8)]], .017, 4, { aperto: true }); }
    for (const [a, b, g] of [[-2.65, -1.5, .34], [-2.9, -2.3, .26], [-3.25, -1.75, .22], [-2.5, -2.75, .24], [-2.35, -1.1, .18]]) { beton(M, 1.1); pietra(M, [a, g * .25, b], g, 300 + g * 100, [1.1, .7, 1], { n: 4 }); }
    // dentro: pavimento, soffitto, fondo; la lampada li dipinge
    beton(M); M.griglia((i, j) => [-w + 2 * w * i / 5, .1, d0 + (d1 - d0) * j / 5], 5, 5, { colore: () => V.per([.30, .165, .075], .75 + .5 * r()) }); luce(); M.griglia((i, j) => [-w + 2 * w * i / 4, h, d0 + (d1 - d0) * j / 4], 4, 4, { gira: true, colore: (i, j) => L([-w + 2 * w * i / 4, h, d0 + (d1 - d0) * j / 4], [0, -1, 0], V.per(muro, .75 + .4 * r())) });
    for (const [a, b, y0, y1, n, m] of [[-w, -.8, .1, h, 2, 3], [.8, w, .1, h, 2, 3], [-.8, .8, 2.12, h, 2, 1], [-.8, .8, .1, .52, 2, 1]]) { const f = (i, j) => [mix(a, b, i / n), mix(y0, y1, j / m), d0]; M.griglia(f, n, m, { gira: true, colore: (i, j) => L(f(i, j), [0, 0, -1], muro) }); }
    // le cassette di sicurezza: sportellini chiusi, aperti, strappati. A destra lo stesso mobile, visto di sbieco
    const mobile = (o, U, n, nu) => { const passo = .305, alto = .232, N = n, P = (a, b, e) => V.add(V.add(V.add(o, U, a), Y, b), N, e), faccia = (a, b, c, d, e, col, amb) => M.poli([[a, b], [c, b], [c, d], [a, d]].map(([x, y]) => { const p = P(x, y, e); M.col = L(p, N, col, amb); return p; }), N), acc = [.42, .36, .29];
      faccia(-.03, -.02, nu * passo + .03, 11 * alto + .02, .0, V.per(acc, .35)); for (let i = 0; i < nu; i++) for (let j = 0; j < 11; j++) { const a = i * passo + .012, b = j * alto + .010, c = a + passo - .024, d = b + alto - .020, k = r(); if (k < .36) { faccia(a, b, c, d, .035, V.per(acc, .75 + .4 * r())); buio(M); M.poli([[.40, .5], [.60, .5], [.60, .62], [.40, .62]].map(([x, y]) => P(mix(a, c, x), mix(b, d, y), .038)), N); luce(); } else { buio(M); M.poli([[a, b], [c, b], [c, d], [a, d]].map(([x, y]) => P(x, y, .006)), N); luce(); if (k < .62) { const s = V.n(V.add(V.per(U, -.35 - .5 * r()), N, 1)), g = V.x(Y, s); M.poli([[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => { const p = V.add(P(a, mix(b, d, y), .02), s, x * (c - a)); M.col = L(p, V.p(g, V.sub(q, p)) > 0 ? g : V.per(g, -1), acc); return p; }), g); } } } };
    mobile([-w + .06, .14, d1 + .03], X, Z, 12); mobile([w - .03, .14, d0 - .15], [0, 0, -1], [-1, 0, 0], 9);
    // la lampada accesa, appesa al soffitto
    bagliore(M, q, .8, .7); lucerna(M, LAM, 1.3); acciaio(M); asta(M, V.add(LAM, Y, .5), [LAM[0], h, LAM[2]], .016, 3);
    // cassette vuotate per terra, monete dappertutto, fin fuori dalla porta
    luce(); const cassetta = (x, z, g) => M.con([x, .1, z], ruota(0, g, 0), 1, () => { for (const [a, b, n] of [[[-.17, 0, .26], [.17, 0, .26], Z], [[.17, 0, -.26], [-.17, 0, -.26], [0, 0, -1]], [[.17, 0, .26], [.17, 0, -.26], X], [[-.17, 0, -.26], [-.17, 0, .26], [-1, 0, 0]]]) M.poli([a, b, V.add(b, Y, .15), V.add(a, Y, .15)].map((p, k) => { M.col = L([x + p[0], .1 + p[1], z + p[2]], [0, .8, .5], [.6, .6, .58], k > 1 ? .10 : .03); return p; }), n); }); for (const [x, z, g] of [[-.9, -2.4, .4], [-.35, -2.75, -.5], [1.1, -2.2, 1.2], [.2, -1.6, 2.2], [-1.2, -1.5, .1]]) cassetta(x, z, g);
    for (let k = 0; k < 56; k++) { const a = r() * TAU, e = r() ** .6 * 1.5, fuori = k > 33, p = fuori ? [(r() - .5) * 1.7, .02 + .02 * r(), .20 + r() ** 1.5 * 2.2] : [lim(Math.cos(a) * e, -1.6, 1.6), .108 + .02 * r(), -1.9 + Math.sin(a) * e], c = r() < .5 ? [.80, .55, .22] : [.70, .70, .68], s = .042 + .014 * r(); if (fuori) M.mat(V.per(c, .85), .32, .8, -.5, TIPO.FERRO); else { luce(); M.col = V.per(L(p, Y, c, .2), 1.5); } M.poli([0, 1, 2, 3, 4].map(q => [p[0] + Math.cos(q * 1.2566 + a) * s, p[1], p[2] + Math.sin(q * 1.2566 + a) * s]), [.15 * Math.cos(a), 1, .15 * Math.sin(a)]); }
    // la piastra d'acciaio con il buco, la sede lucida della porta e i fori dove entravano i perni
    const cer = (n, a, x = BU[0], y = BU[1]) => Array.from({ length: n }, (_, k) => [x + Math.cos(k / n * TAU) * a, y + Math.sin(k / n * TAU) * a]); M.vernice([.052, .052, .046], .18, .55); ritaglio(M, [[-1.1, .22], [1.1, .22], [1.1, 2.42], [-1.1, 2.42]], .10, [0, 0, .02], X, Y, { buchi: [cer(20, .93)], retro: false }); M.ferro(.35, [.145, .132, .118], .46); M.tornio([[.93, .02], [.93, .11], [.90, .13], [.80, .13], [BR, .09]], 20, [BU[0], BU[1], 0], Z);
    M.mat([.26, .155, .078], .85, 0, 0, TIPO.OSSO); M.griglia((i, j) => { const a = i / 20 * TAU; return [BU[0] + Math.cos(a) * BR, BU[1] + Math.sin(a) * BR, .09 - .56 * j]; }, 20, 1, { chiusa: true, gira: true }); buio(M); for (let k = 0; k < 10; k++) { const a = (k + .5) / 10 * TAU, c = Math.cos(a), s = Math.sin(a), e = .05, P = (u, v) => [BU[0] + c * (BR - .006) - s * u, BU[1] + s * (BR - .006) + c * u, -.10 + v]; M.poli([P(-e, -e), P(e, -e), P(e, e), P(-e, e)], [-c, -s, 0]); }
    M.ferro(.5, [.24, .22, .20]); for (const x of [-.99, .99]) for (const y of [.34, 1.32, 2.30]) if (x < 0 || y !== 1.32) dado(M, [x, y, .07], Z, .045, 6);
    // i cardini: tagliati alla fiamma, con il ferro ancora lucido sul taglio e il muro annerito
    for (const y of [-.29, .29]) { gomma(M, [.022, .019, .017], .95); M.poli(cer(9, .23, .96, BU[1] + y).map(([a, b], k) => [a + .05 * (r() - .5), b + .06 * (r() - .5), .074]), Z); M.vernice([.060, .062, .054], .5); trave(M, [1.10, BU[1] + y, .14], [.96, BU[1] + y, .14], .16, .17, Y, false); M.mat([.78, .72, .62], .22, 1, 0, TIPO.FERRO); M.poli([[.955, -.085, .06], [.93, -.03, .06], [.965, .03, .06], [.94, .085, .06], [.95, .085, .22], [.915, .02, .22], [.95, -.04, .22], [.925, -.085, .22]].map(([a, b, c]) => [a, BU[1] + y + b, c]).reverse(), [-1, 0, 0]); }
    // le due porte di prima del furgone, rimaste qui da quando dietro ha quella tonda
    for (const [x, g, inc] of [[-1.72, .05, -.16], [-1.52, -.12, -.24]]) M.con([x, 0, .72 + (inc + .16) * 2], ruota(inc, g, 0), 1, () => { M.vernice([.075, .072, .064], .35, .5); trave(M, [-.40, .85, 0], [.40, .85, 0], .09, 1.70); M.vernice([.10, .095, .085], .30, .5); trave(M, [-.34, .42, .05], [.34, .42, .05], .03, .62); buio(M); M.poli([[-.22, 1.10, .047], [.22, 1.10, .047], [.22, 1.44, .047], [-.22, 1.44, .047]], Z); acciaio(M, 1.4, .4); for (const a of [-.11, 0, .11]) trave(M, [a, 1.08, .06], [a, 1.46, .06], .025, .02, Z, false); trave(M, [.30, .80, .07], [.30, 1.02, .07], .04, .05, Z); });
  });
}


// ------------------------------------------------------------------ l'officina: dove smontano quello che passa di qui, e dove hanno rifatto il furgone
const OFF = [-12.1, 0, -1.6], OG = 1.45, FOR = [2.25, 0, .35], GRU = [-9.6, 0, 3.5], GG = .45; // officina e suo giro (guarda il cortile), forgia, paranco
const inOff = p => V.add(ruota(0, OG, 0)(p), OFF);
function officina(M) {
  M.con(OFF, ruota(0, OG, 0), 1, () => {
    const r = caso(14), W = 2.7, D = 1.6, yt = (x, z) => 2.95 + .24 * z / D + .05 * rum(x, z);
    for (const [x, z] of [[-W + .1, D - .2], [1.35, D - .2], [-W + .1, -D + .1], [1.35, -D + .1]]) { sabbiato(M, .8, .5); asta(M, [x, -1, z], [x, yt(x, z), z], .065, 6); } acciaio(M, .9); for (const z of [-D + .1, D - .2]) trave(M, [-W, yt(0, z) - .06, z], [1.6, yt(0, z) - .06, z], .08, .14, Y);
    for (const g of [0, 1]) { g ? M.ferro(.9, [.075, .055, .042], .7) : M.vernice([.15, .125, .10], .6, .7); M.griglia((i, j) => { const x = -W - .2 + i * 4.6 / 16, z = -D - .15 + j * (2 * D + .5) / 2; return [x, yt(x, z) + (i % 2 ? .09 : .015) - g * .012, z]; }, 16, 2, { gira: !g }); } for (const [x, z] of [[-1.9, .6], [.5, -.4]]) pneumatico(M, [x, yt(x, z) + .22, z], Y, .46, .14, { seg: 9 });
    // parete dietro, con cerchioni e ingranaggi appesi
    M.vernice(arso(MATTONE, .6), .55, .7); M.griglia((i, j) => [-W + .1 + i * .42, .0 + j * 2.6, -D + .12 + (i % 2 ? .07 : 0)], 10, 1); acciaio(M, .8); M.griglia((i, j) => [-W + .1 + i * .42, .0 + j * 2.6, -D + .10 + (i % 2 ? .07 : 0)], 10, 1, { gira: true }); for (const [x, q, k] of [[-2.1, 1.95, .30], [-1.3, 2.15, .24], [-.5, 1.9, .32], [.4, 2.1, .26]]) { sabbiato(M, .8 + .5 * r(), .4); disco(M, [x, q, -D + .22], Z, k, .05, 10); }
    // il banco: una sponda di camion su due fusti, con la morsa, le chiavi e una testata aperta
    M.mat([.095, .068, .048], .9, 0, 0, TIPO.OSSO); trave(M, [-2.3, .95, -.80], [1.0, .95, -.80], .95, .10); acciaio(M, 1, .4); trave(M, [-2.32, .95, -.31], [1.02, .95, -.31], .04, .14); for (const x of [-1.9, .6]) { M.vernice(arso(x < 0 ? VERDE : BLU, .6), .5, .65); fusto(M, [x, .45, -.8], Y, .29, .9); }
    acciaio(M, 1.5, .3); M.con([.62, 1.0, -.50], ruota(0, -.3, 0), 1.35, () => { M.scatola([0, .10, 0], [.07, .10, .10], .02); trave(M, [-.11, .23, .06], [.11, .23, .06], .05, .10); trave(M, [-.11, .23, -.06], [.11, .23, -.06], .05, .10); asta(M, [0, .16, .10], [0, .16, .32], .02, 5); asta(M, [-.12, .16, .31], [.12, .16, .31], .014, 4); }); M.cromo(.5); for (const [x, z, g, l] of [[-.35, -.60, .4, .34], [-.10, -.95, 1.3, .40], [-.7, -.62, -.5, .30]]) trave(M, [x, 1.01, z], [x + Math.cos(g) * l, 1.01, z + Math.sin(g) * l], .045, .02); motorone(M, [-1.55, 1.32, -.85], ruota(0, 1.2, 0), .72, 0);
    // bombole legate al palo
    for (const [x, z, k] of [[-W + .42, .95, 1], [-W + .40, .62, 2]]) arsi(M, () => M.con([x, .82, z], ruota(-Math.PI / 2, 0, 0), 1.15, () => bombola(M, 1.4, .125, { seme: k + 1, ...L5 })), .4, .15);
    // la forgia: mezzo fusto su tre zampe, la cappa è un cofano, il camino sono marmitte di camion infilate una nell'altra; il soffio a manovella
    M.con(FOR, null, 1, () => {
      M.ferro(.75, [.09, .065, .05], .75); M.tornio([[.10, .42], [.46, .52], [.50, .92], [.42, .92], [.34, .74], [.0004, .70]], 10, [0, 0, 0], Y); acciaio(M); for (const a of [.6, 2.7, 4.8]) asta(M, [Math.cos(a) * .32, .55, Math.sin(a) * .32], [Math.cos(a) * .46, -.1, Math.sin(a) * .46], .05, 4); M.mat([1, .25, .04], 0, .75, 0, TIPO.NEON); M.poli(Array.from({ length: 9 }, (_, k) => [Math.cos(k / 9 * TAU) * .36, .80, -Math.sin(k / 9 * TAU) * .36]), Y); carbone(M); for (let k = 0; k < 6; k++) { const a = k * 1.05; sasso(M, [Math.cos(a) * .27, .82, Math.sin(a) * .27], .10, k + 3); }
      M.vernice(arso(BLU, .4), .6, .7); for (const g of [0, 1]) M.griglia((i, j) => { const a = i / 7 * Math.PI + Math.PI, q = mix(.66, .17, j / 2) - g * .015; return [Math.cos(a) * q, 1.72 + j * .36, Math.sin(a) * q]; }, 7, 2, { gira: !!g }); acciaio(M, .8, .7); for (const x of [-.6, .6]) asta(M, [x, -.1, -.22], [x, 1.8, -.10], .045, 4); M.tubo([[0, 2.35, -.12], [.02, 3.6, -.12], [.06, 5.2, -.13], [.14, 6.5, -.16]], t => .17 + .05 * (Math.floor(t * 6) % 2), 8, { aperto: true }); M.tornio([[.20, 0], [.30, .06], [.28, .10], [.0004, .24]], 8, [.14, 6.62, -.16], Y); asta(M, [0, 3.0, -.12], [-.9, yt(1, 0), -.5], .03, 4);
      // il soffietto: la chiocciola di un turbocompressore di camion con la manovella, avvitata su un fusto
      M.vernice(arso(VERDE, .5), .4, .65); fusto(M, [1.15, .33, -.15], Y, .29, .78); acciaio(M, 1, .35); M.tornio([[.0004, -.13], [.22, -.13], [.33, -.07], [.33, .07], [.22, .13], [.0004, .13]], 12, [1.15, 1.06, -.15], Z); M.ferro(.6, [.13, .09, .07], .6); M.tubo([[1.02, .80, -.15], [.72, .74, -.14], [.42, .66, -.08]], .09, 7, { aperto: true }); sabbiato(M, 1.1, .3); asta(M, [1.15, 1.06, .1], [1.15, 1.06, .26], .04, 5); trave(M, [1.15, 1.06, .25], [1.38, 1.28, .25], .06, .04, Z); M.stoffa([.09, .05, .028], .7); asta(M, [1.38, 1.28, .24], [1.38, 1.28, .46], .035, 5); });
    // l'incudine sul ceppo
    M.mat([.10, .07, .05], .92, 0, 0, TIPO.OSSO); M.tornio([[.27, -.1], [.25, .5], [.0004, .5]], 9, [1.7, 0, 1.25], Y); sabbiato(M, .9, .25); M.con([1.7, .5, 1.25], ruota(0, .5, 0), 1, () => { trave(M, [-.14, .05, 0], [.14, .05, 0], .24, .10); trave(M, [-.08, .16, 0], [.08, .16, 0], .12, .14); trave(M, [-.22, .28, 0], [.20, .28, 0], .16, .12); M.tornio([[.075, 0], [.055, .16], [.0004, .30]], 6, [.20, .28, 0], X); });
  });
  // il paranco: due cavalletti, una trave, un motore che scende in un telaio
  M.con(GRU, ruota(0, GG, 0), 1, () => {
    for (const z of [-1.6, 1.6]) { for (const x of [-1.0, 1.0]) { sabbiato(M, .8, .5); asta(M, [x, -.4, z * 1.06], [0, 3.5, z], .075, 6); } acciaio(M, .9); trave(M, [-.66, 1.1, z * 1.01], [.66, 1.1, z * 1.01], .07, .10); } acciaio(M, .9, .5); putrella(M, [0, 3.55, -2.1], [0, 3.55, 2.1], .20, .30, Y, .035); grafite(M, 1.2); trave(M, [0, 3.18, -.16], [0, 3.18, .16], .30, .30); M.ferro(.45, [.15, .135, .12]); catena(M, [[0, 3.05, 0], [.02, 2.15, 0]], .22, .022, 4); fune(M, [.16, 3.1, .05], [.17, 1.0, .1], -.02, .03, 2); for (const z of [-.36, .36]) for (const x of [-.2, .2]) asta(M, [.02, 2.18, 0], [.03 + x, 1.72, z], .028, 3);
    motorone(M, [.03, 1.30, 0], ruota(.05, .2, .05), 1.25, 1); for (const [x, z] of [[-.1, -.3], [.2, .35]]) pneumatico(M, [x, .14, z], Y, .42, .14, { seg: 10 }); M.mat([.022, .018, .015], .5, 0, 0, TIPO.OSSO); M.poli(Array.from({ length: 9 }, (_, k) => [.1 + Math.cos(k / 9 * TAU) * (.95 + .2 * Math.sin(k * 3)), .02, .1 - Math.sin(k / 9 * TAU) * (.8 + .15 * Math.cos(k * 5))]), Y);
  });
}

// ------------------------------------------------------------------ il cortile: l'auto da smontare, l'acqua sotto i teli, i fuochi, le macerie
const VOL = [11.6, 0, 3.0], VG = -2.25, TEN = [11.6, 0, -4.4], TG = -1.35, GOMME = [[-14.6, 7.6, 4], [-13.9, 6.3, 2]];
const BIDONI = [[-5.25, 17.7], [5.25, 17.3], [-5.9, 11.1], [6.3, 11.0], [-6.6, -11.6]];
const TORCE = [[-ASTE[0], TY + 1.25, ZG], [ASTE[0], TY + 1.25, ZG], [-8.75, DY + 1.35, 12.5], [8.75, DY + 1.35, 15.2]];
const LUMI = [[-CABX + .1, DY + 1.42, CABZ + .1], [CABX - .1, DY + 1.32, CABZ + .3], V.add(ruota(0, TG, 0)([.2, 2.18, .2]), TEN), V.add(ruota(0, OG, 0)([-.6, 2.35, .9]), OFF)]; // lampade a olio appese: dove sta la fiamma
const MASSI = [[-10.9, 22.4, 1.1], [-17.4, -8.6, 1.5], [-9.9, -17.0, 1.3]]; // x, z, grandezza: gli stessi numeri per il disegno e per i blocchi solidi
function cortile(M) {
  const r = caso(90);
  // l'auto di pattuglia che hanno finito di spogliare
  tagliata(M, 'pattuglia', VOL, VG, 1, -9, { seme: 7, senza: ['portieraSx', 'cofano', 'tetto'], minimo: .009 });
  for (const [x, z] of BIDONI) { M.ferro(.85, [.075, .05, .038], .8); fusto(M, [x, .44, z], Y, .35, .88, { aperto: true, seg: 10 }); M.mat([1, .28, .05], 0, .9, 0, TIPO.NEON); M.poli(Array.from({ length: 7 }, (_, k) => [x + Math.cos(k / 7 * TAU) * .30, .74, z - Math.sin(k / 7 * TAU) * .30]), Y); carbone(M); for (let k = 0; k < 4; k++) { const a = k * 1.6 + x; asta(M, [x - Math.cos(a) * .2, .66, z - Math.sin(a) * .2], [x + Math.cos(a) * .36, 1.08 + .07 * k, z + Math.sin(a) * .36], .045, 4); } bagliore(M, [x, 1.2, z], 2.7, .9, true); }
  TORCE.forEach((p, k) => { torcia(M, p, k < 2 ? [p[0], TY + .9, p[2]] : [p[0] - Math.sign(p[0]) * .45, DY + .75, p[2] + (k === 2 ? .2 : 0)], k < 2 ? 1.5 : 1.15); bagliore(M, V.add(p, Y, .35), k < 2 ? 2.4 : 1.7, .8, true); }); bagliore(M, inOff(V.add(FOR, Y, 1.1)), 2.0, .7);
  // le lampade di chi abita qui: nelle due cabine, sotto la tenda, alla tettoia dell'officina
  for (const p of LUMI) { lucerna(M, V.add(p, Y, -.13), 1.3); acciaio(M); asta(M, V.add(p, Y, .38), V.add(p, Y, .62), .016, 3); bagliore(M, p, 1.2, .8, true); } bagliore(M, [CAS[0] + .52, 1.75, CAS[1] + .1], 1.2, .8, true); lucerna(M, LAMPA, .95); bagliore(M, V.add(LAMPA, Y, .15), .55, .7, true, [1, .22, .06]);
  for (const [x, z, n] of GOMME) for (let k = 0; k < n; k++) pneumatico(M, [x + .06 * Math.sin(k * 3 + x), .16 + k * .30, z + .05 * Math.cos(k * 2)], [.02, 1, .02], .52, .15, { seg: 9, coperto: k < n - 1 });
  // le tende: teli di camion su pali di cartello; sotto, i fusti dell'acqua su un castello di travi e chi riposa
  M.con(TEN, ruota(0, TG, 0), 1, () => {
    const C = [[-2.6, 2.55, 1.9], [2.5, 2.75, 1.8], [2.7, 3.3, -1.7], [-2.5, 3.05, -1.9]]; telo(M, ...C, CERATA, .35, 8, 2); telo(M, [-2.5, 3.05, -1.9], [2.7, 3.3, -1.7], [2.8, .1, -2.7], [-2.7, .1, -2.8], MATTONE, .12, 6, 5); telo(M, [2.5, 2.7, 1.6], [4.9, 1.9, 1.4], [4.7, 1.7, -1.2], [2.6, 3.1, -1.5], TELA, .25, 5, 9); sabbiato(M, .8, .5); for (const p of [...C, [4.9, 1.9, 1.4], [4.7, 1.7, -1.2]]) asta(M, [p[0], -1, p[2]], [p[0], p[1] + .15, p[2]], .055, 5); M.stoffa([.14, .115, .08], .9); for (const [a, b] of [[C[0], [-3.6, 0, 3.0]], [C[1], [2.7, 0, 3.3]], [[4.9, 1.9, 1.4], [6.0, 0, 2.2]]]) asta(M, a, b, .03, 3);
    acciaio(M, .9, .5); for (const z of [-1.35, -.65]) trave(M, [-2.2, .30, z], [1.2, .30, z], .14, .16); for (const x of [-2.1, -.5, 1.1]) trave(M, [x, .1, -1.5], [x, .1, -.5], .18, .24); [[-1.85, 0], [-1.05, 1], [-.25, 2], [.55, 0]].forEach(([x, k]) => { M.vernice(arso([BLU, VERDE, BLU][k], .7), .42, .6); fusto(M, [x, .69, -1.0], [.02, .02, 1], .32, 1.0, { seg: 10 }); M.mat([.30, .20, .08], .4, .9, .2, TIPO.FERRO); asta(M, [x, .50, -.5], [x, .47, -.36], .03, 4); }); for (const [x, k] of [[-1.45, 0], [-.65, 1]]) { M.vernice(arso(k ? MATTONE : BLU, .7), .45, .6); fusto(M, [x, 1.24, -1.0], [.02, .02, 1], .32, 1.0, { seg: 10 }); }
    M.stoffa(arso(TELA, .8), .9); M.scatola([2.1, .16, -.7], [.42, .10, .95], .06); M.stoffa([.10, .055, .035], .8); M.tornio([[.0004, -.40], [.13, -.36], [.14, .36], [.0004, .40]], 7, [2.1, .36, -1.45], X); M.mat([.10, .07, .05], .92, 0, 0, TIPO.OSSO); trave(M, [-2.0, .26, 1.1], [-.9, .26, 1.1], .50, .52); fusto(M, [.4, .32, 1.05], Y, .26, .64); });
  // macerie della pensilina, con i ferri che spuntano
  mucchio(M, [15.3, 0, -10.2], 2.8, 2.2, 1.4, 61, { n: 10, m: 2, sassi: [4, .55], col: [.20, .165, .13] }); for (let k = 0; k < 6; k++) { const a = r() * TAU, q = .8 + r() * 1.4, p = [15.3 + Math.cos(a) * q, .6 + r() * .6, -10.2 + Math.sin(a) * q * .7]; k % 2 ? beton(M, .8) : acciaio(M, .8 + .6 * r()); trave(M, V.add(p, [-.8 * r(), -.7, -.5 + r()]), V.add(p, [.6 * r(), .4 + .8 * r(), .5 * r()]), .12 + .16 * r(), .10); }
  for (const [x, z, g] of MASSI) { M.mat(V.per([.27, .150, .092], .7 + .3 * r()), .95, 0, 0, TIPO.OSSO); pietra(M, [x, g * .2, z], g, 800 + (x * 10 | 0), [1.15, .8, 1], { n: 6 }); }
}

export const zone = { torri, portone, argani, cima, mura, scala, corsia, galleria, blindata, officina, cortile };

// ------------------------------------------------------------------ blocchi solidi e fuochi
const muro = (s, q) => { const [a, b] = [MURO[q], MURO[q + 1]]; return [[a, 0], [b, 8.3]].flatMap(([[x, z], u]) => [-.52, .32].flatMap(d => [-1, altoMuro(s, q, u) - .1].map(y => [s * x, y, z - d]))); };
const scatola = (x0, x1, y0, y1, z0, z1) => [x0, x1].flatMap(x => [y0, y1].flatMap(y => [z0, z1].map(z => [x, y, z])));
const rampa = ([x0, y0, x1, y1, z]) => [[x0, y0], [x1, y1]].flatMap(([x, y]) => [.04, -.28].flatMap(d => [-SM - .04, SM + .04].map(e => [x, y + d, z + e])));
const fustoG = (x, z, r, h) => tronco([x, -.3, z], [x, h, z], r, r, 6);
export default {
  id: 'portale', raggio: 20,
  corpo() { const M = new Modello(); for (const z of Object.values(zone)) z(M); return M.fine(); },
  basso: [1.3, 0],
  gusci: [
    ...[1, -1].flatMap(s => { const { o, g } = ARG(s); return [
      blocco([s * PX, DY / 2 - .5, GZ], [PL / 2 + .1, DY / 2 + .5, PP / 2 + .1]), blocco([s * ASTE[0], TY / 2, ZG], [.16, TY / 2 + .9, .17]), blocco([s * ASTE[1], TY / 2, ZG - .1], [.16, TY / 2 + .5, .17]), blocco([s * (CP + .05), 5.3, ZG], [.70, 2.35, .78]),
      muro(s, 0), muro(s, 1), ...sposta(o, g, [blocco([0, .95, 0], [1.42, 1.0, 1.1])])]; }),
    scatola(-LUCE, LUCE, DY - .38, DY, 12.72, 14.88), scatola(-SL, SL, ALZ + .05, ALZ + SH, ZG - .18, ZG + .24), scatola(-9.5, 9.5, TY - .25, TY + .45, ZG - .46, ZG + .46),
    ...sposta([-CABX, DY + .06, CABZ], 0, [scatola(-1.0, 1.0, 0, 1.98, -.55, .72), scatola(-1.02, 1.02, .05, 1.22, .72, 2.58)]), ...sposta([CABX, DY + .06, CABZ - .05], -.03, [scatola(-.97, .97, 0, 1.92, -.5, 1.3), scatola(-.95, .95, .05, 1.05, 1.3, 2.36)]),
    ...RAMPE.map(rampa), scatola(14.5, 15.7, 4.45, 4.72, 10.98, 13.35),
    scatola(CAS[0] - .95, CAS[0] + .95, -.4, .21, CAS[1] - 2.3, CAS[1] + 2.5), scatola(CAS[0] - .84, CAS[0] + .84, .2, 2.95, CAS[1] - 1.2, CAS[1] + 1.2), scatola(CAS[0] - .95, CAS[0] + .95, -.2, .95, CAS[1] + 2.8, CAS[1] + 3.4),
    ...sposta([CAN[0], 0, CAN[1]], CAN[2], [blocco([0, .8, 0], [.17, 2.3, .17]), blocco([0, 1.35, CL / 2 + .2], [.17, 1.30, CL / 2])]),
    ...sposta(GAL, 0, [...[[-1, 7.0], [1, 6.2]].map(([s, h]) => [[6.5, .1], [AR, .1], [6.5, -.9], [AR, -7.8], [5.0, -7.8]].flatMap(([x, z]) => [-1, z < -1 ? 4.6 : h].map(y => [s * x, y, z]))), scatola(-5.2, 3.2, 6.45, 8.1, -.9, .1), [[-4.2, -.5, -2.5], [4.2, -.5, -2.5], [-4.2, 6.4, -6.2], [4.2, 6.4, -6.2], [-4.2, -.5, -7.8], [4.2, -.5, -7.8], [-4.2, 6.4, -7.8], [4.2, 6.4, -7.8]], ...[1, -1].map(s => [[6.5, -.1], [9.2, -1.8]].flatMap(([x, z], k) => [-1, k ? 1.2 : s > 0 ? 4.6 : 6.4].flatMap(y => [0, -.5].map(d => [s * x, y, z + d]))))]),
    ...sposta(BLI, BG, [scatola(-2.25, -.75, -.6, 3.2, -.42, .1), scatola(.75, 2.25, -.6, 3.2, -.42, .1), scatola(-.75, .75, 2.07, 3.2, -.42, .1), scatola(-.75, .75, -.6, .57, -.42, .1), scatola(1.83, 2.25, -.6, 3.2, -3.9, -.42), scatola(-2.25, 1.83, -.6, 3.2, -3.9, -3.44), scatola(-2.25, -1.83, -.6, 3.0, -3.44, -2.78), scatola(-2.25, -1.83, -.6, 3.0, -1.12, -.42), scatola(-2.37, 2.37, 2.80, 3.2, -4.03, .1)]),
    ...sposta(OFF, OG, [scatola(-2.35, 1.05, 0, 1.02, -1.3, -.3), scatola(-2.65, 1.65, 0, 2.6, -1.62, -1.38), blocco([FOR[0], .45, FOR[2]], [.46, .5, .46])]), ...sposta(GRU, GG, [scatola(-.62, .66, 0, 1.85, -.75, .78)]),
    ...sposta(VOL, VG, [scatola(-.88, .88, .05, .92, -2.3, 2.4)]), ...sposta(TEN, TG, [scatola(-2.25, 1.25, 0, 1.55, -1.52, -.48)]),
    ...BIDONI.map(([x, z]) => fustoG(x, z, .37, .9)), ...GOMME.slice(0, 1).map(([x, z, n]) => fustoG(x, z, .52, n * .3)), ...MASSI.map(([x, z, g]) => tronco([x, -.4, z], [x, g * .78, z], g * .88, g * .62, 7)), tronco([15.3, -.3, -10.2], [15.3, 1.1, -10.2], 2.5, .9, 8),
  ],
  fuochi: [...BIDONI.map(([x, z]) => ({ p: [x, .84, z], r: .30, l: 1.4, notte: true })), ...TORCE.map((p, k) => ({ p: V.add(p, Y, .12), r: k < 2 ? .26 : .18, l: k < 2 ? 1.2 : .8, notte: true })), { p: inOff(V.add(FOR, Y, .84)), r: .22, l: .55 }, { p: V.add(LAMPA, Y, .10), r: .05, l: .22, notte: true }, { p: [CAS[0] + .52, 1.72, CAS[1] + .1], r: .05, l: .22, notte: true }, ...LUMI.map(p => ({ p, r: .05, l: .22, notte: true })), { p: FIAB, r: .05, l: .24 }, { p: V.add(FC, Y, .1), r: .06, l: .26, notte: true }],
  segnale: inOff(V.add(FOR, [.14, 6.95, -.16])),
};
void fune; void foglio; void scritta; void traliccio; void tronco; void vetro; void taglioVivo; void lato; void dritto; void lamiera; void lim; void sm; void TELA; void mucchio; void cerchio; void dado;
