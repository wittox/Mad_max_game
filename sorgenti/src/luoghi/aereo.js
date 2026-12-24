// Aereo: un bimotore di linea caduto sul lago salato e spezzato in tre. Tronco centrale a destra, sventrato verso la strada, con l'ala piegata in su sopra il mezzo; muso piantato più avanti; coda staccata a sinistra.
/* La storia. È venuto giù quando il mare si stava asciugando. Chi vive qui non lo saccheggia: lo smonta, un pannello alla volta, e mette tutto in ordine, perché l'alluminio non arrugginisce e non lo fa più nessuno.
   Un tratto di fusoliera è già alle costole nude; i pannelli stanno impilati sotto il cavalletto. Il motore è uscito dalla gondola con il paranco e un pezzo della deriva è stato tagliato dritto: adesso stanno tutti e due sulla Scheggia, l'auto da record.
   Si dorme sotto un paracadute, l'acqua sta nei serbatoi d'ala, i sedili sono messi in cerchio attorno al fuoco. Due file di barattoli accesi nel sale segnano la pista da cui l'auto prende la rincorsa. */
// Ogni pezzo ha i suoi assi, come i mezzi: +Z verso il muso, +Y su, +X a sinistra. f = quota lungo la fusoliera, v = metri lungo la circonferenza partendo dal tetto (+ a sinistra).
import { Modello, TIPO, V, lim, mix, sm, morbida, ruota, versoY } from '../attrezzi.js';
import { caso, rum } from '../rumore.js';
import { telo as teloN, trave, tavola, angolare, sagoma, foro, frana, vicini, borchia, passi, fune, LETTERE, cassa, copertone, catena } from './nave.js';
import { cil, fuso, tondo, assi, vecchio, nudo as ferroNudo, ottone, brace, tela } from './nave.js';
import { blocco, tronco, sposta } from '../grandi.js';

// ------------------------------------------------------------------ dove stanno i pezzi: posto e rotazione (rollio, beccheggio, imbardata)
const RF = 1.95, GIRO = RF * 6.28318, posa = (o, rol, bec, imb) => { const a = ruota(0, 0, rol), b = ruota(bec, imb, 0); return { o, R: p => b(a(p)) }; };
const CEN = posa([12.9, 1.95, -1.6], .15, .035, .42), MUSO = posa([30.2, -.72, 15.2], .20, .43, .66), CODA = posa([-23, 2.0, -12.5], .09, .15, 1.24);
const incerniera = (p, rol, bec, imb, giu = [0, 0, 0]) => { const q = posa([0, 0, 0], rol, bec, imb), w = V.add(V.add(CEN.o, CEN.R(p)), giu); return { R: q.R, o: V.sub(w, q.R(p)) }; }; // ali spezzate alla radice: girano attorno a p
const ALTA = incerniera([-1.72, -1.05, 0], -.72, -.15, .44, [-.15, .05, 0]), BASSA = incerniera([1.72, -1.05, 0], -.30, .06, .36, [.1, -.15, 0]);
const nel = (M, P, f) => M.con(P.o, P.R, 1, f), aTerra = (M, x, z, rot, f, y = 0) => M.con([x, y, z], rot, 1, f);

// ------------------------------------------------------------------ colori
const BIANCO = [.235, .215, .180], BLU = [.036, .060, .082], VERDINO = [.105, .104, .056], GRIGIO = [.12, .115, .105], SALE = [.62, .59, .52], FANGO = [.20, .15, .105], GIALLO = [.215, .135, .045];
const alluminio = (M, k = 1, sporco = 0) => M.mat(V.mix([.235 * k, .232 * k, .222 * k], [.115, .092, .070], sporco), .46 + .3 * sporco, .80 * (1 - sporco), -.1, TIPO.FERRO), orditura = (M, k = 1) => M.mat(V.per(VERDINO, k), .7, 0, 0, TIPO.GOMMA), rivesti = M => M.mat([.19, .165, .125], .85, 0, 0, TIPO.GOMMA), scuro = M => M.mat([.075, .072, .066], .85, 0, 0, TIPO.GOMMA);
/** Vernice vecchia: d = distanza dallo strappo (vicino si scrosta), sporco 0..1. Sull'alluminio la ruggine quasi non c'è */
const vernice = (M, col, q, d = 9, sporco = 0) => M.vernice(V.mix(V.per(col, q), [.135, .112, .085], lim(.5 * sm(.45, 0, d) + sporco, 0, .85)), -.10 + .34 * sm(.35, 0, d), .58), unto = (f, v) => .62 * sm(.05, .75, rum(f * .42 + 3, v * .8)) + .22 * sm(.2, .6, rum(f * 2.6, v * .35 + 5));
const terra = (M, k = 0, q = 1) => M.mat(V.per(V.mix(SALE, FANGO, k), q), .97, 0, 0, TIPO.GOMMA);

/** Come telo() della nave, ma con lo spessore delle lamiere d'alluminio */
const telo = (M, f, us, vs, buco, op) => teloN(M, f, us, vs, buco, { fine: 2, bordo: () => alluminio(M, .55, .25), ...op });

// ------------------------------------------------------------------ superfici: fusoliera con la carenatura sotto le ali, muso e coda affusolati
const pancia = (f, v) => .30 * sm(4.6, 2.8, Math.abs(f)) * sm(3.8, 4.8, Math.abs(v)) * sm(8.45, 7.45, Math.abs(v));
const SC = (f, v, k = 0) => { const a = v / RF, r = RF + k + pancia(f, v); return [Math.sin(a) * r, Math.cos(a) * r, f]; };
const SM = (f, v, k = 0) => { const t = lim(-f / 5.8, 0, 1), a = v / RF, r = RF * Math.pow(1 - Math.pow(1 - t, 2.2), .60) + k; return [Math.sin(a) * r, Math.cos(a) * r - .62 * Math.pow(1 - t, 1.8), f]; };
const SK = (f, v, k = 0) => { const t = lim((1.6 - f) / 8, 0, 1), a = v / RF, r0 = mix(RF, .36, Math.pow(t, 1.45)), r = r0 + k; return [Math.sin(a) * r, Math.cos(a) * r + (RF - r0) * .86, f]; };
const strappo = (v, s) => .5 + .9 * rum(v * .75 + s, s) + .5 * rum(v * 2.1, s + 4), bocche = (f0, f1, k = .5) => (f, v) => Math.min(f1 - f - k * strappo(v, 3), f - f0 - k * strappo(v, 8)), bozza = (f, v) => .03 * rum(f * .8, v * .9);

/** Nastro lungo P(i, j) con i = 0..n e j = 0, 1, interrotto dove ok(i) è falso: giunti, righe, tratti delle lettere */
function nastro(M, P, n, ok, gira) { for (let i = 0; i < n; i++) { if (!ok(i)) continue; let k = i; while (k < n && ok(k + 1)) k++; const o = i; if (k > o) M.griglia((a, j) => P(o + a, j), k - o, 1, { gira }); i = k; } }
/** Giunti fra i pannelli, solo dove la pelle c'è: Fs = quote degli anelli, Vs = righe della pelle, lunghi = [v, f0, f1] dei giunti per il lungo */
function giunti(M, S, Fs, Vs, lunghi, buchi) {
  const ok = (f, v) => buchi.every(b => b(f, v) > .62); scuro(M);
  for (const f of Fs) nastro(M, (i, j) => S(f + j * .03, Vs[i], bozza(f, Vs[i]) + .008), Vs.length - 1, i => ok(f, Vs[i]), true);
  for (const [v, a, b] of lunghi) { const u = passi(a, b, .9); nastro(M, (i, j) => S(u[i], v + j * .03, bozza(u[i], v) + .008), u.length - 1, i => ok(u[i], v)); }
}
/** Centina: anello a L sotto la pelle, da v0 a v1; storta(t) la piega lungo la fusoliera */
function centina(M, S, f, v0, v1, h = .13, storta) { const q = passi(v0, v1, .52), n = q.length - 1, g = i => storta ? storta(i / n) : 0; M.griglia((i, j) => S(f + g(i), q[i], j ? -h : -.03), n, 1); M.griglia((i, j) => S(f + g(i) + .07 * j, q[i], -h), n, 1); }
/** Corrente: listello lungo la fusoliera */
const corrente = (M, S, v, f0, f1, h = .08) => { const q = passi(f0, f1, 1.8); M.griglia((i, j) => S(q[i], v + .03 * j, j ? -h : -.02), q.length - 1, 1); };
/** Guscio di fusoliera fra v0 e v1, a pannelli lunghi circa pl, ognuno con la sua tinta; mat(q, f, v, d) */
function guscio(M, S, f0, f1, v0, v1, buchi, mat, r, op = {}) {
  const n = Math.max(1, Math.round((f1 - f0) / (op.pl || 3.6))), vs = passi(v0, v1, op.pv || .55);
  for (let k = 0; k < n; k++) { const a = mix(f0, f1, k / n), b = mix(f0, f1, (k + 1) / n), q = .88 + r() * .22; telo(M, (f, v) => S(f, v, bozza(f, v)), passi(a, b, op.pf || .9), vs, vicini(buchi, a, b, v0, v1), { sp: .04, dentro: op.dentro, tinta: (f, v, d) => mat(q, f, v, d), alza: (f, v, d) => d < .7 ? (.08 + .5 * rum(f * .9 + 2, v * .9)) * (d > 0 ? sm(.7, 0, d) : 1 - Math.max(d, -.5)) : 0 }); }
}
/** Fascia dei finestrini: fori veri fra una centina e l'altra, con la cornice; qualche vetro è rimasto */
function finestrini(M, S, lato, f0, f1, F, buchi, mat, r, dentro, cornici = true) {
  const us = [f0, ...F.flatMap(f => [f - .15, f + .15]), f1], vs = lato > 0 ? [2.2, 2.42, 2.82, 3.05] : [-3.05, -2.82, -2.42, -2.2], B = vicini(buchi, f0, f1, vs[0], vs[3]), vani = (f, v) => Math.max(Math.min(...F.map(x => Math.abs(f - x))) - .15, Math.abs(v * lato - 2.62) - .20);
  telo(M, S, us, vs, (f, v) => Math.min(+vani(f, v).toFixed(5), B ? B(f, v) : 9), { sp: .05, dentro, tinta: (f, v, d) => mat(1, f, v, B ? B(f, v) : 9) });
  if (cornici) for (const f of F) { if (B && B(f, lato * 2.62) < .3) continue; const P = (i, x, y, k) => { const a = (i + .5) / 8 * 6.28318, c = Math.cos(a), s = Math.sin(a); return S(f + Math.sign(c) * Math.abs(c) ** .7 * x, lato * 2.62 + Math.sign(s) * Math.abs(s) ** .7 * y, k); }; alluminio(M, .95); M.griglia((i, j) => j ? P(i, .115, .165, -.02) : P(i, .20, .25, .014), 8, 1, { chiusa: true, gira: true }); if (r() < .55) { M.mat([.030, .034, .036], .12, 0, 0, TIPO.GOMMA); M.poli(Array.from({ length: 8 }, (_, i) => P(i, .12, .17, -.018)), V.sub(S(f, lato * 2.62, 1), S(f, lato * 2.62))); } }
}
/** Scritta a vernice: P(x, y, j) porta dal rigo (metri) alla superficie, ok(x, y) dice dove la lamiera c'è ancora */
const SEGNI = { ...LETTERE, L: [[0, 1, 0, 0], [0, .05, .52, .05]], I: [[.28, 0, .28, 1]], R: [[0, 0, 0, 1], [0, .95, .5, .95], [.5, .97, .5, .5], [.5, .52, 0, .52], [.2, .5, .54, 0]], 1: [[.05, .78, .32, 1], [.32, 1, .32, 0]], 4: [[.42, 0, .42, 1], [.42, 1, 0, .33], [0, .33, .58, .33]], 7: [[0, .95, .56, .95], [.56, .95, .18, 0]] };
function scritta(M, testo, P, h, passo, col, ok = () => true) { let x = 0; for (const l of testo) { for (const [a, b, c, d] of SEGNI[l] || []) { const p = [x + a * h, b * h], q = [x + c * h, d * h], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / .45)), t = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], w = .115 * h, X = (i, j) => [mix(p[0], q[0], i / n) - t[1] * (j - .5) * w, mix(p[1], q[1], i / n) + t[0] * (j - .5) * w]; vernice(M, col, .9 + .2 * Math.sin(x * 3)); nastro(M, (i, j) => P(...X(i, j)), n, i => ok(...X(i, .5))); } x += passo; } }

// ------------------------------------------------------------------ poltrone: tre posti, sedile e schienale in un solo profilo, coprischienale chiaro
function terna(M, r, col = [.075, .080, .085], n = 3) {
  for (let k = 0; k < n; k++) { const x = k * .47, i = .04 + r() * .16; if (r() < .06) continue; M.stoffa(V.per(col, .75 + r() * .6)); trave(M, [[x + .015, 0, 0], [x + .455, 0, 0]], [0, 1, 0], [[.34, -.05], [.34, .45], [.47, .47], [.45, .09], [1.10, -.10 - i], [1.13, -.20 - i]]);
    if (r() < .8) { M.stoffa([.20, .175, .135]); const a = -.022 - i * .62, b = -.085 - i; M.poli([[x + .06, .86, a + .015], [x + .41, .86, a + .015], [x + .41, 1.12, b], [x + .06, 1.12, b]], [0, .15, 1]); } }
  alluminio(M, .7); for (let k = 0; k <= n; k++) { const x = k * .47 - .005; M.poli([[x, .56, -.04], [x, .56, .36], [x, .64, .36], [x, .64, -.08]], [1, 0, 0]); } for (const x of [.25, n * .47 - .25]) M.poli([[x, 0, .02], [x, 0, .40], [x, .36, .34], [x, .36, .06]], [1, 0, 0]);
}
/** Brandello di coibente o di rivestimento che pende da p: u = verso della larghezza */
function brandello(M, p, u, larg, lung, col, s) { M.stoffa(col); M.griglia((i, j) => { const t = j / 3, w = (i / 2 - .5) * larg * (1 - .35 * t * Math.abs(rum(s, 3))); return V.add(V.add(p, u, w), [.10 * Math.sin(t * 3 + s) * t, -lung * t * (1 + .3 * rum(i * .7 + s, 2)), .12 * rum(i * .9 + s, t * 2)]); }, 2, 3); }
/** Cavo elettrico o tubo che pende, a tratti */
const cavetto = (M, pt, r = .03, col = [.05, .05, .055]) => { M.mat(col, .7, 0, 0, TIPO.GOMMA); M.tubo(morbida(pt, 3), r, 3, { aperto: true }); };

// ------------------------------------------------------------------ tronco centrale: davanti all'ala il fianco destro e il tetto non ci sono più
const F0 = -6.4, F1 = 10.6, nudo = frana(sagoma([[3.5, -4.1], [2.9, -3.2], [3.4, -2.2], [2.5, -1.4], [3.1, -.5], [2.6, .3], [3.8, .9], [5.0, .6], [6.2, 1.5], [7.6, 1.0], [8.8, 1.9], [12, 1.6], [12, -4.2], [9.6, -4.0], [8.7, -3.5], [7.3, -4.3], [5.6, -3.8], [4.6, -4.4]]), .22), nudoGiu = Object.assign((f, v) => nudo(f, v - GIRO), { box: [2, 12, GIRO - 4.6, GIRO + 2] });
/** Il tratto già smontato: pannelli tolti lungo i giunti, tagli dritti. Sopra e a destra c'era già lo squarcio */
const smonta = Object.assign((f, v) => Math.max(Math.abs(f - 6.45) - 2.25, Math.abs(v - 4.6) - 3.25), { box: [4.2, 8.7, 1.35, 7.85] });
function troncone(M, r) {
  const bo = bocche(F0, F1), falla = frana(sagoma([[-4.6, .3], [-3.4, .1], [-2.6, .8], [-3.5, 1.7], [-4.9, 1.4]]), .14), uscita = Object.assign((f, v) => Math.max(Math.abs(f + .15) - .28, Math.abs(v + 2.62) - .50), { box: [-.5, .2, -3.2, -2.1] }), buchi = [bo, nudo, falla, uscita, smonta], dentro = () => rivesti(M), verde = () => orditura(M, .55);
  nel(M, CEN, () => {
    guscio(M, SC, F0, F1, -2.2, 2.2, buchi, (q, f, v, d) => vernice(M, BIANCO, q, d, .16 * sm(1.0, 2.2, Math.abs(v)) + unto(f, v)), r, { dentro });
    guscio(M, SC, F0, F1, 3.05, 9.2, [bo, nudoGiu, smonta], (q, f, v, d) => alluminio(M, q * (.86 + .16 * Math.sin(v * 2.1 + f)), .4 * sm(.5, 0, d) + unto(f, v + 9)), r, { dentro: verde, pv: .68 });
    const F = passi(-5.55, 9.75, .9), blu = (q, f, v, d) => vernice(M, BLU, q, d, .5 * unto(f, v)); finestrini(M, SC, -1, F0, F1, F, buchi, blu, r, dentro); finestrini(M, SC, 1, F0, F1, F, [bo, smonta], blu, r, dentro, false);
    giunti(M, SC, [-2.8, .6], passi(-2.2, 2.2, .55), [[-1.1, -6, 2], [1.1, -6, 10]], buchi); giunti(M, SC, [-4.6, -2.8, .6, 2.5], passi(3.05, 9.2, .68), [[GIRO - 4.45, -6.2, 3]], [bo, nudoGiu, smonta]);
    scritta(M, 'LINEE AEREE', (x, y) => SC(-5.9 + x, -1.18 - .78 + y, .022), .78, .80, BLU, (x, y) => buchi.every(b => b(-5.9 + x, -1.96 + y) > .12));
    // centine (le ultime spezzate e storte) e correnti
    for (let k = 0; k < 19; k++) { const f = -6 + k * .9; if (k > 3 && k < 9) continue; orditura(M, .8 + r() * .5); const c = (a, b, s) => centina(M, SC, f, a, b, .15, s); if (k > 10 && k < 17) { alluminio(M, 1.35 + r() * .3, .15); centina(M, SC, f, k === 16 ? -4.2 : -4.4, k === 16 ? 7.9 : 7.85, .26, k === 13 ? t => .18 * Math.sin(t * 3.1) : null); continue; } if (k === 18) { c(-4.4, -2.6, t => .5 * t * t); c(1.9, 8, t => -.3 * (1 - t) ** 4); } else if (k === 16) { c(-4.2, -1.2, t => .6 * t ** 3); c(-.2, 3.4, t => -.5 * (1 - t) ** 3); } else if (k === 17) c(-4.3, 8.0); else c(k > 9 ? -4.4 : -3.4, 3.4, k === 13 ? t => .25 * Math.sin(t * 3.1) : null); }
    for (const [v, a, b] of [[-3.05, 2.4, 9.9], [-2.2, 2.2, 8.6], [-1.65, 1.8, 9.7], [-1.1, 2.0, 7.4], [-.55, 2.3, 9.8], [0, 2.1, 8.4], [.55, 2.6, 9.7], [1.1, 4.6, 7.9], [-3.75, 3.2, 9.3]]) { orditura(M, 1.1); corrente(M, SC, v, a, b); }
    for (const v of [1.65, 2.35, 3.05, 3.9, 4.75, 5.6, 6.45, 7.3]) { alluminio(M, 1.4, .15); corrente(M, SC, v, 4.1, 8.8, .13); }
    // pavimento con le travi sotto
    telo(M, (x, f) => [x, -.58 + .04 * rum(x * 2, f), f], passi(-1.84, 1.84, .92), passi(F0 + .3, F1 - .2, 1.55), frana(sagoma([[-.4, 10.6], [.3, 9.3], [1.2, 9.6], [2.2, 8.7], [2.2, 11.2], [-.4, 11.2]]), .15), { gira: true, sp: .06, orlo: true, dentro: () => alluminio(M, .5), tinta: () => M.stoffa([.10, .105, .115]) });
    for (let f = 3; f < 10.6; f += .9) { orditura(M, .9); trave(M, [[-1.80, -.72, f], [1.80, -.72, f]], [0, 1, 0], tavola(.07, .02), { aperto: true }); } alluminio(M, .8); for (const f of [4.8, 6.6, 8.4]) for (const x of [-1.0, 1.0]) trave(M, [[x, -.75, f], [x * .8, -1.8, f]], [0, 0, 1], tavola(.04, .03), { aperto: true });
    for (let k = 0; k < 18; k++) for (const l of [1, -1]) { const f = -5.7 + k * .88; if ((k > 1 && k < 9) || (k > 10 && k < 17) || (k === 17 && l > 0) || (k === 13 && l < 0) || (k === 15 && l > 0)) continue; M.con([l > 0 ? .30 : -1.71, -.55, f], ruota(k === 16 ? -.3 : 0, (r() - .5) * .10, k === 14 && l < 0 ? .12 : 0), 1, () => terna(M, r)); }
    // cappelliere: a posto dietro, a sinistra corre lungo le centine; una si è staccata
    const cap = (l, a, b, giu = 0) => { M.mat([.19, .17, .135], .7, 0, 0, TIPO.GOMMA); trave(M, [[l * 1.28, 1.02, a], [l * 1.28 - giu * .3 * l, 1.02 - giu, b]], [0, 1, 0], l > 0 ? [[-.16, -.30], [-.16, .40], [.24, .30], [.24, -.12]] : [[-.16, -.40], [-.16, .30], [.24, .12], [.24, -.30]]); for (let f = a + .5; f < b - .2; f += 1.1) { M.mat([.12, .11, .09], .7, 0, 0, TIPO.GOMMA); M.poli([[l * .875, .90, f], [l * .875, .90, f + .03], [l * .975, 1.24, f + .03], [l * .975, 1.24, f]], [-l, .2, 0]); } };
    cap(1, -6.0, 2.6); cap(-1, -6.0, 1.9); cap(1, 2.6, 4.2, .5);
    // coibente e cavi che pendono
    for (const [f, v, w, l, s] of [[3.0, -1.2, .7, .9, 1], [3.9, .6, .6, 1.1, 2], [6.6, 1.3, .8, .8, 3], [9.9, 1.9, .5, 1.2, 4], [8.4, -3.5, .7, .6, 5], [5.7, -3.9, .6, .5, 6], [-6.1, -1.6, .8, .9, 7], [-6.2, .9, .6, 1.2, 8]]) brandello(M, SC(f, v, -.12), [0, 0, 1], w, l, s % 2 ? [.20, .155, .095] : [.17, .155, .13], s);
    for (const [a, b, c] of [[[-1.0, 1.55, 2.6], [-.9, .4, 4.3], [-1.3, 1.25, 5.8]], [[.2, 1.8, 6.9], [.5, .9, 8.3], [.4, -.2, 9.4]], [[1.2, 1.4, 9.2], [1.0, .5, 10.4], [1.1, -.9, 10.9]], [[-.6, -.75, 9.8], [-.4, -1.3, 10.8], [-.8, -1.7, 11.3]], [[.5, -.7, 9.9], [.7, -1.1, 11.2], [.3, -1.75, 11.5]]]) cavetto(M, [a, b, c]);
  });
}

// ------------------------------------------------------------------ ali: s = metri dal fianco della fusoliera, x = 0 bordo d'attacco .. 1 bordo d'uscita
const SA = 16.4, LE = s => 3.2 - .515 * s, TE = s => s < 4.8 ? -2.8 - .10 * s : -3.28 - (s - 4.8) * .29, corda = s => LE(s) - TE(s), yAla = s => -1.05 + .02 * s + .0026 * s * s;
const semi = x => 3.625 * (.2969 * Math.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x ** 3 - .1015 * x ** 4);
/** Punto dell'ala: lato +1 sinistra, -1 destra; faccia +1 sopra, -1 sotto; k = in fuori */
const PA = (lato, s, x, faccia, k = 0) => { const c = corda(s), t = semi(x) * c * 2 * mix(.13, .10, s / SA); return [lato * (1.72 + s), yAla(s) + faccia * (t * (faccia > 0 ? 1.1 : .85) + k) + .03 * c * Math.sin(Math.PI * x), LE(s) - x * c]; };
/** Cassone alare dal bordo d'attacco al longherone posteriore, con i buchi (in metri: [s, x * corda]) e l'orditura che si vede dentro */
function ala(M, lato, s0, s1, buchiSu, buchiGiu, mat, cent = [], ps = 1.3) {
  const X = [0, .012, .05, .14, .30, .52, .74], S = passi(s0, s1, ps);
  for (const faccia of [1, -1]) { const B = vicini(faccia > 0 ? buchiSu : buchiGiu, s0, s1, 0, 6); telo(M, (s, x) => PA(lato, s, x, faccia, .02 * rum(s * .9, x * 5 + faccia)), S, X, B && ((s, x) => B(s, x * corda(s))), { gira: faccia * lato < 0, sp: .025, dentro: () => orditura(M, .7), tinta: (s, x, d) => mat(faccia, s, x, d), alza: B && ((s, x, d) => x > .06 && d < .4 ? (.05 + .25 * rum(s * 1.3, x * 4)) * (d > 0 ? sm(.4, 0, d) : 1) : 0) }); }
  orditura(M, .9); for (const x of [.15, .74]) M.griglia((i, j) => PA(lato, S[i], x, j ? 1 : -1, -.02), S.length - 1, 1, { gira: (x < .5) === (lato > 0) });
  for (const s of cent) M.griglia((i, j) => PA(lato, s, [.15, .3, .5, .74][i], j ? 1 : -1, -.03), 3, 1);
  M.poli([0, .05, .14, .3, .52, .74].map(x => PA(lato, s1, x, 1)).concat([.74, .52, .3, .14, .05].map(x => PA(lato, s1, x, -1))), [lato, 0, 0]);
}
/** Superficie mobile (ipersostentatore, alettone): fra s0 e s1, da x0 a 1, ruotata di g attorno alla cerniera e scostata di d */
function mobile(M, lato, s0, s1, x0, g, d, mat, sghembo = 0) { for (const faccia of [1, -1]) { M.griglia((i, j) => { const s = mix(s0, s1, i / 3), x = mix(x0, 1, [0, .25, 1][j]), c = PA(lato, s, x0, 1), e = PA(lato, s, x, faccia), h = (PA(lato, s, x0, 1)[1] + PA(lato, s, x0, -1)[1]) / 2, a = g + sghembo * i / 3, z = e[2] - c[2], y = e[1] - h; mat(faccia); return [c[0], h + d[1] + y * Math.cos(a) + z * Math.sin(a), c[2] + d[2] + z * Math.cos(a) - y * Math.sin(a)]; }, 3, 2, { gira: faccia * lato < 0 }); } }
const pelleAla = (M, s, x, faccia, d) => { const u = unto(s * .8, x * 6); if (s > 14.4) vernice(M, BLU, 1, d, .4 * u); else if (x < .06) alluminio(M, 1.05); else if (faccia > 0) alluminio(M, .82 + .25 * rum(s * .8, x * 4), .2 * sm(.3, 0, d) + u); else vernice(M, BIANCO, .90 + .2 * rum(s * .7 + 5, x * 3), d, .16 * sm(.45, .74, x) + u); };
function alaAlta(M) {
  nel(M, ALTA, () => {
    const radice = Object.assign((s, c) => s - .35 * strappo(c * 1.7, 5) - .1, { box: [-1, 1, -1, 9] }), giu = [radice, frana(sagoma([[6.4, 1.0], [9.0, .9], [9.1, 2.4], [6.5, 2.7]]), .08), frana(foro(2.4, 3.6, .5, .4, 4), .08)], su = [radice, frana(sagoma([[7.1, 1.1], [8.7, 1.1], [8.5, 2.1], [7.0, 2.1]]), .1)], m = f => pelleAla(M, 5, .5, f, 9);
    ala(M, -1, 0, SA, su, giu, (faccia, s, x, d) => pelleAla(M, s, x, faccia, d), [.5, 1.2, 6.0, 6.65, 7.3, 7.95, 8.6, 9.25]);
    mobile(M, -1, .5, 4.5, .76, .75, [0, -.25, -.25], m, .15); mobile(M, -1, 5.3, 9.6, .76, .50, [0, -.12, -.15], m, -.35); mobile(M, -1, 10.2, 14.2, .76, -.10, [0, 0, 0], m); mobile(M, -1, 14.25, SA, .74, 0, [0, 0, 0], () => vernice(M, BLU, 1));
    // aletta in punta, blu con una fascia bianca
    const P = (x, f) => PA(-1, SA, x, f), A = { a: V.mix(P(0, 1), P(0, -1), .5), u: P(1, 1) }, B = { a: V.add(A.a, [-.62, 1.95, -1.35]), u: V.add(A.u, [-.62, 1.95, -.45]) }; pinna(M, A, B, V.n([-1, -.32, 0]), .10, [[0, .55, () => vernice(M, BLU, 1)], [.55, .72, () => vernice(M, BIANCO, .95)], [.72, 1, () => vernice(M, BLU, .95)]], .1);
    // sigla sotto l'ala, giunti e portelli ovali dei serbatoi
    const G = (s, c, k = .018) => PA(-1, s, c / corda(s), -1, k), libero = s => giu.every(b => b(s, 1.2) > .3); scritta(M, 'SL 147', (x, y) => G(14.1 - x, 1.72 - y), 1.12, .80, BLU);
    scuro(M); for (const s of [1.9, 5.7, 9.8, 12.1]) { const c = passi(.10, .73, .09); nastro(M, (i, j) => PA(-1, s + j * .035, c[i], -1, .010), c.length - 1, i => giu.every(b => b(s, c[i] * corda(s)) > .1)); } for (const x of [.17, .72]) { const s = passi(.6, 14.2, .8); nastro(M, (i, j) => PA(-1, s[i], x + j * .035 / corda(s[i]), -1, .012), s.length - 1, i => giu.every(b => b(s[i], x * corda(s[i])) > .1), true); }
    for (const s of [1.1, 2.6, 3.6, 4.9, 9.35]) if (libero(s)) M.griglia((i, j) => { const a = i / 10 * 6.28318; return G(s + Math.cos(a) * (.17 + .025 * j), 1.35 + .05 * (5 - s) + Math.sin(a) * (.30 + .025 * j), .012); }, 10, 1, { chiusa: true, gira: true });
    // carenature dei binari degli ipersostentatori
    for (const s of [2.4, 6.1, 9.3]) { const c = PA(-1, s, .60, -1); vernice(M, BIANCO, .9, 9, .1); M.tornio([[.0003, -1.5], [.13, -1.0], [.19, -.2], [.16, .7], [.0003, 1.3]], 7, V.add(c, [0, -.10, -.35]), V.n([0, .12, 1])); }
    // longheroni e tubi spezzati alla radice
    for (const [x, h] of [[.15, .32], [.74, .26]]) { orditura(M, 1); const c = PA(-1, .3, x, 1), b = PA(-1, .3, x, -1), m2 = V.mix(c, b, .5); trave(M, morbida([m2, V.add(m2, [.35, -.05, .02]), V.add(m2, [.62, .28, .10]), V.add(m2, [.70, .62, .05])], 2), [0, 1, 0], tavola(h * .6, .03)); }
    for (const [z, a, b] of [[2.2, .5, -.7], [1.1, .7, -.5], [-.8, .6, -.9], [-1.6, .4, -.6]]) cavetto(M, [[-2.2, -1.0, z], [-1.7, -.95, z + .1], [-1.3, -1.0 + b * .5, z + .15], [-1.35 + a * .2, -1.05 + b, z]], .035, z > 0 ? [.42, .40, .36] : [.05, .05, .055]);
  });
}
function alaBassa(M) { // la punta dell'ala sinistra rispunta dal sale più in là
  nel(M, BASSA, () => { ala(M, 1, 0, 6.5, [frana(foro(2.2, 2.4, .7, .5, 1), .1)], [], (faccia, s, x, d) => pelleAla(M, s, x, faccia, d), [1.6, 2.4, 3], 2); mobile(M, 1, .5, 4.5, .76, .25, [0, .05, -.1], f => pelleAla(M, 5, .5, f, 9)); });
  nel(M, posa([31, -3.4, -11.5], -1.15, .25, .2), () => M.con([-11.8, 0, 3], null, 1, () => ala(M, 1, 10.4, SA, [], [], (faccia, s, x, d) => pelleAla(M, s, x, faccia, d), [], 2)));
}

// ------------------------------------------------------------------ gondola del motore: guscio, labbro lucido, niente dentro; il cofano è aperto e pendono staffe e tubi tagliati
const SG = 4.55, GON = [-(1.72 + SG), yAla(SG) - 1.62, 3.2];
function gondola(M) {
  nel(M, ALTA, () => { M.con(GON, ruota(.05, -.03, 0), 1, () => {
    const pro = [[.90, -1.95], [1.06, -1.3], [1.17, -.3], [1.18, .7], [1.14, 1.35], [1.09, 1.64], [1.02, 1.80], [.94, 1.76], [.89, 1.50], [.94, .5], [.97, -.8], [.86, -1.93]], n = 20;
    const G = (i, j) => { const a = i / n * 6.28318, [q, z] = pro[j]; return [Math.cos(a) * q, Math.sin(a) * q, z]; };
    // lamiera: manca lo spicchio dove si apriva il cofano
    const vs = passi(0, 6.28318, .3142), zs = pro.slice(0, 5).map(p => p[1]), q = z => { let k = 1; while (k < 4 && zs[k] < z) k++; return mix(pro[k - 1][0], pro[k][0], (z - zs[k - 1]) / (zs[k] - zs[k - 1])); }, apre = frana(sagoma([[-1.7, 3.55], [.95, 3.5], [1.0, 4.75], [-1.75, 4.8]]), .05);
    telo(M, (z, a) => [Math.cos(a) * q(z), Math.sin(a) * q(z), z], [zs[0], zs[1], -.8, zs[2], .2, zs[3], zs[4]], vs, vicini([apre], -2, 1.4, 0, 6.29, .3), { gira: true, sp: .05, dentro: () => M.mat([.13, .13, .125], .6, .3, .1, TIPO.FERRO), tinta: (z, a, d) => z > .1 && z < .8 ? vernice(M, BLU, 1, d) : vernice(M, BIANCO, .92 + .10 * Math.sin(a * 3), d, .7 * sm(-1.1, -1.95, z) + unto(z, a * 2)) });
    M.mat([.27, .26, .24], .36, 1, -.1, TIPO.FERRO); M.griglia((i, j) => G(i, j + 4), n, 4, { chiusa: true }); M.mat([.10, .10, .10], .7, .3, .1, TIPO.FERRO); M.griglia((i, j) => G(i, j + 8), n, 1, { chiusa: true }); scuro(M); M.griglia((i, j) => { const a = i / n * 6.28318; return [Math.cos(a) * 1.146, Math.sin(a) * 1.146, 1.32 + .03 * j]; }, n, 1, { chiusa: true });
    for (const z of [-1.1, -.2, .75]) { orditura(M, .9); M.griglia((i, j) => { const a = i / n * 6.28318, k = .95 - .13 * j; return [Math.cos(a) * k, Math.sin(a) * k, z]; }, n, 1, { chiusa: true }); }
    // cofano aperto, appeso alla cerniera
    M.con([-1.02, -.52, -.35], ruota(0, 0, -1.05), 1, () => { telo(M, (z, a) => [-Math.sin(a) * .9, -(1 - Math.cos(a)) * 1.1 - a * .55, z], passi(-1.3, 1.3, .65), passi(0, 1.15, .23), null, { sp: .05, orlo: true, gira: true, dentro: () => orditura(M, .7), tinta: z => z > .45 && z < 1.1 ? vernice(M, BLU, .95) : vernice(M, BIANCO, .9) }); });
    // staffe del motore e tubi tagliati
    alluminio(M, .7); for (const z of [.9, -.9]) trave(M, [[0, .95, z], [0, .55, z]], [0, 0, 1], tavola(.16, .05)); for (const [x, z, l] of [[.35, .5, .5], [-.3, .1, .8], [.15, -.5, .6], [-.45, -.8, .45], [.5, -.2, .9]]) cavetto(M, [[x, .82, z], [x * .8, .82 - l * .5, z + .1], [x * .9 + .1, .82 - l, z - .05]], .035, x > 0 ? [.40, .24, .10] : [.05, .05, .055]);
  });
    // pilone fra ala e gondola
    vernice(M, BIANCO, .85, 9, .1); const a = [GON[0], yAla(SG) - .42]; for (const l of [1, -1]) M.griglia((i, j) => { const t = i / 4, z = mix(4.4, -.6, t), su = mix(-1.0, .30, sm(0, .55, t)), gi = -1.35 + .45 * sm(.75, 1, t); return [a[0] + l * .17 * Math.sin(Math.PI * lim(.08 + t * .84, 0, 1)), a[1] + mix(gi, su, j / 2), z]; }, 4, 2, { gira: l > 0 });
  });
}

// ------------------------------------------------------------------ muso: cabina di pilotaggio, porta divelta con lo scivolo, punta nel sale
const PORTA = -6.35;
function muso(M, r) {
  const f0 = -8.8, bo = (f, v) => f - f0 - .5 * strappo(v, 8), porta = (f, v) => Math.max(Math.abs(f - PORTA) - .46, Math.abs(v + 2.95) - 1.0), pP = Object.assign(porta, { box: [-6.9, -5.8, -4, -1.9] }), pG = Object.assign((f, v) => porta(f, v - GIRO), { box: [-6.9, -5.8, 8.3, 10.4] }), dentro = () => rivesti(M), RAD = -1.25, naso = f => f > RAD - .02, op = { pl: 2.5, pf: .625, dentro };
  const pelle = c => (q, f, v, d) => vernice(M, naso(f) ? GRIGIO : c, naso(f) ? 1 : q, d, .7 * unto(f, v)), A = [f0, RAD], Bz = [RAD, -.05];
  nel(M, MUSO, () => {
    for (const [a, b] of [A, Bz]) { guscio(M, SM, a, b, -2.2, 2.2, [bo, pP], pelle(BIANCO), r, op); guscio(M, SM, a, b, 3.05, 9.2, [bo, pG], (q, f, v, d) => naso(f) ? vernice(M, GRIGIO, 1, d) : alluminio(M, q, .3 * sm(.4, 0, d) + unto(f, v)), r, { ...op, pv: .68, dentro: () => orditura(M, .6) }); }
    const F = [-8.1, -7.25, -5.4, -4.55], fb = -4.1; for (const l of [1, -1]) { finestrini(M, SM, l, f0, fb, l > 0 ? [-8.1, -7.25, -6.35, -5.4, -4.55] : F, [bo, pP], pelle(BLU), r, dentro, l < 0); const [a, b] = l > 0 ? [2.2, 3.05] : [-3.05, -2.2]; guscio(M, SM, fb, RAD, a, b, [], pelle(BLU), r, op); guscio(M, SM, RAD, -.05, a, b, [], pelle(BLU), r, op); }
    giunti(M, SM, [-6.95, -5.75, -3.75, RAD], passi(-2.2, 2.2, .55), [[-1.1, -8.4, -3.4], [1.1, -8.4, -3.4]], [bo, pP]); giunti(M, SM, [-6.3, -3.75, RAD], passi(3.05, 9.2, .68), [], [bo, pG]);
    // vetri della cabina: tre per lato, cornice in rilievo; due sono sfondati
    for (const l of [1, -1]) for (const [k, C] of [[[-1.72, .10], [-1.86, .98], [-2.72, .92], [-2.62, .08]], [[-1.92, 1.10], [-2.30, 1.86], [-3.02, 1.72], [-2.76, 1.02]], [[-2.42, 1.98], [-3.0, 2.46], [-3.42, 2.34], [-3.12, 1.84]]].entries()) {
      const c = C.reduce((a, b) => [a[0] + b[0] / 4, a[1] + b[1] / 4], [0, 0]), O = C.flatMap((p, i) => [0, .34, .67].map(t => { const q = C[(i + 1) % 4]; return [mix(p[0], q[0], t), mix(p[1], q[1], t)]; })), Q = (i, g, h) => { const p = O[i % 12]; return SM(mix(c[0], p[0], g), l * mix(c[1], p[1], g), h); }, n = V.sub(SM(c[0], l * c[1], 1), SM(c[0], l * c[1]));
      M.mat([.10, .10, .098], .55, .2, 0, TIPO.GOMMA); M.griglia((i, j) => Q(i, [1.13, 1.09, 1.0, .97][j], [-.01, .045, .045, .008][j]), 12, 3, { chiusa: true, gira: l > 0 }); const rotto = (k === 1 && l < 0) || (k === 0 && l > 0); if (rotto) M.mat([.006, .006, .006], .95, 0, 0, TIPO.GOMMA); else M.mat([.022, .032, .038], .06, 0, 0, TIPO.GOMMA); M.griglia((i, j) => Q(i, j ? .0 : .98, .014), 12, 1, { chiusa: true, gira: l > 0, normale: () => V.n(n) });
      if (rotto) for (const [i, a] of [[1, .5], [4, .35], [7, .55], [9, .4]]) { M.mat([.05, .065, .07], .10, 0, 0, TIPO.GOMMA); M.poli([Q(i, .98, .02), Q(i + 1, .98, .02), Q(i, a, .02)], n); } }
    // centine alla rottura, pavimento, coibente
    for (const [f, a, b] of [[-8.6, -2.4, 5.5], [-7.7, 0, GIRO]]) { orditura(M, 1); centina(M, SM, f, a, b, .15); } M.stoffa([.10, .105, .115]); M.griglia((i, j) => [mix(-1.8, 1.8, i / 3), -.58, mix(-8.7, -5.2, j / 3)], 3, 3, { gira: true });
    for (const [f, v, w, l, s] of [[-8.4, .6, .9, 1.0, 11], [-8.5, -1.3, .6, .8, 12], [-8.3, 2.2, .7, .9, 13]]) brandello(M, SM(f, v, -.1), [1, 0, 0], w, l, [.20, .155, .095], s);
    M.con([-1.75, -.55, -8.2], null, 1, () => terna(M, r, [.115, .055, .035], 2));
  });
  // scivolo d'emergenza sgonfio, dal gradino della porta al sale
  const W = p => V.add(MUSO.R(p), MUSO.o), a = W(SM(PORTA - .42, -3.86, -.12)), b = W(SM(PORTA + .42, -3.86, -.12)), giu = V.n([-.80, 0, .60]), L = V.sub(b, a); M.stoffa(GIALLO, .75);
  M.griglia((i, j) => { const t = i / 8, u = j / 6, q = V.add(V.mix(a, b, .5), L, (u - .5) * (1.05 + 1.1 * t)), d = .15 + t * 3.3 + .25 * rum(u * 3, t * 2), tubo = .16 * Math.max(Math.exp(-(((u - .1) / .1) ** 2)), Math.exp(-(((u - .9) / .1) ** 2))) * (.5 + .5 * Math.sin(t * 9 + u * 4) ** 2), y = q[1] * Math.pow(1 - sm(0, .5, t), 1.3); return [q[0] + giu[0] * d, Math.max(.03, y) + tubo + .05 + .07 * rum(u * 5, t * 6), q[2] + giu[2] * d]; }, 8, 6);
}

// ------------------------------------------------------------------ coda: deriva con tre fasce blu, timone mangiato, piani orizzontali
/** Pinna fra due corde: A, B = { a: attacco, u: uscita } in 3D, n = normale; fasce = [[t0, t1, materiale(lato)], ...] con pendenza k; la corda arriva fino a x1 */
function pinna(M, A, B, n, sp, fasce, k = 0, x1 = 1, tappo = true) {
  const X = [0, .015, .06, .18, .38, .62, .8, 1].map(x => Math.min(x, x1)).filter((x, i, a) => !i || x > a[i - 1]), P = (t, x, l, h = 0) => { const a = V.mix(A.a, B.a, t), u = V.mix(A.u, B.u, t), c = V.l(V.sub(a, u)); return V.add(V.mix(a, u, x), n, l * (semi(x) * c * sp * 2 + h)); };
  for (const [t0, t1, mat] of fasce) { const g = (t, x) => lim(t + (t > 0 && t < 1 ? k * (x - .5) : 0), 0, 1), m = Math.max(1, Math.round((t1 - t0) * 4)); for (const l of [1, -1]) { mat(l); M.griglia((i, j) => { const x = X[j], t = mix(g(t0, x), g(t1, x), i / m); return P(t, x, l); }, m, X.length - 1, { gira: l * V.p(V.x(V.sub(B.a, A.a), V.sub(A.u, A.a)), n) < 0 }); } }
  if (tappo) M.poli(X.map(x => P(1, x, 1)).concat([...X].reverse().slice(1, -1).map(x => P(1, x, -1))), V.sub(B.a, A.a)); return P;
}
/** Riga scura su una pinna alla frazione di corda x (cerniera) o alla quota t (giunto) */
const rigaPinna = (M, P, x, t0 = .02, t1 = .98) => { scuro(M); for (const l of [1, -1]) nastro(M, (i, j) => P(mix(t0, t1, i / 4), x + j * .015, l, .010), 4, () => true, l < 0); };
function coda(M, r) {
  const f1 = 5.6, bo = (f, v) => f1 - f - .55 * strappo(v, 3), dentro = () => rivesti(M), bia = q => () => vernice(M, BIANCO, q, 9, .06), blu = q => () => vernice(M, BLU, q), op = { pl: 3, dentro }, FB = 1.2;
  nel(M, CODA, () => {
    guscio(M, SK, -6.4, f1, -2.2, 2.2, [bo], (q, f, v, d) => vernice(M, BIANCO, q, d, .12 * sm(1, 2.2, Math.abs(v)) + unto(f + 20, v)), r, op); for (const l of [1, -1]) { const m = (q, f, v, d) => vernice(M, BLU, q, d, .5 * unto(f, v)); finestrini(M, SK, l, FB, f1, [2.1, 3.0, 3.9, 4.8], [bo], m, r, dentro, l < 0); guscio(M, SK, -6.4, FB, l > 0 ? 2.2 : -3.05, l > 0 ? 3.05 : -2.2, [], m, r, op); }
    guscio(M, SK, -6.4, f1, 3.05, 9.2, [bo, frana(foro(1.5, 7.6, .9, .6, 3), .12)], (q, f, v, d) => alluminio(M, q * (.9 + .12 * Math.sin(v * 2)), .3 * sm(.4, 0, d) + unto(f, v)), r, { pl: 3, pv: .68, dentro: () => orditura(M, .6) });
    giunti(M, SK, [-3.4, -.4, 2.6], passi(-2.2, 2.2, .55), [[-1.1, -6, 5], [1.1, -6, 5]], [bo]); giunti(M, SK, [-3.4, -.4, 2.6], passi(3.05, 9.2, .68), [], [bo]);
    // la deriva: il pezzo di dietro, in alto, è stato tagliato via dritto con il flessibile. È la pinna della Scheggia
    const DA = { a: [0, 1.75, .9], u: [0, 1.65, -4.0] }, DB = { a: [0, 9.0, -4.9], u: [0, 9.0, -6.55] }, TG = .52, XG = .40, tg = x => TG + .22 * (x - .5), Pd = pinna(M, DA, DB, [1, 0, 0], .115, [[0, .36, bia(1)], [.36, .47, blu(1)], [.47, TG, bia(.96)]], .22, 1, false); pinna(M, DA, DB, [1, 0, 0], .115, [[TG, .64, blu(1.05)], [.64, .70, bia(1.02)], [.70, .81, blu(.95)], [.81, 1, bia(.98)]], .22, XG);
    const XT = [XG, .55, .7, .85, 1], TT = passi(tg(XG), 1, .12); M.mat([.030, .028, .022], .9, 0, 0, TIPO.GOMMA); M.griglia((i, j) => Pd(tg(XT[i]) - .012, XT[i], j ? 1 : -1, -.02), 4, 1); M.griglia((i, j) => Pd(TT[i], XG - .012, j ? 1 : -1, -.02), TT.length - 1, 1, { gira: true });
    alluminio(M, 1.7); for (const l of [1, -1]) { M.tubo(XT.map(x => Pd(tg(x), x, l, .005)), .035, 4); M.tubo(TT.map(t => Pd(t, XG, l, .005)), .035, 4); } orditura(M, 1.2); for (const t of TT.slice(1, -1)) { const [p, q] = [1, -1].map(l => Pd(t, XG, l)); trave(M, [p, q], [0, 1, 0], tavola(.04, .10), { aperto: true }); } for (const x of XT.slice(1, -1)) { const [p, q] = [1, -1].map(l => Pd(tg(x), x, l)); trave(M, [p, q], [0, 0, 1], tavola(.04, .10), { aperto: true }); }
    // raccordo della deriva, giunti, timone: ne resta metà, sopra si vedono le centine
    pinna(M, { a: [0, 1.78, 3.6], u: [0, 1.7, .4] }, { a: [0, 3.1, .15], u: [0, 3.1, -.6] }, [1, 0, 0], .07, [[0, 1, bia(.97)]]); scuro(M); for (const l of [1, -1]) for (const t of [.18]) nastro(M, (i, j) => Pd(t + j * .004, .06 + i * .18, l, .012), 5, () => true, l > 0);
    pinna(M, { a: [0, 1.9, -4.05], u: [0, 1.75, -5.55] }, { a: [0, 5.3, -5.25], u: [0, 5.3, -6.5] }, V.n([1, 0, .12]), .10, [[0, .6, bia(.9)], [.6, 1, blu(.9)]], .1);
    // piani orizzontali: il sinistro intero, il destro spezzato e penzoloni
    rigaPinna(M, pinna(M, { a: [.75, 1.0, -2.1], u: [.55, 1.05, -5.0] }, { a: [6.4, 1.6, -5.4], u: [6.4, 1.6, -6.7] }, [0, 1, 0], .10, [[0, 1, bia(.95)]]), .70); pinna(M, { a: [-.75, 1.0, -2.1], u: [-.55, 1.05, -5.0] }, { a: [-3.0, 1.15, -3.45], u: [-3.0, 1.2, -5.7] }, [0, 1, 0], .10, [[0, 1, bia(.9)]]);
    M.con([-3.1, 1.1, -4.5], ruota(.1, .15, .95), 1, () => rigaPinna(M, pinna(M, { a: [-.05, 0, 1.0], u: [-.05, 0, -1.15] }, { a: [-3.4, 0, -.95], u: [-3.4, 0, -2.2] }, [0, 1, 0], .10, [[0, 1, bia(.93)]]), .70)); for (const z of [-3.9, -4.8]) cavetto(M, [[-2.9, 1.1, z], [-3.2, 1.0, z], [-3.3, .7, z - .1]], .04);
    M.mat([.03, .03, .03], .9, 0, 0, TIPO.GOMMA); M.tornio([[.0003, .15], [.24, .12], [.33, 0]], 10, SK(-6.42, 0, -.36), [0, 0, -1]); for (const [f, a, b] of [[5.0, -.8, 7.2], [4.35, 0, GIRO], [3.45, 0, GIRO]]) { orditura(M, .9); centina(M, SK, f, a, b, .15); }
    M.stoffa([.10, .105, .115]); M.griglia((i, j) => [mix(-1.8, 1.8, i / 3), -.58, mix(.6, 5.1, j / 3)], 3, 3, { gira: true }); for (const [x, z] of [[.3, 3.4], [-1.71, 3.6], [-1.71, 2.6]]) M.con([x, -.55, z], null, 1, () => terna(M, r)); for (const [f, v, w, l, s] of [[5.0, .4, .9, 1.1, 21], [4.7, -1.8, .7, .8, 22], [4.9, 2.4, .6, .9, 23]]) brandello(M, SK(f, v, -.1), [1, 0, 0], w, l, [.20, .155, .095], s);
  });
}

// ------------------------------------------------------------------ sale: solco scavato nella caduta, cordoli di crosta rotta, lastre sollevate
/** Lastra di crosta sollevata: sopra sale, sotto fango; d = raggio, inc = pendenza, az = verso */
function lastra(M, x, y, z, d, inc, az, r) {
  const n = 5 + (r() * 2 | 0), sp = .022 + r() * .028, A = ruota(inc, 0, 0), B = ruota(0, az, 0), N = v => B(A(v)), q = Array.from({ length: n }, (_, i) => { const a = (i + r() * .75) / n * 6.28318, k = d * (.62 + r() * .55); return [Math.cos(a) * k, 0, Math.sin(a) * k * .8]; }), T = (p, h) => V.add([x, y, z], N([p[0], h, p[2]]));
  terra(M, r() * .12, .92 + r() * .1); M.poli(q.map(p => T(p, sp)), N([0, 1, 0])); if (Math.abs(inc) > .3) { terra(M, .8); M.poli(q.map(p => T(p, -sp)), N([0, -1, 0])); } for (let i = 0; i < n; i++) { const a = q[i], b = q[(i + 1) % n]; terra(M, .15 + r() * .35); M.poli([T(a, sp), T(b, sp), T(b, -sp), T(a, -sp)], N([a[0] + b[0], 0, a[2] + b[2]])); }
}
/** Cordolo di crosta rotta: C = [[x, z, altezza, larghezza], ...], fuori = +1 o -1 lato verso cui le lastre scivolano, fitte = lastre al metro, dritte = quanto stanno in piedi */
function cordolo(M, C, r, fuori = 1, fitte = 1.5, dritte = .5) {
  const P = morbida(C.map(c => [c[0], c[2], c[1]]), 5), L = morbida(C.map(c => [c[3], 0, 0]), 5), K = [[-1, -.12], [-.60, .30], [-.28, .85], [.05, 1], [.36, .62], [.66, .25], [1, -.12]], n = P.length - 1, lato = i => { const t = V.n(V.sub(P[Math.min(n, i + 1)], P[Math.max(0, i - 1)])); return [t[2], 0, -t[0]]; };
  const Q = (i, j) => { const [k, h] = K[j], s = .72 + .55 * rum(i * 1.3 + 3, j * 1.9) + .35 * rum(i * 2.9, j * .8 + 5); return V.add([P[i][0], h < 0 ? -.07 : Math.max(-.02, P[i][1] * h * s), P[i][2]], lato(i), L[i][0] * k * (1 + .35 * rum(i * .9 + 4, j))); }; terra(M); M.griglia(Q, n, 6, { colore: (i, j) => V.per(V.mix(SALE, FANGO, lim(.05 + .60 * rum(i * .9 + 2, j * .9), 0, .6)), .95) });
  for (let i = 0; i < n; i++) { const m = V.l(V.sub(P[i + 1], P[i])) * fitte, a = lato(i), az = Math.atan2(a[0] * fuori, a[2] * fuori); for (let k = 0; k < m; k++) { if (r() > m - k) continue; const p = V.mix(P[i], P[i + 1], r()), d = (r() - .35) * fuori, h = p[1]; lastra(M, p[0] + a[0] * L[i][0] * d, h * (1 - Math.abs(d)) * .85, p[2] + a[2] * L[i][0] * d, .24 + r() * .30 + h * .45, dritte * (.35 + r() * 1.1) * (r() < .22 ? -1 : 1), az + (r() - .5) * 1.7, r); } }
}
/** Fango scoperto: striscia appena sopra il piano, rigata per il lungo, C = [[x, z, larghezza], ...] */
function fango(M, C) { const P = morbida(C.map(c => [c[0], c[2], c[1]]), 6), n = P.length - 1, U = [-1, -.80, -.52, -.2, .1, .46, .78, 1], righe = [.5, .16, .02, .13, -.04, .08, .18, .5]; terra(M, 1); M.griglia((i, j) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], t = V.n([b[0] - a[0], 0, b[2] - a[2]]), u = U[j]; return V.add([P[i][0], Math.abs(u) === 1 ? -.05 : .04 + .03 * rum(i * 1.1, j * 1.7), P[i][2]], [t[2], 0, -t[0]], P[i][1] * u * (1 + .20 * rum(i * .9, j * .8))); }, n, 7, { colore: (i, j) => V.per(V.mix(FANGO, SALE, lim(righe[j] + .20 * rum(i * .45 + 7, j * .6), 0, .7)), 1 + .12 * rum(i * .8, j + 3)) }); }
/** Cordoli di sale alzati dallo strisciare: [x, z, altezza, mezza larghezza] */
const CORDOLI = [
  [[-9.0, -41, .1, .6], [-5.4, -33.5, .42, 1.2], [-1.2, -23.8, .60, 1.4], [3.2, -14.8, .55, 1.4], [6.6, -8.2, .45, 1.2], [8.2, -5.4, .12, .8]],
  [[-4.6, -42, .1, .6], [-1.0, -34.4, .4, 1.1], [4.2, -24.6, .55, 1.4], [8.8, -15.8, .65, 1.5], [12.6, -9.6, .5, 1.3], [15.6, -5.6, .2, .8]],
  [[12.2, 3.2, .1, .5], [13.4, 5.2, .30, .8], [15.2, 9.2, .42, 1.1], [17.6, 11.2, .48, 1.2], [20.0, 10.4, .25, .9]],
  [[26.0, 16.4, .15, .7], [28.6, 17.4, .6, 1.2], [31.2, 17.8, .9, 1.3], [33.0, 15.8, .9, 1.4], [32.8, 13.0, .6, 1.2], [31.4, 10.8, .15, .8]],
  [[-32, -12.6, .1, .7], [-27, -10.6, .4, 1.1], [-22, -9.0, .45, 1.2], [-18, -7.6, .1, .8]],
  [[-38, -23.6, .1, .7], [-33.5, -21.8, .5, 1.2], [-27, -18, .5, 1.2], [-20.4, -14.6, .35, 1.0], [-17, -13, .1, .6]],
];
function sale(M, r) {
  fango(M, [[-7, -43, .7], [-3.2, -34, 1.6], [1.5, -24, 2.1], [6, -15, 2.3], [9.8, -7.5, 2.3], [12.5, -2, 2.2]]); cordolo(M, CORDOLI[0], r, -1); cordolo(M, CORDOLI[1], r, 1, 1.2);
  cordolo(M, CORDOLI[2], r, -1, 1.7);                    // davanti al tronco
  fango(M, [[20.5, 9.2, .5], [23.5, 10.2, 1.5], [27, 12.6, 1.9], [30.2, 15.4, 1.7]]); cordolo(M, CORDOLI[3], r, -1, 2.4, .9); // attorno al muso piantato
  fango(M, [[-39.5, -21.5, .5], [-36, -20.4, 1.4], [-30, -17, 2.0], [-23, -12.8, 2.0], [-18.4, -10.9, 1.0]]); cordolo(M, CORDOLI[4], r, -1, 1.7); cordolo(M, CORDOLI[5], r, 1, 1.2); // la coda ha girato su se stessa
  for (const s of [-.42, .42]) fango(M, [[7.9 + s * .7, 2.7 - s, .16], [6.2 + s * .5, 1.6 - s, .20], [4.2 + s * .2, .9 - s, .17], [2.1, .7 - s, .10]]); // strisce del carrello col motore, fino al mezzo
}

// ------------------------------------------------------------------ rottami sparsi e riparo degli smontatori
function carrello(M) { // gamba del carrello con le due ruote, strappata via
  alluminio(M, .75); M.tubo([[-.62, 0, 0], [.62, 0, 0]], .085, 7); M.tubo([[0, 0, 0], [0, .9, -.08], [0, 1.0, -.09]], .11, 8); M.mat([.62, .62, .60], .18, 1, -.2, TIPO.FERRO); M.tubo([[0, .95, -.08], [0, 1.35, -.12]], .075, 8); vernice(M, BIANCO, .8, 9, .3); M.tubo([[0, 1.3, -.12], [.03, 2.35, -.22]], .15, 8); trave(M, [[0, 1.45, -.12], [.5, 2.2, .35]], [0, 0, 1], tavola(.06, .04));
  for (const l of [1, -1]) { copertone(M, [l * .42, 0, 0], [1, 0, 0], .56, .26); vernice(M, BIANCO, .75, 9, .35); M.tornio([[.31, -.10], [.30, .06], [.16, .09], [.10, .16], [.0003, .17]], 11, [l * .42, 0, 0], [l, 0, 0]); }
}
/** Pezzo di pelle strappata, un po' arricciato: w x h, centro nell'origine */
function lamiera(M, w, h, mat, s, piega = .3) { const b = frana(sagoma([[-w / 2, -h / 2], [w * .1, -h * .42], [w / 2, -h / 2], [w * .43, h * .1], [w / 2, h * .46], [-w * .15, h / 2], [-w * .46, h * .4], [-w * .4, -h * .05]]), .12); telo(M, (u, v) => [u, piega * (.45 - u * u * .32) + .07 * rum(u + s, v), v], passi(-w / 2 - .1, w / 2 + .1, .8), passi(-h / 2 - .1, h / 2 + .1, .8), (u, v) => -b(u, v), { gira: true, sp: .03, fine: 2, dentro: () => orditura(M, .7), tinta: (u, v, d) => mat(d, u, v) }); }
function valigia(M, x, z, az, col, m = [.36, .11, .25], y, rot) { // valigia rigida posata di piatto: angoli tondi, cintura, manico
  aTerra(M, x, z, rot || ruota(0, az, 0), () => { const [a, h, b] = m, q = .06, C = [[b, -a + q], [b, a - q], [b - q, a], [q - b, a], [-b, a - q], [-b, q - a], [q - b, -a], [b - q, -a]]; col = V.per(col, .6); M.stoffa(col, .7); trave(M, [[0, -h, 0], [0, h, 0]], [0, 0, 1], C); M.stoffa(V.per(col, .35)); trave(M, [[0, -.012, 0], [0, .012, 0]], [0, 0, 1], C.map(p => V.per([p[0], p[1], 0], 1.03)), { aperto: true }); trave(M, [[-.09, 0, b + .035], [.09, 0, b + .035]], [0, 1, 0], tavola(.014, .03)); }, y ?? m[1]); }
function rottami(M, r) {
  aTerra(M, -10.4, 14.2, ruota(1.18, .7, .25), () => carrello(M), .60); aTerra(M, 8.8, 20.6, ruota(-1.45, .5, .05), () => terna(M, r), .42); aTerra(M, 20.4, 13.0, ruota(.35, -.5, .16), () => terna(M, r), -.10); aTerra(M, 26.6, 21.0, ruota(-.1, .2, .1), () => terna(M, r, [.115, .055, .035], 2), -.05);
  const bianca = (q, s) => (d, u, v) => vernice(M, v > .35 ? BLU : BIANCO, q, d, s + unto(u, v)), nuda = d => alluminio(M, .95, .3 * sm(.4, 0, d));
  aTerra(M, -11.8, 25.0, ruota(.05, .5, .03), () => lamiera(M, 3.4, 2.4, bianca(.95, 0), 1, .42), .02); aTerra(M, 12.4, 27.6, ruota(.04, 1.1, .05), () => lamiera(M, 2.8, 1.7, nuda, 2), .02); aTerra(M, 20.8, 3.4, ruota(.35, 2, -.1), () => lamiera(M, 2.4, 1.8, nuda, 4), .25); aTerra(M, 2.6, -13.4, ruota(.04, 2.2, .05), () => lamiera(M, 2.6, 1.6, d => vernice(M, BLU, 1, d), 5), .0);
  // cippo all'ingresso: una pinna piantata nel sale con una freccia dipinta a mano
  aTerra(M, -7.3, 32.6, ruota(.07, -.33, .13), () => { const P = pinna(M, { a: [-1.1, -.8, 0], u: [1.15, -.8, 0] }, { a: [-.75, 2.75, 0], u: [.42, 2.95, 0] }, [0, 0, 1], .09, [[0, .62, () => vernice(M, BIANCO, .95, 9, .12)], [.62, .80, () => vernice(M, BLU, 1)], [.80, 1, () => vernice(M, BIANCO, .9)]], .08); M.stoffa([.19, .035, .02]);
    for (const [a, b, g] of [[[.10, .43], [.88, .47]], [[.60, .575], [.90, .465]], [[.62, .335], [.90, .475]]]) M.griglia((i, j) => { const x = mix(a[0], b[0], i / 3), t = mix(a[1], b[1], i / 3); return P(t + (j - .5) * (.030 + .008 * Math.sin(i * 2.7 + a[1] * 9)), x, 1, .012); }, 3, 1, { gira: g }); });
  cordolo(M, [[-9.3, 32.5, .05, .5], [-8.2, 33.0, .30, .7], [-6.6, 33.2, .34, .7], [-5.6, 32.6, .05, .4]], r, -1, 2, .7);
  // la porta del muso, valigie, carrello delle vivande
  aTerra(M, 23.6, 18.4, ruota(.07, .9, .05), () => { const A = (i, k, h) => { const a = (i + .5) / 14 * 6.28318, c = Math.cos(a), s = Math.sin(a), x = Math.sign(c) * Math.abs(c) ** .45 * .46 * k, z = Math.sign(s) * Math.abs(s) ** .45 * .95 * k; return [x, .16 - .10 * z * z + h, z]; }, c = [[1, -.10], [1.02, 0], [.97, .02], [.5, .02], [.0001, .02]]; M.griglia((i, j) => A(i, ...c[j]), 14, 4, { chiusa: true, gira: true, colore: (i, j) => { const z = A(i, c[j][0], 0)[2]; vernice(M, z > .25 ? BLU : BIANCO, .95, 9, .1); return M.col; } });
    scuro(M); M.griglia((i, j) => { const a = i / 8 * 6.28318; return [Math.cos(a) * .10 * j, .205 - .10 * .16, .42 + Math.sin(a) * .15 * j]; }, 8, 1, { chiusa: true, gira: true }); alluminio(M); trave(M, [[-.18, .20, -.12], [.18, .20, -.12]], [0, 1, 0], tavola(.025, .05)); }, -.02);
  for (const [x, z, a, c, m] of [[19.4, 14.6, .4, [.22, .035, .025]], [18.3, 14.8, 1.3, [.04, .15, .155], [.30, .11, .22]], [21.2, 17.0, 2.2, [.20, .035, .05]], [20.0, 19.0, .2, [.045, .05, .06], [.40, .15, .28]], [16.6, 14.2, 2.9, [.34, .22, .05], [.26, .10, .19]], [10.6, 17.2, .8, [.04, .15, .155]]]) valigia(M, x, z, a, c, m); valigia(M, 19.5, 14.7, 1.0, [.045, .05, .06], [.24, .09, .18], .31);
  aTerra(M, 25.3, 8.2, ruota(0, .5, 1.50), () => { alluminio(M, 1.05); M.scatola([0, .5, 0], [.15, .50, .40], .02); scuro(M); for (const y of [.25, .5, .75]) M.poli([[.152, y, -.36], [.152, y, .36], [.152, y + .02, .36], [.152, y + .02, -.36]], [1, 0, 0]); }, .16);
  for (let k = 0; k < 14; k++) { const a = r() * 6.28, d = 12 + r() * 22, x = Math.cos(a) * d + 6, z = Math.sin(a) * d * .8 + 2; if (Math.abs(x) < 5.2 && z > -7) continue; aTerra(M, x, z, ruota(r() * .5 - .25, r() * 6, r() * .5 - .25), () => { r() < .5 ? alluminio(M, .8 + r() * .3) : vernice(M, r() < .4 ? BLU : BIANCO, .9); const w = .18 + r() * .35, h = .12 + r() * .25; M.griglia((i, j) => [(i - 1) * w, .05 * Math.sin(i * 2 + k) + .04 * j, (j - .5) * h * 2 + .08 * Math.sin(i * 3 + k)], 2, 1, { gira: true }); }, .06); }
}
/** Riparo degli smontatori: uno spicchio di fusoliera in piedi, un telo su due pali, poltrone attorno al bidone acceso */
const RIPARO = [-10.8, -6.2], FUOCO = [-8.2, -3.0];
function riparo(M, r) {
  const S = (f, v, k = 0) => { const a = v / RF, q = RF + k; return [Math.sin(a) * q, Math.cos(a) * q, f]; }, orlo = (f, v) => Math.min(2.5 - .3 * strappo(v, 2) - f, f + 2.5 - .3 * strappo(v, 6), v + 4.45 - .15 * strappo(f * 1.3, 1), .5 - .45 * strappo(f, 9) - v), rot = p => ruota(0, -1.02, 0)(ruota(0, 0, .06)(p));
  M.con([RIPARO[0], 1.22, RIPARO[1]], rot, 1, () => {
    const d = () => rivesti(M); guscio(M, S, -2.5, 2.5, -2.2, .55, [orlo], (q, f, v, b) => vernice(M, BIANCO, q, b, unto(f, v)), r, { pl: 5, dentro: d }); guscio(M, S, -2.5, 2.5, -4.45, -3.05, [orlo], (q, f, v, b) => alluminio(M, q, .3 * sm(.4, 0, b)), r, { pl: 5, pv: .7, dentro: () => orditura(M, .6) }); finestrini(M, S, -1, -2.5, 2.5, [-1.8, -.9, 0, .9, 1.8], [orlo], (q, f, v, b) => vernice(M, BLU, q, b), r, d, false);
    for (const f of [-2.2, -1.35, -.45, .45, 1.35, 2.2]) { orditura(M, .85 + r() * .4); centina(M, S, f, -4.35, f > 1 ? -.3 : .15, .13); }
    // tenda: brandello di telo rattoppato teso su due pali
    const T = (i, j) => { const u = i / 5, t = j / 4; return [mix(-.1, 3.0, t), mix(1.93, 1.15 + .15 * Math.sin(u * 4), t) - .28 * Math.sin(Math.PI * t) * (.6 + .5 * Math.sin(u * 6.3) ** 2), mix(-2.0, 1.9, u) * (1 + .06 * t)]; }; M.stoffa([.30, .27, .20]); M.griglia(T, 5, 4, { gira: true, colore: (i, j) => i === 0 || i > 3 ? V.per(GIALLO, .75) : i === 2 && j === 1 ? [.10, .045, .03] : V.per(GIALLO, .85 + .06 * ((i * 7 + j * 3) % 5)) });
    for (const z of [-2.08, 2.0]) { alluminio(M, .7); M.tubo([[3.02, 1.25, z], [3.16, -1.7, z * 1.03]], .035, 5); cavetto(M, [[3.02, 1.2, z], [3.8, .0, z * 1.1], [4.5, -1.2, z * 1.2]], .03, [.30, .24, .15]); }
    M.con([-.9, -1.24, .45], ruota(0, 1.5, 0), 1, () => terna(M, r)); });
  const [x, z] = FUOCO; M.ferro(.85, [.14, .10, .08]); M.tornio([[.31, -.05], [.32, .30], [.30, .32], [.32, .60], [.30, .62], [.31, .92], [.27, .90], [.26, .45], [.0003, .42]], 11, [x, 0, z], [0, 1, 0]); brace(M, .9); tondo(M, [x, .74, z], [0, 1, 0], .27, 9); for (const a of [.4, 1.5, 2.6, 3.7, 5.2]) { const n = [Math.cos(a), 0, Math.sin(a)], t = [-n[2], 0, n[0]], P = (u, v) => V.add(V.add([x, .22 + v, z], n, .325), t, u); M.poli([P(-.05, -.05), P(.05, -.05), P(.05, .05), P(-.05, .05)], n); }
  for (const [a, q, n, col] of [[.15, 2.0, 2, [.115, .055, .035]], [1.15, 2.15, 3], [2.05, 1.95, 2], [-.85, 2.1, 2], [2.95, 2.3, 1, [.115, .055, .035]]]) aTerra(M, x + Math.sin(a) * q, z + Math.cos(a) * q, ruota(0, a + 3.1416, 0), () => M.con([-n * .235, 0, 0], null, 1, () => terna(M, r, col, n)), -.04); cassa(M, [RIPARO[0] + 1.9, .36, RIPARO[1] - 1.0], [.52, .36, .36], ruota(0, .4, 0), r); valigia(M, x + .9, z - .9, .8, [.04, .15, .155], [.30, .11, .22]);
}
/** Paranco: la catena scende dal pilone vuoto al carrello su cui è stato calato il motore; strisce fino al mezzo */
function paranco(M) {
  const g = V.add(ALTA.R([GON[0], yAla(SG) - .9, 2.6]), ALTA.o), c = [g[0], g[2]]; void c;
  aTerra(M, g[0] - .25, g[2] + .35, ruota(0, .75, 0), () => { vernice(M, GIALLO, .8, 9, .25); for (const x of [-.55, .55]) trave(M, [[x, .30, -1.25], [x, .30, 1.25]], [0, 1, 0], tavola(.05, .05)); for (const z of [-.95, .85]) { trave(M, [[-.72, .32, z], [.72, .32, z]], [0, 1, 0], tavola(.045, .045)); for (const l of [1, -1]) trave(M, [[l * .16, .36, z], [l * .66, .78, z]], [0, 0, 1], tavola(.05, .035)); } for (const x of [-.55, .55]) for (const z of [-1.05, 1.05]) { M.gomma(.04); M.tornio([[.0003, -.05], [.14, -.045], [.14, .045], [.0003, .05]], 7, [x * 1.15, .14, z], [1, 0, 0]); } });
  fune(M, g, [g[0], 1.55, g[2]]); M.ferro(.45, [.16, .15, .14]); catena(M, [[g[0], 1.55, g[2]], [g[0], 1.2, g[2]], [g[0] + .02, .85, g[2] + .05]], .16, .08, .034);
}

/** Il cavalletto con la pila dei pannelli, la scala contro le costole, i serbatoi d'ala che fanno da cisterna, il paracadute che fa da tenda */
const PILA = [9.0, 11.6, .32], CISTERNE = [[-8.5, 7.6, .16], [-10.15, 8.3, .05]], TENDA = [-15.2, 1.2];
function campo(M, r) {
  const Y = [0, 1, 0];
  aTerra(M, PILA[0], PILA[1], ruota(0, PILA[2], 0), () => {
    for (const z of [-1.1, 1.1]) { assi(M, .8); trave(M, [[-1.15, .08, z], [1.15, .08, z]], Y, tavola(.08, .09)); }
    for (let k = 0; k < 6; k++) { const q = .20 + k * .125, c = [BIANCO, null, BLU, null, BIANCO, null][k]; M.con([(r() - .5) * .16, q, (r() - .5) * .22], ruota(0, (r() - .5) * .14, 0), 1, () => telo(M, (u, v) => [u, .30 - .24 * u * u, v], [-1.1, -.55, 0, .55, 1.1], [-1.7, -.57, .57, 1.7], k % 3 === 1 ? Object.assign((u, v) => Math.max(Math.abs(u) - .20, Math.abs(Math.abs(v) - .57) - .15), { box: [-1, 1, -1.7, 1.7] }) : null, { gira: true, sp: .035, orlo: true, dentro: () => orditura(M, .7), tinta: (u, v, d) => c ? vernice(M, c, .85 + k * .05, d, .3 + unto(u + k, v * 2)) : alluminio(M, 1, unto(u * 2 + k * 3, v)) })); }
    // cavalletto di tubi: due capre e una trave, il paranco a catena regge l'ultimo pannello
    vecchio(M, 1.2); for (const z of [-2.5, 2.5]) { for (const x of [-1.45, 1.45]) M.tubo([[x, -.3, z * 1.06], [0, 4.15, z]], .06, 6, { aperto: true }); M.tubo([[-.85, 1.9, z * 1.03], [.85, 1.9, z * 1.03]], .04, 5, { aperto: true }); } trave(M, [[0, 4.2, -2.95], [0, 4.2, 2.95]], Y, tavola(.13, .07)); M.vernice([.10, .055, .025], .6); cil(M, [-.10, 3.72, .3], [1, 0, 0], .17, .17, 0, .20, 8, 'ab'); fuso(M, [[3.85, .05, .10, 0, .3], [4.10, .09, .12, 0, .3]], 'ab');
    ferroNudo(M); M.tubo([[0, 3.55, .3], [0, 3.02, .3]], .026, 4, { aperto: true }); for (const z of [-.75, 1.35]) M.tubo([[0, 3.02, .3], [.03, 2.52, z]], .020, 3, { aperto: true }); M.tubo([[.13, 3.66, .42], [.16, 1.5, .5], [.10, 1.3, .52], [.06, 1.5, .5], [.02, 3.6, .46]], .016, 3, { aperto: true });
    M.con([0, 1.62, .3], ruota(.05, .10, 1.40), 1, () => telo(M, (u, v) => [u, .26 - .24 * u * u, v], [-.9, -.45, 0, .45, .9], [-1.45, -.48, .48, 1.45], null, { gira: true, sp: .035, orlo: true, dentro: () => orditura(M, .9), tinta: (u, v, d) => u > .3 ? vernice(M, BLU, 1, d) : vernice(M, BIANCO, .95, d, .2 + unto(u, v)) })); });
  // la scala appoggiata alle costole nude
  { const W = p => V.add(CEN.o, CEN.R(p)), a = W(SC(6.15, -1.25, .10)), f = V.sub(W(SC(6.15, -3.1, 1)), CEN.o), n = V.n([f[0], 0, f[2]]), b = [a[0] + n[0] * 2.4, -.05, a[2] + n[2] * 2.4 + 0], l = V.n(V.x(n, Y)), su = V.add(a, V.sub(a, b), .16); assi(M, 1.1); for (const s of [-.24, .24]) trave(M, [V.add(b, l, s * 1.15), V.add(su, l, s)], l, tavola(.024, .045)); for (let k = 0; k < 12; k++) { assi(M, .8 + r() * .5); const c = V.mix(b, su, .07 + k * .078); trave(M, [V.add(c, l, -.27), V.add(c, l, .27)], Y, tavola(.018, .03), { aperto: true }); } }
  // due serbatoi d'ala su selle di traversine: dentro c'è l'acqua; il rubinetto, il secchio, le taniche in fila
  CISTERNE.forEach(([x, z, g], k) => aTerra(M, x, z, ruota(0, g, 0), () => {
    for (const q of [-1.1, 1.05]) { assi(M, .7 + r() * .3); trave(M, [[-.75, .13, q], [.75, .13, q]], Y, tavola(.13, .12)); for (const s of [1, -1]) M.con([s * .50, .36, q], ruota(0, 0, s * .6), 1, () => fuso(M, [[-.14, .16, .10], [.16, .10, .10]])); }
    const P = [[.0003, -2.55], [.22, -2.35], [.47, -1.75], [.60, -.9], [.62, 0], [.60, .8], [.45, 1.65], [.24, 2.15], [.0003, 2.38]]; k ? vernice(M, BIANCO, .9, 9, .35) : alluminio(M, 1.0, .3); M.tornio(P, 12, [0, .92, 0], [0, 0, 1]); vecchio(M); for (const q of [-1.1, 1.05]) M.tornio([[.60, -.04], [.635, -.04], [.635, .04], [.60, .04]], 12, [0, .92, q], [0, 0, 1]); ferroNudo(M, .8); cil(M, [0, 1.50, -.1], Y, .15, .15, 0, .09, 8);
    k ? vernice(M, BLU, .9, 9, .2) : vernice(M, BLU, .8, 9, .3); M.tornio([[.628, .25], [.628, .55]], 12, [0, .92, 0], [0, 0, 1]); if (!k) { ottone(M); M.tubo([[.0, .92, 2.36], [0, .90, 2.60], [0, .78, 2.62]], .035, 5); M.tubo([[-.08, 1.0, 2.52], [.08, 1.0, 2.52]], .016, 4); vecchio(M, 1.3); cil(M, [0, 0, 2.66], Y, .13, .17, 0, .28, 8, 'a'); } }));
  [[-7.5, 10.45, .2, [.115, .035, .025]], [-7.95, 10.75, .5, [.055, .060, .045]], [-8.9, 10.9, 1.2, [.09, .065, .035]]].forEach(([x, z, g, c]) => aTerra(M, x, z, ruota(0, g, 0), () => { M.vernice(c, .5); fuso(M, [[0, .09, .17], [.40, .09, .17], [.45, .05, .12]]); vecchio(M); M.tubo([[0, .44, -.10], [0, .53, -.06], [0, .53, .06], [0, .44, .10]], .014, 3, { aperto: true }); }));
  // il paracadute: palo al centro, orlo tirato con le sue corde; uno spicchio è rimasto aperto verso il fuoco
  const N = 12, T = (i, j) => { const a = i / (N * 2) * 6.28318 + .25, v = j / 4, q = 3.9 * Math.pow(v, .86) * (i % 2 ? .93 : 1), y = mix(4.5, i % 2 ? 1.62 : 1.38, Math.pow(v, .62)) - (i % 2 ? .13 * Math.sin(v * Math.PI) : 0); return [TENDA[0] + Math.sin(a) * q, y + .05 * rum(i * .7, j), TENDA[1] + Math.cos(a) * q]; };
  for (let k = 0; k < N; k++) { const c = [[.145, .115, .075], [.120, .094, .062], [.135, .105, .070], [.085, .036, .023], [.150, .118, .078], [.115, .092, .062], [.082, .080, .066], [.140, .110, .072], [.125, .098, .066], [.150, .120, .080], [.110, .085, .056], [.135, .108, .072]][k]; M.stoffa(c); M.griglia((i, j) => T(k * 2 + i, j), 2, 4, { gira: true, colore: (i, j) => V.per((k * 5 + j * 3) % 11 === 2 ? [.075, .068, .055] : c, .62 + .14 * j + .07 * (i % 2)) }); M.griglia((i, j) => V.add(T(k * 2 + i, j), [0, -.02, 0]), 2, 4, { colore: () => V.per(c, .6) });
    const e = T(k * 2, 4), d = V.n([e[0] - TENDA[0], 0, e[2] - TENDA[1]]); if (k === 2) continue; assi(M, .8); M.stoffa([.14, .11, .07]); const p = [e[0] + d[0] * 1.15, .02, e[2] + d[2] * 1.15]; M.tubo([e, p], .028, 3, { aperto: true }); vecchio(M); M.tubo([V.add(p, [0, -.25, 0]), V.add(p, V.add(V.per(d, .10), [0, .22, 0]))], .03, 4); if (k % 3 !== 2) { tela(M, .7, c); const f = T(k * 2 + 2, 4), m = T(k * 2 + 1, 4), giu = (q, w) => [q[0] + (TENDA[0] - q[0]) * .02, w, q[2] + (TENDA[1] - q[2]) * .02], Q = [e, m, f]; M.griglia((i, j) => j ? giu(Q[i], .03) : Q[i], 2, 1, { gira: true }); } }
  alluminio(M, .8, .3); M.tubo([[TENDA[0], -.3, TENDA[1]], [TENDA[0], 4.95, TENDA[1]]], .075, 6); M.stoffa([.12, .024, .016]); M.griglia((i, j) => [TENDA[0] - i * .30, 4.92 - j * .40 - .05 * i, TENDA[1] + .10 * Math.sin(i * 2)], 3, 1); aTerra(M, TENDA[0] - 1.3, TENDA[1] - .8, ruota(0, .4, 0), () => { M.stoffa([.13, .09, .055]); fuso(M, [[.02, .95, .42], [.20, .92, .38]]); M.stoffa([.12, .04, .028]); fuso(M, [[.19, .5, .44, .3], [.25, .48, .42, .3]]); });
}
/** La pista: due file di barattoli con lo stoppino, piantati in un mucchietto di sale. Segnano la strada per la rincorsa */
const BARATTOLI = [9, 16.5, 24, 31.5, 39].flatMap((z, k) => [[-5.45 + .12 * Math.sin(k * 2.1), z + .3 * Math.sin(k * 1.7)], [5.45 + .10 * Math.sin(k * 3.3), z + .3 * Math.cos(k * 2.3)]]);
function barattoli(M, r) { BARATTOLI.forEach(([x, z], k) => { terra(M, .10); M.tornio([[.42, -.05], [.33, .06], [.17, .13], [.0003, .14]], 8, [x, 0, z], [0, 1, 0]); const c = [[.115, .035, .025], [.055, .060, .045], [.15, .14, .12], [.10, .075, .04]][k % 4]; M.con([x, .08, z], ruota(.05 * Math.sin(k * 5), k, .06 * Math.cos(k * 3)), 1, () => { M.vernice(c, .5); M.tornio([[.115, 0], [.115, .27], [.10, .27], [.10, .20], [.0003, .20]], 8, [0, 0, 0], [0, 1, 0]); M.stoffa([.05, .04, .03]); M.tubo([[0, .19, 0], [.01, .31, 0]], .018, 4); }); }); }

/** Blocchi solidi: tronconi, ali, pinne, motore sul carrello, riparo. I cordoli di sale sono dossi bassi: ci si passa sopra saltando */
function solidi() {
  const G = [], qui = (P, q) => G.push(q.map(p => V.add(P.o, P.R(p)))), anello = (S, f, n = 8) => Array.from({ length: n }, (_, i) => S(f, (i + .5) / n * GIRO)), botte = (P, S, fs) => { for (let k = 0; k + 1 < fs.length; k++) qui(P, [...anello(S, fs[k]), ...anello(S, fs[k + 1])]); };
  botte(CEN, SC, [F0 + .4, 2, F1 - .4]); botte(MUSO, SM, [-8.3, -3.4, -1.1, -.15]); botte(CODA, SK, [5.1, 0, -6.4]);
  const larga = (P, lato, S) => { for (let k = 0; k + 1 < S.length; k++) qui(P, [S[k], S[k + 1]].flatMap(q => [PA(lato, q, .02, 1), PA(lato, q, .97, 1), PA(lato, q, .32, 1), PA(lato, q, .32, -1)])); };
  larga(ALTA, -1, [0, 5.2, 10.8, SA]); larga(BASSA, 1, [0, 3.2, 6.5]); const Q = posa([31, -3.4, -11.5], -1.15, .25, .2); larga({ R: Q.R, o: V.add(Q.o, Q.R([-11.8, 0, 3])) }, 1, [10.6, SA]);
  const foglia = (P, n, ...q) => qui(P, q.flatMap(p => [V.add(p, n, .16), V.add(p, n, -.16)])); foglia(CODA, [1, 0, 0], [0, 1.6, .9], [0, 1.6, -5.4], [0, 4.6, -1.4], [0, 6.2, -5.6]); foglia(CODA, [1, 0, 0], [0, 4.6, -1.4], [0, 5.3, -3.4], [0, 9, -4.9], [0, 9, -5.6]); foglia(CODA, [0, 1, 0], [.7, 1, -2.1], [.6, 1.05, -5], [6.4, 1.6, -5.4], [6.4, 1.6, -6.7]); foglia(CODA, [0, 1, 0], [-.7, 1, -2.1], [-.6, 1.05, -5], [-3, 1.15, -3.5], [-3, 1.2, -5.7]);
  const t = ruota(.05, -.03, 0), M8 = (z, q) => Array.from({ length: 8 }, (_, i) => V.add(GON, t([Math.cos((i + .5) * .7854) * q, Math.sin((i + .5) * .7854) * q, z]))); qui(ALTA, [...M8(-1.9, .95), ...M8(1.7, 1.15)]); const g = V.add(ALTA.R([GON[0], yAla(SG) - .9, 2.6]), ALTA.o); G.push(blocco([g[0] - .25, .5, g[2] + .35], [.75, .5, 1.25], .75));
  // riparo: parete e tettuccio dello spicchio di fusoliera, i due pali, il bidone acceso
  const S = (v, k) => [Math.sin(v / RF) * (RF + k), Math.cos(v / RF) * (RF + k)], rip = { o: [RIPARO[0], 1.22, RIPARO[1]], R: p => ruota(0, -1.02, 0)(ruota(0, 0, .06)(p)) }; for (const [a, b] of [[-4.4, -2.0], [-2.0, .4]]) qui(rip, [-2.4, 2.4].flatMap(f => [S(a, 0), S((a + b) / 2, 0), S(b, 0), S(a, -.18), S(b, -.18)].map(([x, y]) => [x, y, f]))); for (const z of [-2.08, 2.0]) { const [a, b] = [[3.02, 1.25, z], [3.16, -1.7, z * 1.03]].map(p => V.add(rip.o, rip.R(p))); G.push(tronco(b, a, .06, .06, 4)); } G.push(tronco([FUOCO[0], -.1, FUOCO[1]], [FUOCO[0], .92, FUOCO[1]], .31, .31, 6));
  // pinna con la freccia, gamba del carrello
  const c = ruota(.07, -.33, .13); G.push([[-1.0, -.8], [1.0, -.8], [-.7, 2.75], [.4, 2.9]].flatMap(([x, y]) => [-.12, .12].map(z => V.add(c([x, y, z]), [-7.3, 0, 32.6])))); G.push(blocco([-10.4, .5, 14.2], [.6, .5, .6], .7));
  // campo: pila di pannelli, gambe del cavalletto, cisterne, palo della tenda, sedili più grandi attorno al fuoco
  const RP = ruota(0, PILA[2], 0), qp = p => V.add(RP(p), [PILA[0], 0, PILA[1]]); G.push(blocco([PILA[0], .52, PILA[1]], [1.12, .52, 1.75], PILA[2])); for (const z of [-2.5, 2.5]) G.push([[-1.5, -.1, z * 1.06], [1.5, -.1, z * 1.06], [0, 4.2, z]].flatMap(p => [-.07, .07].map(d => qp([p[0], p[1], p[2] + d]))));
  for (const [x, z, g] of CISTERNE) G.push(sposta([x, 0, z], g, [[...[-1.75, 1.65].flatMap(q => [[-.46, .92, q], [.46, .92, q], [0, 1.40, q], [0, .1, q]]), [0, .92, -2.5], [0, .92, 2.35], [-.62, .92, 0], [.62, .92, 0], [0, 1.54, 0]]])[0]);
  G.push(tronco([TENDA[0], -.1, TENDA[1]], [TENDA[0], 4.5, TENDA[1]], .09, .09, 5)); for (const [a, q, n] of [[.15, 1.85, 2], [1.15, 2.0, 3], [2.05, 1.8, 2], [-.85, 1.95, 2]]) G.push(blocco([FUOCO[0] + Math.sin(a) * q, .45, FUOCO[1] + Math.cos(a) * q], [n * .235, .45, .24], a));
  // sale
  for (const C of CORDOLI) for (let k = 0; k + 1 < C.length; k++) { const [a, b] = [C[k], C[k + 1]]; if (Math.max(a[2], b[2]) < .44) continue; const d = V.n([b[0] - a[0], 0, b[1] - a[1]]); G.push([a, b].flatMap(q => [[0, q[2] * .85], [q[3] * .85, -.12], [-q[3] * .85, -.12]].map(([l, y]) => [q[0] + d[2] * l, y, q[1] - d[0] * l]))); }
  return G;
}

export default {
  id: 'aereo', raggio: 45, basso: [.05, -.6],
  corpo() { const M = new Modello(), r = caso(77); troncone(M, r); alaAlta(M); alaBassa(M); gondola(M); muso(M, r); coda(M, r); sale(M, r); rottami(M, r); riparo(M, r); paranco(M); campo(M, r); barattoli(M, r); void [versoY, angolare, borchia]; return M.fine(); },
  gusci: solidi(),
  fuochi: [{ p: [FUOCO[0], .92, FUOCO[1]], r: .26, l: 1.0 }, ...BARATTOLI.map(([x, z]) => ({ p: [x, .36, z], r: .06, l: .24 }))],
};
