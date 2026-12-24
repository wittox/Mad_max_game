// Ariete: il furgone portavalori che ritirava i soldi del casello nella gola. I soldi non servono più, la corazza sì.
// Dietro lo chiude la porta tonda di un caveau, davanti spinge la mazza di un battipalo che scorre ancora fra le sue guide.
// Pezzi degli altri: portiera di una pattuglia, sponda e parafango di un pick-up, parafango di un autocarro, nastri di guardrail, lamiera a scacchi di un taxi, cassette di sicurezza, il faro della torretta del casello.
import { spegni } from './_toro_forma.js';
import { Modello, TIPO, V, lim, mix, sm, morbida, ruota, versoY } from '../attrezzi.js';
import { ruotaMezzo } from '../pezzi.js';
import { caso, rum } from '../rumore.js';
import { putrella } from '../grandi.js';
import { Maglia, portiera, vetroPortiera, specchio, parafango, faroDi, fanaleDi, sedileDi, sponda, toppaCarrozzeria, numero } from '../recupero/carrozzeria.js';
import { guardrail, grata, cassettaSicurezza, telo, cinghia, radiatore } from '../recupero/strada.js';
import { altoparlante } from '../recupero/elettronica.js';
import { tratti, rivetto, rivetti, rientra, lastra, dado, trave, catenella, cordone, colpo, barra, brucia, usura, portaTonda, PERNI, faroRicerca, GRAFITE, CINT, ZC, XC, cab, gronda, cintura, LA, YB, YS, YTT, XT, ZD, ZR, SM, sezione, ARCO, bordo, botta, ZA, ZP, RW, ZM, largC, cofY } from './_ariete_forma.js';

// quasi un colore solo: grafite, acciaio sabbiato, ruggine scura. Il verde della ditta resta in basso sui fianchi e sulla sua portiera
const VERDE = [.050, .062, .033], OCRA = [.165, .100, .030], CREMA = [.235, .205, .145], TELA = [.205, .160, .105], TELA2 = [.150, .125, .085], ROSSO = [.150, .030, .017], CUOIO = [.085, .048, .027];
const buio = M => M.mat([.010, .009, .008], .95, 0, 0, TIPO.GOMMA), nuda = M => M.ferro(.10, [.30, .29, .27], .34), scuro = (M, r = .32, k = 1) => M.ferro(r, V.per([.125, .118, .11], k), .52), chiodi = M => M.ferro(.28, [.165, .158, .146], .5), lucido = M => M.mat([.56, .54, .50], .17, 1, .06, TIPO.FERRO), ottone = (M, r = .12) => M.mat([.22, .150, .060], .40, .9, r + .15, TIPO.FERRO), cuoio = M => M.stoffa(CUOIO, .7);
const grafite = (M, r = .12, k = 1) => M.vernice(V.per(GRAFITE, k), r, .58), verde = (M, r = .12, k = 1) => M.vernice(V.per(VERDE, k), r, .60);
/** Tubo dritto: ha due anelli in più vicino ai capi, che di solito sono infilati in altri pezzi e lì restano al buio. */
const asta = (M, a, b, r = .02, n = 6) => M.tubo([a, V.mix(a, b, .1), V.mix(a, b, .9), b], r, n, { aperto: true });
/** Scatola a spigoli vivi: dodici triangoli. */
const cassa6 = (M, c, h, rot) => { const R = rot || (p => p); for (let a = 0; a < 3; a++) for (const k of [-1, 1]) { const b = (a + 1) % 3, d = (a + 2) % 3, n = [0, 0, 0]; n[a] = k; M.poli([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => { const p = [0, 0, 0]; p[a] = k * h[a]; p[b] = u * h[b]; p[d] = v * h[d]; return V.add(R(p), c); }), R(n)); } };
const rett = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]], cerchio = (r, n, x = 0, y = 0, a0 = 0) => Array.from({ length: n }, (_, k) => [x + Math.cos(a0 + k / n * 6.28318) * r, y + Math.sin(a0 + k / n * 6.28318) * r]);
// piani d'appoggio: fianco (u = -z, v = y, guarda in fuori), coda (u = -x, v = y, guarda indietro), fronte (u = x, v = y, guarda avanti)
const FI = [[0, 0, -1], [0, 1, 0]], CO = [[-1, 0, 0], [0, 1, 0]], FR = [[1, 0, 0], [0, 1, 0]], SIN = ruota(0, Math.PI / 2, 0), DIE = ruota(0, Math.PI, 0);

// ------------------------------------------------------------------ pezzi piccoli da blindato: origine sulla lamiera, guardano +Z, si montano con M.con
/** Finestrino da blindato: cornice imbullonata spessa quasi cinque centimetri, vetro nero in fondo, grata davanti. */
function finestrino(M, l, h, seme) {
  grafite(M, .10, 1.25); lastra(M, rett(-l / 2 - .052, l / 2 + .052, -h / 2 - .052, h / 2 + .052), .046, [0, 0, 0], ...FR, { buchi: [rett(-l / 2, l / 2, -h / 2, h / 2)], smusso: .012, riv: .095, mg: .026, rr: .0095, mat: chiodi });
  M.mat([.014, .017, .016], .10, .2, 0, TIPO.GOMMA); M.poli(rett(-l / 2, l / 2, -h / 2, h / 2).map(p => [...p, .008]), [0, 0, 1]); M.con([0, 0, .064], null, 1, () => brucia(M, 1, () => grata(M, l + .07, h + .08, { det: .5, attacchi: false, seme })));
}
/** Feritoia per la canna: anello tornito con lo sportellino che gira sul suo perno (giro 0 = chiusa). */
const COPERCHIO = (() => { const b = Math.acos(.048 / .0877), o = []; for (let i = 0; i <= 12; i++) { const a = .7854 + b + (6.28318 - 2 * b) * i / 12; o.push([-.062 + Math.cos(a) * .070, -.062 + Math.sin(a) * .070]); } for (let i = 0; i <= 4; i++) { const a = .7854 - b + 2 * b * i / 4; o.push([Math.cos(a) * .022, Math.sin(a) * .022]); } return o; })();
function feritoia(M, giro) {
  chiodi(M); M.tornio([[.098, 0], [.098, .014], [.090, .022], [.066, .022], [.062, .032], [.052, .028], [.050, .004]], 14, [0, 0, 0], [0, 0, 1]); for (const [x, y] of cerchio(.080, 4, 0, 0, 1.5708)) dado(M, [x, y, .021], [0, 0, 1], .0085, 4); buio(M); M.poli(cerchio(.051, 9).map(([x, y]) => [x, y, .006]), [0, 0, 1]);
  M.con([.062, .062, .032], ruota(0, 0, giro), 1, () => { grafite(M, .12, 1.3); lastra(M, COPERCHIO, .010, [0, 0, 0], ...FR); nuda(M); dado(M, [0, 0, .010], [0, 0, 1], .013); });
}
/** Pezzo della parete delle cassette di sicurezza: sportellini con due serrature d'ottone. Adesso ci stanno candele, fusibili e bulloni. */
function cassettiera(M, nx, ny, w, h, aperta) {
  const L = nx * w / 2, H = ny * h / 2; grafite(M, .14, 1.1); lastra(M, rett(-L - .030, L + .030, -H - .030, H + .030), .052, [0, 0, 0], ...FR, { smusso: .008, riv: .15, mg: .015, rr: .0085, mat: chiodi });
  for (let i = 0; i < nx * ny; i++) { const x = -L + (i % nx + .5) * w, y = -H + (Math.floor(i / nx) + .5) * h, a = w / 2 - .005, b = h / 2 - .005, sportello = o => { M.vernice(V.per([.120, .118, .106], .72 + .42 * ((i * .618) % 1)), .06 + .16 * ((i * .37) % 1), .46); lastra(M, rett(-a, a, -b, b), .012, o, ...FR, { smusso: .0035 }); ottone(M); for (const q of [-1, 1]) dado(M, [o[0] + q * a * .36, -b * .30, o[2] + .012], [0, 0, 1], .0115); if (i % 3) { M.vernice([.19, .175, .14], .2, .6); M.poli(rett(-a * .42, a * .42, b * .28, b * .68).map(p => [p[0] + o[0], p[1], o[2] + .0135]), [0, 0, 1]); } };
    if (i !== aperta) M.con([x, y, .052], null, 1, () => sportello([0, 0, 0])); else { buio(M); M.poli(rett(-a, a, -b, b).map(p => [p[0] + x, p[1] + y, .0535]), [0, 0, 1]); nuda(M); M.tubo([[x - .02, y - b * .5, .055], [x + .015, y - b * .1, .11]], .009, 5); M.tubo([[x + .03, y - b * .6, .055], [x + .035, y - b * .4, .13]], .006, 4); M.con([x - a, y, .054], ruota(0, -1.9, .02), 1, () => { sportello([a, 0, 0]); M.vernice([.07, .068, .062], .2, .5); M.poli(rett(0, 2 * a, -b, b).map(p => [...p, -.001]), [0, 0, -1]); }); } }
}
/** Sacco di monete coricato, pesante: usato come un sacco di sabbia. Il collo legato guarda +Z. */
const SACCO = [[-.190, .03], [-.182, .56], [-.135, .93], [-.02, 1], [.085, .94], [.150, .62], [.180, .26], [.195, .19], [.230, .36]];
function sacco(M, c, giro, seme, col = TELA) {
  M.con(c, giro, 1, () => { const s = seme * 1.7; M.stoffa(col, .95); M.griglia((i, j) => { const a = i / 9 * 6.28318, [z, q] = SACCO[j], k = q * (1 + .11 * rum(Math.cos(a) * 1.4 + s, z * 7 + Math.sin(a)) + (j > 5 ? .16 * Math.cos(a * 5) : 0)), y = Math.sin(a) * .092 * k; return [Math.cos(a) * .142 * k, .062 + (y < 0 ? Math.max(-.062, y) : y) - .020 * Math.max(0, j - 5) * .5, z]; }, 9, 8, { chiusa: true, colore: (i, j) => V.per(j === 7 ? [.09, .06, .035] : col, .84 + .36 * rum(i * 1.3 + s, j * .8) - (Math.sin(i / 9 * 6.28318) < -.3 ? .3 : 0)) });
    if (seme % 3 === 0) { cuoio(M); M.griglia((i, j) => { const a = mix(.45, 2.7, i / 4), z = [-.055, .005][j]; return [Math.cos(a) * .147, .062 + Math.sin(a) * .097, z]; }, 4, 1, { alza: .002 }); } });
}
/** Tanica da venti litri. */
function tanica(M, c, rot, col, r = .16) { M.con(c, rot, 1, () => { M.vernice(col, r, .55); const S = [[-.20, .80], [-.185, .97], [-.13, 1], [.13, 1], [.175, .97], [.20, .72]]; M.griglia((i, j) => { const a = i / 12 * 6.28318 + .2618, x = Math.cos(a), z = Math.sin(a), [y, k] = S[j]; return [Math.sign(x) * Math.abs(x) ** .30 * .080 * k, y - (j > 3 && z < 0 ? .02 : 0), Math.sign(z) * Math.abs(z) ** .30 * .165 * k]; }, 12, 5, { chiusa: true, gira: true }); M.poli([[-.055, .2, -.12], [.055, .2, -.12], [.055, .2, .12], [-.055, .2, .12]], [0, 1, 0]); for (const g of [1, -1]) for (const h of [1, -1]) M.tubo([[.080 * h, -.12, -.10 * g], [.085 * h, 0, 0], [.080 * h, .12, .10 * g]], .009, 3, { aperto: true }); for (const x of [-.04, 0, .04]) M.tubo([[x, .185, -.075], [x, .228, -.055], [x, .228, .055], [x, .185, .075]], .008, 4, { aperto: true }); M.gomma(.04); M.tornio([[.026, 0], [.028, .028], [.0003, .03]], 7, [0, .195, .125], [0, 1, 0]); }); }
/** Manometro d'ottone: quadrante crema, tacche, lancetta. a: dove segna. */
function manometro(M, x, y, r, a) {
  M.con([x, y, 0], null, 1, () => { ottone(M); barra(M, [0, 0, 0], [0, 0, .026], r * 1.10, 14, r * 1.02, false); M.poli(cerchio(r * 1.02, 14).map(p => [...p, .026]), [0, 0, 1]); M.mat([.34, .30, .21], .45, 0, 0, TIPO.GOMMA); M.poli(cerchio(r * .88, 14).map(p => [...p, .0265]), [0, 0, 1]); M.mat([.02, .018, .016], .6, 0, 0, TIPO.GOMMA);
    for (let k = 0; k < 9; k++) { const b = -.75 + k * .58, c = Math.cos(b), s = Math.sin(b), q = k % 2 ? .70 : .58; M.poli([[q, -.025], [.82, -.025], [.82, .025], [q, .025]].map(([u, w]) => [(c * u - s * w) * r, (s * u + c * w) * r, .0272]), [0, 0, 1]); } M.poli(cerchio(r * .12, 6).map(p => [...p, .0284]), [0, 0, 1]); M.vernice(ROSSO, 0, .5); const c = Math.cos(a), s = Math.sin(a); M.poli([[-.18, -.045], [.74, 0], [-.18, .045]].map(([u, w]) => [(c * u - s * w) * r, (s * u + c * w) * r, .0278]), [0, 0, 1]); });
}

// ------------------------------------------------------------------ telaio a longheroni, con la gobba sopra gli assali
function telaio(M) {
  scuro(M, .5, .8); const L = [[2.44, .72], [2.15, .74], [1.98, .86], [1.34, .86], [1.08, .69], [-1.02, .69], [-1.28, .87], [-1.94, .87], [-2.16, .80], [-2.78, .76]];
  M.due(() => trave(M, L.map(([z, y]) => [.39, y, z]), .035, .065)); for (const [z, y] of [[1.02, .70], [-.25, .69], [-1.12, .75], [-2.12, .82]]) asta(M, [-.36, y, z], [.36, y, z], .034, 7);
  // cambio, ripartitore e alberi
  M.ferro(.4, [.13, .125, .12]); M.tornio([[.10, .01], [.115, .20], [.17, .26], [.17, .40], [.10, .44], [.09, .70], [.13, .76], [.13, .86], [.0003, .90]], 11, [0, .80, .20], [0, 0, 1]); asta(M, [0, .74, .24], [0, .57, -1.30], .036, 8); asta(M, [-.14, .74, .40], [-.30, .56, 1.38], .030, 8); M.scatola([-.12, .74, .34], [.13, .09, .11], .03);
  // fondo della cabina e del cassone, torrette delle molle
  buio(M); const giu = (x, z0, z1, y0, y1 = y0) => M.poli([[-x, y0, z0], [x, y0, z0], [x, y1, z1], [-x, y1, z1]], [0, -1, 0]), muro = (z, y0, y1, n) => M.poli([[-.66, y0, z], [.66, y0, z], [.66, y1, z], [-.66, y1, z]], [0, 0, n]);
  giu(.86, .74, -.62, .635); giu(.97, -.62, -.97, YB); giu(.66, -.97, -2.23, .945); giu(.97, -2.23, -2.78, YB); muro(-.97, YB, .945, -1); muro(-2.23, YB, .945, 1); muro(-.62, .635, YB, -1);
  M.due(() => { scuro(M, .4); trave(M, [[.44, .84, 1.66], [.50, 1.12, 1.66], [.50, 1.31, 1.66]], .05, .07, { lato: [0, 0, 1] }); M.scatola([.54, 1.30, 1.66], [.075, .018, .085], .006); trave(M, [[.42, .90, -1.72], [.54, 1.17, -1.72], [.60, 1.17, -1.72]], .05, .05, { lato: [0, 0, 1] }); });
}

// ------------------------------------------------------------------ cabina: lamiere piane, vetri piccoli incassati in cornici spesse
/** Cornice piana sulla superficie f(u, v, d): riempie fra il contorno F e il vetro V, poi scende nel vano. */
function vano(G, f, [a, b, c, d], [e, g, h, i], prof, n) {
  const F = [[a, c], [b, c], [b, d], [a, d]], K = [[e, h], [g, h], [g, i], [e, i]], P = (q, s) => q.map(([u, v]) => f(u, v, s)), cen = f((e + g) / 2, (h + i) / 2);
  G.fra(P(F, 0), P(K, 0), n, true); G.fra(P(K, 0), P(K, -prof), p => V.sub(cen, p), true); const L = [[e - .05, h - .04], [g + .05, h - .04], [g + .05, i + .04], [e - .05, i + .04]]; G.fra(P(K, -prof), P(L, -prof), V.per(n, -1), true);
}
const VETRI = [[0, 1, .07, .935, .07, .94], [1, 2, 1.17, 1.83, .10, .90]]; // [da u, a u, vetro da u, a u, da v, a v]: parabrezza e finestrino d'angolo
function cabina(M) {
  M.due(s => {
    const G = new Maglia(M, 20), nF = [0, .447, .894], nA = V.n([.74, .30, .67]);
    grafite(M, .10); vano(G, cab, [VETRI[0][0], VETRI[0][1], 0, 1], VETRI[0].slice(2), .055, nF); vano(G, cab, [1, 2, 0, 1], VETRI[1].slice(2), .055, nA);
    G.f([cab(2, 0), cab(2.06, 0), cab(2.06, 1), cab(2, 1)], [1, .2, 0]); G.f([cab(2.955, 0), cab(3, 0), cab(3, 1), cab(2.955, 1)], [1, .2, 0]);
    // tetto: smusso e piano
    const U = [0, 1, 2, 3]; G.fra(U.map(u => gronda(u)), U.map(u => gronda(u, 1)), [.3, 1, .3]); G.f([gronda(0, 1), gronda(1, 1), [.60, 1.968, ZC], [0, 1.97, ZC]], [0, 1, 0]); G.f([gronda(1, 1), gronda(2, 1), gronda(3, 1), [.60, 1.968, ZC]], [0, 1, 0]);
    // sotto la cintura: parete davanti, spigolo, montanti e soglia scatolata
    grafite(M, .14, .85); const Y = [.66, 1.0, CINT]; for (let j = 0; j < 2; j++) { G.f([cintura(0, Y[j]), cintura(1, Y[j]), cintura(1, Y[j + 1]), cintura(0, Y[j + 1])], [0, 0, 1]); G.f([cintura(1, Y[j]), cintura(2, Y[j]), cintura(2, Y[j + 1]), cintura(1, Y[j + 1])], [.7, 0, .7]); }
    for (const [a, b] of [[2, 2.055], [2.955, 3]]) G.f([cintura(a, .79), cintura(b, .79), cintura(b, CINT), cintura(a, CINT)], [1, 0, 0]);
    G.f([[XC, .66, .585], [XC, .66, ZC], [XC, .795, ZC], [XC, .795, .585]], [1, 0, 0]); G.f([[XC, .795, .585], [XC, .795, ZC], [.78, .795, ZC], [.78, .795, .585]], [0, 1, 0]); G.f([[XC, .66, .585], [XC, .66, ZC], [.80, .635, ZC], [.80, .635, .585]], [0, -1, 0]);
    G.f([cintura(0, CINT), cintura(1, CINT), [.68, 1.335, .86], [0, 1.345, .86]], [0, 1, .3]); G.fine(); chiodi(M); if (s) for (let k = 0; k < 6; k++) rivetto(M, V.add(cintura(1.1 + k * .16, 1.31), [.002, 0, .002]), [.7, 0, .7], .011);
  });
}

// ------------------------------------------------------------------ davanti della cabina: cornici imbullonate, visiere d'acciaio, grata dal lato di chi non guida
function fronte(M) {
  const n = [0, .447, .894], su = [0, .894, -.447];
  M.due(s => { grafite(M, .16, 1.3); const [, , a, b, c, d] = VETRI[0], P = (u, v, k = .009) => cab(u, v, k), O = .028, W0 = .055; // quattro piattine attorno a ogni vetro
    for (const [p, q, l] of [[P(a - O, c - W0 * .5), P(b + O, c - W0 * .5), su], [P(a - O, d + W0 * .45), P(b + O, d + W0 * .45), su], [P(a - O * .7, c - W0), P(a - O * .7, d + W0), [1, 0, 0]], [P(b + O * .9, c - W0), P(b + O * .9, d + W0), [1, 0, 0]]]) trave(M, [p, q], .019, .010, { lato: l });
    chiodi(M); for (const v of [c - W0 * .5, d + W0 * .45]) rivetti(M, P(a, v, .019), P(b, v, .019), n, .085, .009); for (const u of [a - O * .7, b + O * .9]) rivetti(M, P(u, .2, .019), P(u, .8, .019), n, .085, .009);
    // visiera: sopra chi guida è alzata, dall'altra parte è mezza calata e si guarda dalla fessura
    const an = s > 0 ? .10 : -.95, W = [0, Math.sin(an), Math.cos(an)], o = [.345, 1.888, .545]; grafite(M, .10, 1.15); lastra(M, [[-.29, .012], [.29, .012], [.29, .20], [.24, .25], [-.24, .25], [-.29, .20]], .012, o, [-1, 0, 0], W, { sotto: true, buchi: [rett(-.19, .19, .105, .140)], smusso: .004, riv: .145, mg: .022, rr: .0095, mat: chiodi }); scuro(M, .3); asta(M, [.075, 1.890, .543], [.615, 1.890, .543], .013, 6);
    if (s > 0) for (const x of [.10, .59]) asta(M, V.add(V.add(o, [x - .345, 0, 0]), W, .17), [x, 1.78, .615], .007, 4); });
  M.con(V.add(cab(.5, .5, .06), [-.70, 0, 0]), ruota(-.4636, 0, 0), 1, () => brucia(M, 1, () => grata(M, .62, .50, { det: .5, seme: 6, attacchi: false }))); // grata dal lato del passeggero
  // tergicristallo di un autobus, solo davanti a chi guida
  scuro(M, .3); asta(M, [.36, 1.352, .838], [.52, 1.545, .735], .007, 4); M.gomma(.02); M.tubo([[.40, 1.62, .690], [.52, 1.55, .727], [.64, 1.475, .762]], .008, 4); scuro(M, .2, 1.5); M.tornio([[.022, 0], [.020, .018], [.0003, .022]], 7, [.36, 1.345, .84], [0, .5, .86]);
  // gronda della cabina, specchio di un furgone a destra
  M.due(() => { grafite(M, .20, .75); trave(M, [.3, 1, 2, 3].map(u => V.add(gronda(u), [u > 1 ? .010 : 0, .002, u < 1.5 ? .010 : 0])), .014, .009, { lato: [1, 0, .4] }); }); M.destra(() => M.con([.86, 1.40, .515], ruota(0, -.15, 0), 1, () => brucia(M, .9, () => specchio(M, 'furgone', { corto: true, seme: 4, rotto: true }))));
}

// ------------------------------------------------------------------ cassone: fianchi con il verde della ditta in basso, tetto smussato, passaruota a spigoli
const COL = [ZD - SM, -.74, -.80, -.88, -.97, -1.065, -1.16, -1.26, -1.345, -1.43, -1.515, -1.60, -1.685, -1.77, -1.855, -1.94, -2.04, -2.135, -2.23, -2.325, -2.42, -2.50, -2.58, -2.66, ZR + SM], PASSI = [0, 3, 7, 11, 15, 18, 21, 24];
const FASCE = [[YB, 'v'], [.87, 'v'], [.98, 'v'], [1.09, 'v'], [1.205, 'o'], [1.265, 'v'], [1.285, 'c'], [1.33, 'g'], [1.44, 'g'], [1.56, 'g'], [1.68, 'g'], [YS, '']];
function cassone(M) {
  const pel = { v: [VERDE, .10], o: [OCRA, .16], c: [CREMA, .16], g: [GRAFITE, .07] };
  M.due(s => {
    const G = new Maglia(M, 20), P = (z, y) => [LA - botta(z, y, s), Math.max(bordo(z), y), z], S1 = sezione(SM);
    // le fasce della ditta resistono solo qua e là
    for (let j = 0; j < FASCE.length - 1; j++) { const [y0, k] = FASCE[j], y1 = FASCE[j + 1][0], tinte = [k, k === 'o' ? 'v' : 'g'].map(q => { M.vernice(...pel[q], .6); return [M.col, M.mm]; }); for (let i = 0; i < COL.length - 1; i++) { [M.col, M.mm] = tinte[(k === 'o' || k === 'c') && rum(i * .55 + s * 4, j * .3) < -.02 ? 1 : 0]; G.f([P(COL[i], y0), P(COL[i + 1], y0), P(COL[i + 1], y1), P(COL[i], y1)], [1, 0, 0]); }
      [M.col, M.mm] = tinte[1]; for (const [z, e, n] of [[COL[0], ZD, 1], [COL.at(-1), ZR, -1]]) G.f([P(z, y0), P(z, y1), [LA - SM, y1 > 1.79 ? S1[1][1] : y1, e], [LA - SM, y0, e]], [1, 0, n]); }
    // smusso del tetto e tetto, con le pareti davanti e dietro
    grafite(M, .10, 1.05); const X = [XT, .55, .27, 0], T = (x, z) => [x, YTT + .025 * (1 - (x / XT) ** 2) - .006 * Math.max(0, rum(x * 3, z * 2 + 4)), z];
    for (let q = 0; q < PASSI.length - 1; q++) { const a = COL[PASSI[q]], b = COL[PASSI[q + 1]]; G.f([P(a, YS), P(b, YS), T(XT, b), T(XT, a)], [1, 1, 0]); for (let k = 0; k < 3; k++) G.f([T(X[k], a), T(X[k], b), T(X[k + 1], b), T(X[k + 1], a)], [0, 1, 0]); }
    for (const [z, e, n] of [[COL[0], ZD, 1], [COL.at(-1), ZR, -1]]) { G.f([P(z, YS), T(XT, z), [S1[2][0], S1[2][1], e], [LA - SM, S1[1][1], e]], [1, 1, n]); G.f([T(XT, z), T(.55, z), T(.27, z), T(0, z), [0, S1[3][1], e], [S1[2][0], S1[2][1], e]], [0, 1, n]); G.f([[0, YB, e], [LA - SM, YB, e], [LA - SM, S1[1][1], e], [S1[2][0], S1[2][1], e], [0, S1[3][1], e]], [0, 0, n]); }
    G.fine();
    // vano della ruota
    buio(M); for (let i = 0; i < 5; i++) { const [a, b] = [ARCO[i], ARCO[i + 1]]; M.poli([[LA - .01, a[1], a[0]], [LA - .01, b[1], b[0]], [.66, b[1], b[0]], [.66, a[1], a[0]]], V.sub([0, .62, ZP], [0, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2])); } M.poli(ARCO.map(([z, y]) => [.66, y, z]), [1, 0, 0]);
  });
}

// ------------------------------------------------------------------ corazza dei fianchi: rivetti, strati di lamiera, finestrini con la grata, feritoie, e quello che ci hanno imbullonato sopra
const sulFianco = (M, s, z, y, f, d = 0) => M.con([LA - botta(z, y, s) + d, y, z], SIN, 1, f);
/** Passaruota: il bordo del taglio spostato in fuori di d metri. */
const arcata = d => ARCO.map(([z, y], i) => { const n = [[1, .2], [.95, .5], [.45, 1], [-.45, 1], [-.95, .5], [-1, .2]][i]; return [z + n[0] * d, y + (i === 0 || i === 5 ? 0 : n[1] * d)]; });
const SMU = V.n([XT - LA, YTT - YS, 0]); // salita dello smusso del tetto
function corazza(M) {
  M.due(s => { const su = (z, y, d = 0) => [LA - botta(z, y, s) + d, y, z], fila = (a, b, passo = .088) => { const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / passo); for (let i = 0; i <= n; i++) { const z = mix(a[0], b[0], i / n), y = mix(a[1], b[1], i / n); if (y > bordo(z) + .06) rivetto(M, su(z, y), [1, 0, 0], .0115, i * .37); } };
    chiodi(M); fila([-.69, 1.765], [-2.71, 1.765]); fila([-.69, 1.365], [-2.71, 1.365]); fila([-.685, 1.45], [-.685, 1.70]); fila([-2.715, .84], [-2.715, 1.70]); fila([-2.27, .84], [-2.27, 1.17]); fila([-2.35, .795], [-2.66, .795]);
    const sm_ = (z, t) => [mix(LA, XT, t), mix(YS, YTT, t), z]; for (let i = 0; i <= 22; i++) rivetto(M, sm_(mix(-.70, -2.70, i / 22), .88), [.81, .585, 0], .0115, i * .37);
    // lastre in più sullo smusso del tetto, una sopra l'altra: da lì sparano quelli in cima alla gola
    for (const [z0, z1, k, h] of s > 0 ? [[-1.12, -1.86, 1.35, .004], [-1.78, -2.56, .85, .015]] : [[-.72, -1.50, .9, .004], [-1.42, -1.98, 1.4, .015]]) { grafite(M, .10, k); lastra(M, [[-z0, .045], [-z1, .045], [-z1, .245], [-z1 - .05, .270], [-z0, .270]], .010, V.add([LA, YS, 0], [.811, .584, 0], h), [0, 0, -1], SMU, { smusso: .0035, riv: .13, mg: .024, rr: .0105, mat: chiodi }); }
    // gocciolatoio
    grafite(M, .20, .8); trave(M, [[LA + .010, YS + .002, ZD - .05], [LA + .010, YS + .002, ZR + .05]], .022, .009, { lato: [1, 0, 0] }); trave(M, [[LA + .029, YS + .012, ZD - .05], [LA + .029, YS + .012, ZR + .05]], .003, .012, { lato: [1, 0, 0] });
    // segni delle pallottole di chi ci ha provato
    for (const [z, y] of s > 0 ? [[-1.86, 1.42], [-2.42, 1.12], [-2.56, .93], [-1.09, 1.66]] : [[-1.02, 1.66], [-2.29, 1.70], [-2.27, 1.40], [-.80, 1.70]]) colpo(M, su(z, y), [1, 0, 0], .014 + .005 * Math.abs(Math.sin(z * 9)));
    // passaruota: a sinistra un battistrada tagliato e imbullonato, a destra la lamiera di prima
    const P = s > 0 ? morbida(arcata(.004).map(([z, y]) => [0, y, z]), 4).map(p => [p[2], p[1]]) : arcata(.004), n = P.length - 1, nor = i => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)]; return V.n([0, a[0] - b[0], b[1] - a[1]]); };
    if (s > 0) { M.gomma(.030, .88); const f = (i, x, d) => V.add([x, P[i][1], P[i][0]], nor(i), d); M.griglia((i, j) => f(i, [.985, 1.0, 1.125, 1.150, 1.155][j], [.004, .022, .022, .008, -.030][j]), n, 4, { gira: true }); M.gomma(.034, .9); for (let i = 0; i < n; i++) for (const k of [0, 1]) { const q = (i + (k ? .55 : .05)), a = Math.min(n - 1, Math.floor(q)), t = q - a, c = V.mix(f(a, k ? 1.10 : 1.045, .026), f(a + 1, k ? 1.10 : 1.045, .026), t); M.con(c, versoY(nor(a)), 1, () => cassa6(M, [0, 0, 0], [.022, .009, .030], ruota(0, k ? .5 : -.5, 0))); }
      chiodi(M); for (let i = 1; i < n; i += 2) dado(M, f(i, 1.012, .022), nor(i), .015); }
    else { grafite(M, .20, 1.1); M.griglia((i, j) => { const p = P[Math.min(5, Math.floor((i + 1) / 2))]; return V.add([[.985, 1.02, 1.135, 1.152, 1.152][j], p[1], p[0]], nor(Math.min(5, Math.floor((i + 1) / 2))), [.002, .014, .014, .006, -.034][j]); }, 9, 4, { gira: true }); chiodi(M); for (let i = 0; i < 5; i++) for (const t of [.22, .78]) { const m = V.n([0, P[i][0] - P[i + 1][0], P[i + 1][1] - P[i][1]]); dado(M, V.add([1.045, mix(P[i][1], P[i + 1][1], t), mix(P[i][0], P[i + 1][0], t)], m, .013), m, .014); } }
  });
  // sinistra: finestrino, feritoia, cassette di sicurezza; dietro alle canne una lastra che ripara dal calore
  sulFianco(M, 1, -1.44, 1.575, () => finestrino(M, .46, .15, 3)); sulFianco(M, 1, -1.845, 1.55, () => feritoia(M, 1.25)); sulFianco(M, 1, -2.31, 1.57, () => cassettiera(M, 4, 2, .165, .150, 6)); grafite(M, .24, .8); lastra(M, [[.665, 1.34], [1.02, 1.34], [1.02, 1.76], [.665, 1.76]], .010, [LA + .008, 0, 0], ...FI, { smusso: .003, riv: .12, mg: .022, rr: .010, mat: chiodi });
  numero(M, (u, w) => [LA + .001 - botta(-2.49 - u, 1.06 - w, 1), 1.06 - w, -2.49 - u], '31', 0, 0, .20, [1, 0, 0], CREMA);
  // i portoni sfondati si contano: una tacca di vernice con il dito per ognuno
  M.vernice([.19, .17, .13], .12, .7); for (let k = 0; k < 13; k++) { const g = Math.floor(k / 5), z = -2.335 - (k % 5) * .022 - g * .125, st = .006 * Math.sin(k * 5.3), y = .865, q = (a, b) => [LA + .0025 - botta(a, b, 1), b, a]; if (k % 5 === 4) M.poli([q(z + .096, y - .026), q(z + .096, y - .018), q(z + .008, y + .030), q(z + .008, y + .022)], [1, 0, 0]); else M.poli([q(z + .0035, y - .034), q(z - .0035, y - .034), q(z - .003 + st, y + .036), q(z + .0035 + st, y + .036)], [1, 0, 0]); }
  // destra: la sponda di un pick-up chiude il buco dell'ultima rapina. Abbassata fa da banco da lavoro
  M.con([-LA - .046, 1.325, -1.655], ruota(0, Math.PI / 2, 0), 1, () => brucia(M, .60, () => sponda(M, { l: 1.17, h: .45, seme: 3, catene: false, ammacca: .6 }), 2)); M.destra(() => { scuro(M, .35); for (const z of [-1.04, -2.27]) { lastra(M, rett(-z - .030, -z + .030, 1.385, 1.735), .010, [LA + .018, 0, 0], ...FI, { smusso: .003 }); for (const y of [1.43, 1.69]) dado(M, [LA + .028, y, z], [1, 0, 0], .018); } for (const y of [1.46, 1.66]) cassa6(M, [LA + .066, y, -2.235], [.020, .022, .030]); sulFianco(M, -1, -2.52, 1.40, () => { /* dietro alla rastrelliera c'è la lamiera nuda */ }); });
  // rastrelliera d'angolare con due taniche: sopra l'acqua, sotto la benzina
  M.destra(() => { scuro(M, .35, .9); for (const z of [-2.325, -2.705]) { cassa6(M, [LA + .010, 1.275, z], [.012, .475, .016]); cassa6(M, [LA + .178, 1.275, z], [.006, .475, .016]); } for (const y of [.812, 1.268]) { cassa6(M, [LA + .095, y, -2.515], [.092, .008, .200]); cassa6(M, [LA + .180, y + .13, -2.515], [.005, .012, .195]); } cuoio(M); for (const y of [1.075, 1.535]) trave(M, [[LA + .006, y, -2.330], [LA + .10, y + .004, -2.322], [LA + .186, y, -2.345], [LA + .189, y, -2.515], [LA + .186, y, -2.690], [LA + .10, y + .004, -2.708], [LA + .006, y, -2.700]], .018, .003, { lato: [0, 1, 0], tappi: false }); });
  tanica(M, [-LA - .094, 1.022, -2.515], ruota(0, .02, 0), ROSSO, .10); tanica(M, [-LA - .094, 1.478, -2.515], ruota(0, -.02, .01), V.per(GRAFITE, 1.5), .10); M.vernice([.21, .20, .17], .06, .6); M.poli([[-.095, -.05], [.095, -.05], [.095, .02], [-.095, .02]].map(([z, y]) => [-LA - .1765, 1.45 + y, -2.515 + z]), [-1, 0, 0]);
}

// ------------------------------------------------------------------ coda: la porta tonda di un caveau montata come portellone
const CV = [.04, 1.42, -2.968];
function caveau(M) {
  // il suo telaio: una piastra saldata sul fondo del cassone, con la cima ad arco che sale oltre il tetto e due fazzoletti che la reggono
  const R = .872, a0 = Math.asin((2.02 - CV[1]) / R), arco = tratti(14).map(t => { const a = mix(a0, Math.PI - a0, t); return [CV[0] + Math.cos(a) * R, CV[1] + Math.sin(a) * R]; }), C = [[-.955, .74], [.955, .74], [.955, 1.79], [.80, 2.005], ...arco, [-.80, 2.005], [-.955, 1.79]], zt = ZR - .040;
  grafite(M, .10, .82); lastra(M, C.map(([x, y]) => [-x, y]).reverse(), .038, [0, 0, ZR], ...CO, { smusso: .010, sotto: true, riv: .105, mg: .030, rr: .014, mat: chiodi }); for (const x of [-.42, .50]) { grafite(M, .12, 1.2); lastra(M, [[0, 0], [.24, 0], [.24, .03], [.03, .19], [0, .19]], .014, [x, 2.055, ZR], [0, 0, 1], [0, 1, 0], { sotto: true, smusso: .003 }); }
  // la fessura attorno alla porta è nera di grasso, che cola giù dai riscontri
  buio(M); M.griglia((i, j) => { const a = i / 40 * 6.28318, r = [.70, .792][j]; return [CV[0] - Math.cos(a) * r, CV[1] + Math.sin(a) * r, zt]; }, 40, 1);
  M.con(CV, DIE, 1, () => portaTonda(M)); const r = caso(5);
  // riscontri: forcelle saldate al telaio, dove entrano i chiavistelli quando si gira il volante
  for (const g of PERNI) { const a = Math.PI - g, e = [Math.cos(a), Math.sin(a), 0], l = [-e[1], e[0], 0], pz = (c, U, V_, u, v, n) => M.poli([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => V.add(V.add(c, U, x * u), V_, y * v)), n), D = [0, 0, -1]; scuro(M, .45, 1.1 + .6 * r()); for (const k of [-1, 1]) { const c = V.add(V.add([CV[0], CV[1], zt - .036], e, .832), l, k * .051); pz(V.add(c, l, k * .009), e, D, .032, .040, V.per(l, k)); pz(V.add(c, l, -k * .009), e, D, .032, .040, V.per(l, -k)); pz(V.add(c, D, .040), e, l, .032, .009, D); pz(V.add(c, e, .032), D, l, .040, .009, e); }
    if (e[1] < .5) { M.mat([.018, .015, .012], .30, .2, 0, TIPO.GOMMA); const p = V.add([CV[0], CV[1], zt - .0015], e, .862), h = .07 + .16 * r(), w = .012 + .010 * r(); if (Math.abs(p[0]) < .93 && p[1] - h > .76) M.poli([[p[0] - w, p[1], p[2]], [p[0] + w, p[1], p[2]], [p[0] + w * .3, p[1] - h, p[2]], [p[0] - w * .2, p[1] - h, p[2]]], D); } }
  // la cerniera poggia su due spessori di trave saldati allo spigolo
  scuro(M, .4, 1.3); for (const y of [CV[1] - .27, CV[1] + .27]) M.scatola([-.905, y, zt - .066], [.046, .085, .068], .010);
}
/** Quello che sta attorno alla porta: fanali spaiati, maniglie per salire, gradino, guardrail, gancio e catene. */
function coda(M) {
  const zt = ZR - .038; M.con([.880, .985, zt - .004], null, .92, () => brucia(M, .4, () => fanaleDi(M, 'autobus', { nudo: true }))); M.con([-.885, .965, zt - .004], null, 1, () => brucia(M, .7, () => fanaleDi(M, 'campagna', { nudo: true })));
  // staffe di tondino per arrampicarsi sul tetto, lucide in mezzo
  for (const y of [1.30, 1.56, 1.80]) { nuda(M); M.tubo([[.958, y, -2.62], [1.035, y, -2.63], [1.035, y, -2.83], [.958, y, -2.835]], .012, 6); }
  // paraurti: due nastri di guardrail piegati attorno agli spigoli, e in mezzo il gradino di lamiera bugnata
  M.con([.893, .60, -2.78], ruota(0, .675, 0), 1, () => brucia(M, .55, () => guardrail(M, 1.15, { piega: 1.35, taglio: true, seme: 5, storto: .35 }), 3)); M.con([-.893, .60, -2.78], ruota(0, Math.PI - .675, 0), 1, () => brucia(M, .7, () => guardrail(M, 1.10, { piega: 1.30, taglio: true, seme: 9, storto: .5 }), 4));
  scuro(M, .25, 1.4); M.scatola([0, .625, -3.00], [.415, .012, .155], .005); M.scatola([0, .595, -3.150], [.415, .040, .008], .004); nuda(M); for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) M.poli([[-.022, 0], [0, -.008], [.022, 0], [0, .008]].map(([a, b]) => { const g = (i + k) % 2 ? .7 : -.7; return [-.36 + i * .09 + a * Math.cos(g) - b * Math.sin(g), .6385, -2.90 - k * .066 + a * Math.sin(g) + b * Math.cos(g)]; }), [0, 1, 0]);
  scuro(M, .4); M.due(() => { trave(M, [[.36, .70, -2.76], [.36, .60, -2.90], [.36, .585, -3.13]], .022, .030); trave(M, [[.39, .74, -2.70], [.62, .60, -2.98]], .020, .034); }); M.scatola([0, .555, -3.02], [.06, .055, .11], .012); nuda(M); M.tubo(morbida([[0, .56, -3.12], [0, .56, -3.19], [0, .525, -3.235], [0, .475, -3.225], [0, .460, -3.17], [0, .478, -3.145]], 2), t => .026 - .010 * t, 6);
  M.ferro(.25, [.15, .143, .132]); catenella(M, [[.60, .52, -3.03], [.42, .37, -3.09], [.20, .40, -3.15], [.02, .50, -3.19]], .012); catenella(M, [[-.02, .50, -3.19], [-.22, .39, -3.15], [-.40, .48, -3.12]], .012); M.due(() => M.tubo([[.60, .56, -3.02], [.62, .52, -3.05], [.60, .485, -3.03], [.58, .52, -3.01], [.60, .56, -3.02]], .010, 5));
}

// ------------------------------------------------------------------ muso: cofano tagliato attorno al V8, calandra di lame verticali davanti al radiatore di un camion
function cofano(M) {
  const zz = [.86, 1.0, 1.25, 1.5, 1.75, 1.97, 2.16, ZM], H = .345, sega = (a, b) => .014 * rum(a * 13, b * 11 + 3) + .008 * rum(a * 31, b * 29), G = new Maglia(M, 20);
  const X = z => { const w = largC(z); return [-w, -(w - .11), -H, -.17, 0, .17, H, w - .11, w]; }, P = (i, k) => { const z = zz[k], x = X(z)[i], bx = i === 2 || i === 6, bz = k === 1 || k === 5, dentro = i > 1 && i < 7 && k > 0 && k < 6, X1 = x + (dentro && bx ? sega(z * 3, i) : 0), Z1 = z + (dentro && bz ? sega(x * 3, k + 5) : 0); return [X1, cofY(X1, z), Z1]; };
  grafite(M, .12, 1.05); for (let i = 0; i < 8; i++) for (let k = 0; k < 7; k++) if (!(i > 1 && i < 6 && k > 0 && k < 5)) G.f([P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1)], [0, 1, 0]); G.labbro(0, .007); G.fine();
  M.due(() => { const K = new Maglia(M, 20), Z = [.78, 1.0, 1.2, 1.42, 1.65, 1.88, 2.1, ZM], giu = z => .80 + .26 * Math.exp(-(((z - 1.64) / .40) ** 6)), Q = (z, t) => { const w = largC(z); return [w + .012 * t, mix(cofY(w, z), giu(z), t), z]; }; grafite(M, .14, .85); for (let k = 0; k < 7; k++) for (const [a, b] of [[0, .5], [.5, 1]]) K.f([Q(Z[k], a), Q(Z[k + 1], a), Q(Z[k + 1], b), Q(Z[k], b)], [1, 0, 0]); K.labbro(0, .006); K.fine();
    // cinghie di cuoio con la fibbia: tengono il cofano
    for (const z of [1.12, 2.06]) { const w = largC(z), y = cofY(w, z); cuoio(M); trave(M, [[w + .022, y - .20, z], [w + .020, y - .02, z], [w - .02, y + .012, z], [w - .11, cofY(w - .11, z) + .010, z], [w - .17, cofY(w - .17, z) + .007, z]], .020, .0035, { lato: [0, 0, 1] }); ottone(M, .2); cassa6(M, [w + .026, y - .11, z], [.005, .022, .026]); } });
  grafite(M, .14, 1.2); lastra(M, [[-.525, .78], [.525, .78], [.525, 1.17], [.41, 1.245], [-.41, 1.245], [-.525, 1.17]], .022, [0, 0, ZM - .005], ...FR, { buchi: [rett(-.38, .38, .85, 1.185)], riv: .10, mg: .035, mat: chiodi });
  M.con([0, 1.01, ZM - .075], null, 1, () => brucia(M, .9, () => radiatore(M, .78, .46, { det: .5, manicotti: false }))); // lame: foglie di balestra saldate in piedi, una l'ha persa e una è piegata
  for (let k = 0; k < 9; k++) { if (k === 6) continue; const x = -.34 + k * .085, b = k === 2 ? .022 : 0; M.ferro(.18, V.per([.16, .152, .14], .85 + .3 * ((k * .618) % 1)), .45); trave(M, [[x, .815, ZM + .034], [x + b, 1.02, ZM + .046 - b], [x, 1.215, ZM + .028]], .007, .026, { lato: [1, 0, 0] }); } cordone(M, [[-.36, .822, ZM + .020], [.36, .822, ZM + .020]], .009); cordone(M, [[-.36, 1.208, ZM + .020], [.36, 1.208, ZM + .020]], .009);
}
function motore(M) {
  M.con([0, .885, 1.47], null, 1.1, () => {
    M.ferro(.3, [.14, .135, .125], .55); cassa6(M, [0, .16, 0], [.17, .17, .37]); M.ferro(.15, [.26, .25, .23], .42); M.scatola([0, .385, 0], [.085, .05, .32], .015); M.scatola([0, .432, .155], [.062, .022, .070], .008); M.scatola([0, .432, -.150], [.055, .022, .130], .008); M.gomma(.035, .5); M.tornio([[.040, 0], [.046, .02], [.046, .065], [.026, .085], [.0003, .09]], 9, [.02, .43, -.335], [0, 1, 0]);
    M.due(q => { const R = ruota(0, 0, -.74), T = (x, y, z) => V.add([.055, .235, 0], R([x, y, z])); M.ferro(.3, [.15, .143, .133], .55); cassa6(M, T(0, .11, 0), [.085, .11, .345], R); M.ferro(.2, [.24, .23, .215], .45); M.scatola(T(0, .245, 0), [.095, .035, .355], .010, R); grafite(M, .02, .8); M.scatola(T(0, .307, 0), [.068, .036, .335], .022, R); lucido(M); for (let k = 0; k < 4; k++) cassa6(M, T(-.036 + k * .024, .344, 0), [.0045, .006, .285], R); for (const z of [-.31, .31]) dado(M, T(0, .343, z), R([0, 1, 0]), .016);
      if (q > 0) { lucido(M); M.tornio([[.022, 0], [.022, .022], [.030, .024], [.030, .038], [.0003, .042]], 9, T(0, .34, .20), R([0, 1, 0])); } M.gomma(.05, .5); for (let k = 0; k < 4; k++) { const z = -.24 + k * .16; M.tubo([T(.10, .245, z), T(.145, .29, z), T(.10, .375, z * .92), T(-.05, .345, z * .75 - .04), [.03, .515, -.325]], .0075, 4, { aperto: true }); } }); });
  // filtro tondo con il coperchio lucidato a mano, e tre trombette nude
  M.stoffa([.24, .18, .10]); M.tornio([[.121, .014], [.123, .04], [.121, .070]], 16, [0, 1.38, 1.64], [0, 1, 0]); scuro(M, .2, 1.4); M.tornio([[.10, 0], [.137, 0], [.141, .010], [.128, .018]], 18, [0, 1.38, 1.64], [0, 1, 0]); lucido(M); M.tornio([[.128, .068], [.141, .076], [.136, .088], [.05, .097], [.0003, .098]], 18, [0, 1.38, 1.64], [0, 1, 0]); ottone(M); dado(M, [0, 1.478, 1.64], [0, 1, 0], .018);
  for (let k = 0; k < 3; k++) { const o = [k % 2 ? .035 : -.035, 1.375, 1.24 + k * .064]; lucido(M); M.tornio([[.026, 0], [.028, .045], [.047, .080], [.050, .076]], 9, o, [0, 1, 0]); buio(M); M.tornio([[.042, .072], [.024, .045], [.0003, .042]], 9, o, [0, 1, 0]); }
}

// ------------------------------------------------------------------ maglio battipalo: la mazza scorre ancora fra le guide della sua torre, coricate; due molle di vagone la rimandano avanti
const MAZZA = [[.50, .46], [.575, .52], [.575, .585], [.415, .585], [.415, .825], [.575, .825], [.575, .97], [.50, 1.04]].flatMap((p, i, t) => i < 7 ? [p] : [p, ...[...t].reverse().map(([x, y]) => [-x, y])]);
function maglio(M) {
  const Y = .75, G = new Maglia(M, 25), Z = [0, 0, 1], anello = (z, d) => (d ? rientra(MAZZA, d) : MAZZA).map(([x, y]) => [x, y + .004 * rum(x * 3, z * 5), z]);
  // le guide: due travi a doppia T imbullonate ai longheroni, con il ferro lucido dove striscia la mazza
  grafite(M, .22, 1.1); M.due(() => putrella(M, [.47, .705, 2.05], [.47, .705, 3.04], .11, .20, [0, 1, 0], .022)); nuda(M); M.due(() => { M.poli([[.420, .8065, 2.46], [.520, .8065, 2.46], [.520, .8065, 2.66], [.420, .8065, 2.66]], [0, 1, 0]); M.scatola([.47, .705, 3.050], [.062, .112, .012], .004); }); chiodi(M); M.due(() => { for (const z of [2.10, 2.20, 2.30]) for (const y of [.665, .745]) dado(M, [.482, y, z], [1, 0, 0], .018); });
  // la mazza: blocco fuso con le scanalature per le guide, poi il collo e la testa a otto facce che batteva sui pali. Del giallo di cantiere restano le macchie
  M.vernice(OCRA, .06, .6); const R = [[2.64, .032], [2.672, 0], [2.74, 0], [2.80, 0], [2.865, 0], [2.93, 0], [2.965, .036]].map(([z, d]) => anello(z, d)); for (let k = 0; k < 6; k++) G.fra(R[k], R[k + 1], p => [p[0], p[1] - Y, 0], true); G.piano(R[0].map(p => [p[0], p[1]]), [], q => [q[0], q[1], 2.64], [0, 0, -1]); G.piano(R[6].map(p => [p[0], p[1]]), [], q => [q[0], q[1], 2.965], Z); brucia(M, .80, () => G.fine(), 6);
  const lati = [[1, -1, 0], [1, 1, 1], [-1, 1, 0], [-1, -1, 1]], contorno = (a, b, c, n = 4) => { const V8 = lati.flatMap(([x, y, g]) => g ? [[x * a, y * (b - c)], [x * (a - c), y * b]] : [[x * (a - c), y * b], [x * a, y * (b - c)]]), o = []; V8.forEach((p, i) => { const q = V8[(i + 1) % 8]; for (let k = 0; k < n; k++) o.push([mix(p[0], q[0], k / n), mix(p[1], q[1], k / n)]); }); return o; }, H = new Maglia(M, 24);
  // la faccia che batte: spianata dal mestiere, con le ammaccature dei pali e dei portoni
  const BOTTE = [[-.30, .10, .105, .034], [.02, -.06, .135, .026], [.33, .06, .090, .030], [.20, -.17, .075, .024], [-.17, -.17, .085, .026], [.12, .16, .070, .020], [-.43, -.06, .060, .022]], fz = (x, y) => { let z = 3.150 + .005 * rum(x * 6, y * 7); for (const [a, b, r, h] of BOTTE) { const d = Math.hypot(x - a, (y - b) * 1.15) / r; z += -h * Math.exp(-d * d * 1.6) + h * .28 * Math.exp(-(((d - 1.25) / .3) ** 2)); } return z; };
  const T = [[2.955, .425, .205, .09], [3.000, .425, .205, .09], [3.010, .528, .280, .135], [3.118, .538, .288, .140], [3.146, .512, .262, .132]].map(([z, a, b, c], j) => contorno(a, b, c).map(([x, y], i) => { const g = j < 2 ? 1 : 1 + .010 * rum(i * .9, j * .3 + 3), sbecco = j > 2 ? Math.max(0, rum(i * 1.31, 4.2) - .22) * .060 : 0; return [x * g * (1 - sbecco), Y + y * g * (1 - sbecco), z - sbecco * .5]; }));
  for (const k of [.90, .74, .58, .42, .24, 0]) T.push(contorno(.512, .262, .132).map(([x, y]) => [x * k, Y + y * k, fz(x * k, y * k)]));
  M.ferro(.20, [.105, .098, .088], .55); for (let j = 0; j < T.length - 1; j++) H.fra(T[j], T[j + 1], j > 3 ? Z : p => [p[0], p[1] - Y, j < 3 ? -.2 : .2], true);
  H.fine((p, c, m) => { const x = Math.abs(p[0]), y = Math.abs(p[1] - Y), orlo = p[2] > 3.09 && Math.max(x / .536, y / .286, (x + y) / .682) > .92, faccia = !orlo && p[2] > 3.05 && Math.max(x / .5, y / .26) < .95, f = faccia ? sm(3.150, 3.158, p[2]) : 0; return orlo ? [[.42, .405, .375], [.25, .97, .02, TIPO.FERRO]] : [V.per(c, faccia ? .62 + 1.1 * f + .22 * rum(p[0] * 6, p[1] * 7) : p[2] < 3.02 ? .55 : .85), [faccia ? mix(.60, .36, f) : .6, .85, faccia ? .30 - .25 * f : .45, TIPO.FERRO]]; });
  // cerchione di ferro calzato a caldo: tiene insieme la testa da quando si è crepata
  { const q = new Maglia(M, 24), C = [[3.036, .534, .284, .137], [3.036, .558, .308, .147], [3.088, .558, .308, .147], [3.088, .536, .286, .139]].map(([z, a, b, c]) => contorno(a, b, c, 1).map(([x, y]) => [x, Y + y, z])); M.ferro(.42, [.075, .066, .058], .62); for (let j = 0; j < 3; j++) q.fra(C[j], C[j + 1], j === 1 ? p => [p[0], p[1] - Y, 0] : [0, 0, j - 1], true); q.fine(); chiodi(M); for (const x of [-.27, 0, .27]) dado(M, [x, Y + .310, 3.062], [0, 1, 0], .019); M.due(() => { for (const y of [-.08, .08]) dado(M, [.560, Y + y, 3.062], [1, 0, 0], .019); }); }
  // crepe e cordoni di saldatura sulla faccia, da quando l'hanno rifatta
  buio(M); for (const P of [[[.15, .02], [.24, .09], [.36, .13], [.47, .11]], [[-.08, -.10], [-.20, -.06], [-.25, -.14], [-.34, -.20]]]) for (let k = 0; k < 3; k++) for (let e = 0; e < 3; e++) { const a = V.mix([...P[k], 0], [...P[k + 1], 0], e / 3), b = V.mix([...P[k], 0], [...P[k + 1], 0], (e + 1) / 3), w = .0065 - .0014 * (k + e / 3), v = ([x, y], s) => [x, Y + y + s, fz(x, y + s) + .004]; M.poli([v(a, -w), v(b, -w), v(b, w), v(a, w)], Z); }
  M.ferro(.15, [.16, .150, .135], .45); for (const L of [[[-.38, .17], [-.30, .19], [-.20, .18], [-.12, .15]], [[.40, -.10], [.33, -.13], [.27, -.12]]]) cordone(M, L.map(([x, y]) => [x, Y + y, fz(x, y) + .003]), .012);
  // staffe che la tengono sulle guide, occhiello del sollevamento con il suo grillo, il peso segnato dal cantiere
  M.due(() => { for (const z of [2.72, 2.89]) { scuro(M, .35, 1.3); M.scatola([.588, .705, z], [.013, .172, .045], .004); chiodi(M); for (const y of [.555, .855]) dado(M, [.600, y, z], [1, 0, 0], .017); } });
  scuro(M, .25, 1.6); lastra(M, [[-.085, 0], [.085, 0], [.060, .085], [.030, .118], [-.030, .118], [-.060, .085]], .040, [-.020, 1.036, 2.735], [0, 0, 1], [0, 1, 0], { buchi: [cerchio(.024, 8, 0, .072)], sotto: true, filo: false }); M.tubo([[.034, 1.108, 2.735], [.036, 1.16, 2.70], [0, 1.185, 2.68], [-.036, 1.16, 2.70], [-.034, 1.108, 2.735]], .011, 5);
  numero(M, (u, w) => [u, 1.043, 2.880 + w], '650', 0, 0, .10, [0, 1, 0], CREMA); M.ferro(.25, [.15, .143, .132]); catenella(M, [[0, 1.165, 2.68], [.10, 1.02, 2.56], [.27, 1.03, 2.40]], .009);
  // traversa e molle di vagone, con il perno in mezzo
  scuro(M, .4); M.scatola([0, .78, ZM + .050], [.545, .165, .026], .008); chiodi(M); M.due(() => { for (const y of [.68, .88]) dado(M, [.50, y, ZM + .076], [0, 0, 1], .018); M.vernice([.030, .032, .034], .12, .42); const n = 30; M.tubo(Array.from({ length: n + 1 }, (_, i) => { const a = i / n * 3 * 6.28318; return [.235 + Math.cos(a) * .098, .80 + Math.sin(a) * .098, mix(ZM + .10, 2.630, i / n)]; }), .021, 5); nuda(M); asta(M, [.235, .80, ZM + .07], [.235, .80, 2.65], .034, 7); });
  // ali di guardrail: riparano le ruote davanti da quello che la mazza butta di lato
  M.due(s => { M.con([.905, .72, 2.68], ruota(0, -.617, 0), 1, () => brucia(M, s > 0 ? .55 : .75, () => guardrail(M, s > 0 ? .98 : .88, { piega: s > 0 ? .55 : .35, taglio: true, seme: s > 0 ? 4 : 7, storto: s > 0 ? .5 : .9 }), 3 + s)); scuro(M, .4); asta(M, [.50, .705, 2.40], [.93, .74, 2.60], .024, 6); asta(M, [.50, .705, 2.62], [.79, .74, 2.80], .024, 6); });
}

// ------------------------------------------------------------------ scarichi: tre per parte escono dal cofano e passano sotto le portiere. A sinistra due salgono in canne alte e lucide, gli altri si fermano davanti al passaruota
const TUBI = [[[.50, 1.06, 1.26], [.72, 1.08, 1.20], [.90, 1.02, 1.04], [.99, .90, .86], [1.0, .745, .66], [1.0, .735, -.20], [1.015, .82, -.42], [1.055, 1.04, -.58], [1.095, 1.24, -.67]], [[.52, 1.02, 1.10], [.72, 1.03, 1.04], [.90, .95, .90], [.99, .80, .74], [1.0, .650, .56], [1.0, .642, -.32], [1.015, .72, -.55], [1.06, .93, -.71], [1.105, 1.12, -.81]], [[.54, .98, .95], [.72, .98, .89], [.90, .88, .78], [.99, .71, .62], [1.0, .556, .46], [1.0, .550, -.44], [1.015, .62, -.67], [1.065, .82, -.84], [1.115, 1.00, -.95]]];
const XK = 1.108, CANNE = [{ z: -.700, y: 3.08, T: [...TUBI[0].slice(0, 5), [1.0, .735, -.26], [1.03, .795, -.50], [1.088, .97, -.655], [XK, 1.20, -.700]] }, { z: -.852, y: 2.86, T: [...TUBI[1].slice(0, 5), [1.0, .642, -.38], [1.03, .705, -.63], [1.09, .89, -.80], [XK, 1.18, -.852]] }];
function scarichi(M) {
  const bocca = (c, d, r) => { buio(M); M.tornio([[r, 0], [r * .8, -.03], [.0003, -.035]], 7, c, d); };
  const corto = (T, k) => { const c = morbida(T, 3), n = c.length; M.ferro(.24 + .10 * k, [.18, .155, .13], .5); M.tubo(c.slice(0, n - 7), .044, 7, { aperto: true }); M.caldo([.10, .085, .075]); M.tubo(c.slice(n - 8), t => .044 + .009 * sm(.55, 1, t), 8, { aperto: true }); bocca(c[n - 1], V.n(V.sub(c[n - 1], c[n - 2])), .050); };
  M.destra(() => TUBI.forEach(corto)); corto(TUBI[2], 2);
  for (const { z, y, T } of CANNE) {
    const c = morbida(T, 3), n = c.length; M.ferro(.28, [.18, .155, .13], .5); M.tubo(c.slice(0, n - 8), .044, 7, { aperto: true }); M.stoffa([.125, .105, .080], .95); M.tubo(c.slice(n - 9), t => .050 + .004 * Math.abs(Math.sin(t * 25)), 7, { aperto: true }); // la curva è fasciata di nastro d'amianto
    // la canna: acciaio lucidato, azzurro e bruno dove scalda, nero in cima; la bocca è tagliata di sbieco
    const giro = (q, h, f) => M.griglia((i, j) => { const a = i / 14 * 6.28318, [r, w] = q[j], p = [XK - Math.sin(a) * r, w + (f ? f(a, j) : 0), z - Math.cos(a) * r]; return p; }, 14, q.length - 1, { chiusa: true, ...h }), LU = [.56, .54, .50], tinta = w => w < y - .95 ? LU : V.mix(V.mix(LU, [.34, .235, .13], sm(y - .95, y - .66, w)), [.085, .080, .095], sm(y - .72, y - .46, w));
    const Q = [[.050, 1.15], [.064, 1.17], [.064, 1.225], [.056, 1.24], [.056, 1.65], [.056, y - .95], [.056, y - .80], [.056, y - .66], [.056, y - .50], [.064, y - .485], [.064, y - .43], [.056, y - .415]]; lucido(M); giro(Q, { colore: (i, j) => V.per(tinta(Q[j][1]), .92 + .10 * Math.sin(i * 1.9 + j)) }); M.caldo([.030, .028, .027], .6); giro([[.056, y - .42], [.056, y - .16], [.057, y]], {}, (a, j) => j === 2 ? .055 * Math.cos(a) : 0); buio(M); giro([[.057, y], [.047, y - .10], [.002, y - .11]], {}, (a, j) => j ? .055 * Math.cos(a) * .5 : .055 * Math.cos(a));
    // fascette e staffe: una sul fianco, una sulla ringhiera
    for (const h of [1.44, 2.21]) { scuro(M, .3, 1.3); M.tornio([[.057, -.016], [.068, -.016], [.068, .016], [.057, .016]], 10, [XK, h, z], [0, 1, 0]); if (h < 2) { trave(M, [[LA + .012, h, z + .03], [XK - .05, h, z + .03]], .012, .006); lastra(M, rett(-z - .05, -z + .05, h - .035, h + .035), .008, [LA + .018, 0, 0], ...FI, { smusso: .002 }); } else asta(M, [XK - .05, h, z], [.80, 2.212, z], .011, 5); chiodi(M); dado(M, [XK + .067, h, z], [1, 0, 0], .012); }
  }
}

// ------------------------------------------------------------------ fianchi davanti: parafanghi e fari di altri mezzi
function griglietta(M, r) { scuro(M, .2, 1.1); for (const x of [-.5, 0, .5]) { const h = Math.sqrt(1 - x * x) * r; M.tubo([[x * r, -h, .012], [x * r, -h * .5, .046], [x * r, h * .5, .046], [x * r, h, .012]], .006, 4, { aperto: true }); } M.tubo([[-r, 0, .012], [-r * .5, 0, .052], [r * .5, 0, .052], [r, 0, .012]], .006, 4, { aperto: true }); }
function fianchi(M) {
  M.con([.92, .62, ZA], null, 1, () => brucia(M, .62, () => parafango(M, 'campagna', { r: .64, largo: .44, da: .42, a: 2.95, seme: 3 }), 2)); M.destra(() => M.con([.92, .62, ZA], null, 1, () => brucia(M, .72, () => parafango(M, 'autocarro', { r: .64, largo: .44, da: .42, a: 2.95, seme: 2 }), 5)));
  // fari a lampadina: ognuno viene dallo stesso mezzo del suo parafango, con una griglia contro i sassi
  M.con([.655, 1.175, ZM + .02], ruota(.02, .05, 0), 1, () => { brucia(M, .55, () => faroDi(M, 'campagna', { seme: 2 }), 1); griglietta(M, .118); }); M.con([-.665, 1.19, ZM + .05], ruota(.03, -.04, 0), 1, () => { faroDi(M, 'autocarro', { seme: 3 }); griglietta(M, .132); }); scuro(M, .4); asta(M, [.50, 1.10, ZM - .06], [.68, 1.12, ZM - .05], .016, 6); asta(M, [-.50, 1.10, ZM - .06], [-.68, 1.13, ZM - .06], .016, 6); asta(M, [-.665, 1.13, ZM - .06], [-.665, 1.18, ZM - .07], .020, 6);
}
const PF = [XC + .004, 1.362, 0], PW = V.n([-.11, .45, 0]), PN = V.x([0, 0, -1], PW), VETROD = [-.26, .30, .11, .33]; // portiera destra: piano inclinato sopra la cintura, e il suo vetro [davanti, dietro, sotto, sopra]
const POLIZIA = { h: .58, seme: 3 };
function porte(M) {
  // a sinistra la portiera di una pattuglia, con mezza grata: il resto resta aperto per il gomito
  M.con([.855, .80, -.02], null, 1, () => brucia(M, .66, () => portiera(M, 'pattuglia', { ...POLIZIA, specchio: true }), 7)); M.con([.905, 1.485, -.09], ruota(0, Math.PI / 2, 0), 1, () => M.con([0, 0, 0], ruota(-.22, 0, 0), 1, () => brucia(M, 1, () => grata(M, .68, .19, { det: .5, seme: 5, attacchi: false }))));
  // a destra la sua, da blindato: due lastre, vetro piccolo, spioncino, feritoia e tre cerniere da cassaforte
  M.destra(() => {
    verde(M, .10); lastra(M, [[-.505, .84], [-.465, .805], [.55, .805], [.55, 1.352], [-.505, 1.352]], .030, [XC + .004, 0, 0], ...FI, { sotto: true, riv: .092, mg: .024, rr: .0105, mat: chiodi });
    for (const [a, b, c, z0, z1] of [[1.205, 1.265, OCRA, .30, -.541], [1.285, 1.330, CREMA, .496, .02], [1.285, 1.330, CREMA, -.22, -.541]]) { M.vernice(c, .20, .6); M.poli([[XC + .0352, a, z0], [XC + .0352, a, z1], [XC + .0352, b, z1], [XC + .0352, b, z0]], [1, 0, 0]); }
    grafite(M, .08, 1.1); const [a, b, c, d] = VETROD; lastra(M, [[-.505, 0], [.55, 0], [.55, .445], [-.335, .445], [-.475, .14]], .030, PF, [0, 0, -1], PW, { buchi: [rett(a, b, c, d)], sotto: true, riv: .092, mg: .024, rr: .0105, mat: chiodi }); grafite(M, .10, 1.4); lastra(M, rett(a - .045, b + .045, c - .045, d + .045), .022, V.add(PF, PN, .030), [0, 0, -1], PW, { buchi: [rett(a, b, c, d)], smusso: .008, riv: .085, mg: .022, rr: .009, mat: chiodi });
    const N = [1, 0, 0], X = XC + .034; M.con([X, 1.115, .10], SIN, 1, () => { chiodi(M); lastra(M, rett(-.085, .085, -.034, .034), .016, [0, 0, 0], ...FR, { buchi: [rett(-.050, .050, -.013, .013)], filo: false }); buio(M); M.poli(rett(-.052, .052, -.015, .015).map(p => [...p, .004]), [0, 0, 1]); nuda(M); for (const y of [-.026, .026]) M.poli([[-.10, y - .006, .020], [.10, y - .006, .020], [.10, y + .006, .020], [-.10, y + .006, .020]], [0, 0, 1]); grafite(M, .1, 1.3); lastra(M, rett(.052, .135, -.022, .022), .010, [0, 0, .016], ...FR, {}); });
    M.con([X, .985, .33], SIN, 1, () => feritoia(M, .0)); scuro(M, .3); for (const y of [.90, 1.08, 1.27]) { asta(M, [XC + .040, y - .048, .522], [XC + .040, y + .048, .522], .019, 7); cassa6(M, [XC + .038, y, .475], [.007, .030, .040]); }
    lucido(M); M.tornio([[.034, 0], [.034, .018], [.026, .026], [.0003, .027]], 9, [X, 1.115, -.42], N); M.tubo(morbida([[X + .030, 1.115, -.42], [X + .052, 1.10, -.415], [X + .056, 1.02, -.40], [X + .040, .945, -.385]], 2), .0125, 6); // la maniglia, lucida di mani
  });
  // gradini: lamiera forata sopra gli scarichi, che scottano, e staffa più in basso
  M.due(s => { grafite(M, .20, s > 0 ? 1.2 : 1); const z0 = s > 0 ? -.34 : -.30; lastra(M, rett(z0, .24, .915, 1.072), .007, [0, .786, 0], [0, 0, 1], [1, 0, 0], { buchi: Array.from({ length: 10 }, (_, k) => cerchio(.016, 6, z0 + .06 + Math.floor(k / 2) * .115, k % 2 ? 1.035 : .965)), sotto: true, smusso: .002 }); scuro(M, .35); for (const z of [z0 + .03, .21]) { trave(M, [[.90, .775, z], [1.062, .775, z], [1.062, .500, z], [.86, .500, z]], .016, .005, { lato: [0, 0, 1] }); }
    if (s < 0) { scuro(M, .3, 1.3); for (const z of [-.25, .19]) M.tubo([[1.070, .78, z], [1.085, .47, z - Math.sign(z) * .02]], .012, 5); M.scatola([1.045, .465, -.03], [.052, .009, .215], .004); nuda(M); for (let k = 0; k < 5; k++) cassa6(M, [1.045, .4755, -.20 + k * .085], [.036, .003, .010]); } });
}

// ------------------------------------------------------------------ tetto: sacchi di monete come sacchi di sabbia, faro da ricerca, botola di guardia, ruota di scorta, taniche, attrezzi
const yT = x => YTT + .025 * (1 - (x / XT) ** 2);
function tetto(M) {
  // ringhiera di tondino saldata allo smusso: tiene fermi i sacchi
  scuro(M, .35); M.due(() => { M.tubo([[.795, 2.215, -.71], [.80, 2.210, -1.70], [.795, 2.215, -2.69]], .015, 6); for (const z of [-.73, -1.22, -1.71, -2.20, -2.67]) asta(M, [.862, 1.992, z], [.80, 2.212, z], .011, 5); }); asta(M, [-.795, 2.215, -.71], [.795, 2.215, -.71], .015, 6);
  const S = [[.635, 0, -.93, .05], [.625, 0, -1.29, -.08], [.640, 0, -1.66, 3.2], [.620, 0, -2.03, .06], [.63, 1, -1.10, 3.05], [.615, 1, -1.47, .10], [.635, 1, -1.85, -.05], [-.63, 0, -.93, 3.1], [-.64, 0, -1.30, .07], [-.62, 0, -1.65, -.10], [-.63, 1, -1.11, .08], [-.625, 1, -1.48, 3.2], [.23, 0, -.90, 1.5], [-.25, 0, -.91, 1.65]];
  S.forEach(([x, k, z, g], i) => sacco(M, [x, yT(x) - .004 + k * .132, z], ruota(0, g, 0), i + 1, i % 4 === 2 ? TELA2 : V.per(TELA, .85 + .3 * ((i * .618) % 1))));
  // corde che li tengono giù
  M.stoffa([.17, .125, .07], .95); for (const [s, z] of [[1, -1.30], [1, -1.72], [-1, -1.28]]) M.tubo([[s * .81, 2.215, z + .03], [s * .72, 2.375, z + .02], [s * .62, 2.395, z], [s * .52, 2.36, z - .01], [s * .465, 2.20, z - .02], [s * .44, 2.075, z - .03]], .0085, 4, { aperto: true });
  // un sacco si è aperto: monete che non compra più nessuno
  ottone(M, .2); const r = caso(9); for (let i = 0; i < 26; i++) { const x = .36 + .13 * r() - .10 * r(), z = -1.40 - .40 * r(), R = ruota((r() - .5) * .7, 0, (r() - .5) * .7), c = [x, yT(x) + .006 + .010 * r(), z]; M.poli(cerchio(.0145, 6).map(([a, b]) => V.add(c, R([a, 0, b]))), R([0, 1, 0])); }
  // botola della guardia: la chiude la lamiera a scacchi di un taxi
  M.con([0, yT(0) - .004, -1.42], null, 1, () => { grafite(M, .14, 1.1); lastra(M, rett(-.27, .27, -.27, .27), .040, [0, 0, 0], [0, 0, 1], [1, 0, 0], { buchi: [rett(-.20, .20, -.20, .20)], smusso: .010, riv: .12, mg: .034, rr: .010, mat: chiodi }); buio(M); M.poli([[-.21, .004, -.21], [.21, .004, -.21], [.21, .004, .21], [-.21, .004, .21]], [0, 1, 0]);
    M.con([0, .052, -.225], ruota(-.16, 0, 0), 1, () => { grafite(M, .16); lastra(M, [[0, -.19], [.03, -.23], [.42, -.23], [.45, -.19], [.45, .19], [.42, .23], [.03, .23], [0, .19]], .014, [0, 0, 0], [0, 0, 1], [1, 0, 0], { sotto: true, smusso: .005 }); M.con([0, .015, .225], ruota(0, 0, Math.PI / 2), 1, () => brucia(M, .42, () => toppaCarrozzeria(M, 'taxi', .39, .41, { seme: 4, fissaggio: 'rivetti', ammacca: .25 }), 3)); nuda(M); M.tubo([[-.07, .030, .39], [-.07, .060, .395], [.07, .060, .395], [.07, .030, .39]], .009, 5); }); scuro(M, .3); for (const x of [-.13, .13]) asta(M, [x - .045, .050, -.235], [x + .045, .050, -.235], .016, 6); });
  // faro da ricerca: la guardia lo gira con le maniglie. Prende corrente dalla dinamo
  M.con([-.005, yT(0) - .002, -1.045], null, 1, () => faroRicerca(M, .42, .10));
  // cassette di sicurezza: adesso sono cassette degli attrezzi
  brucia(M, .5, () => { M.con([.235, yT(.2) - .002, -1.96], ruota(0, 1.62, 0), 1, () => cassettaSicurezza(M, { seme: 2, aperta: .02, det: .5 })); M.con([.225, yT(.2) + .120, -1.95], ruota(0, 1.50, 0), 1, () => cassettaSicurezza(M, { seme: 5, aperta: .75 })); }, 4); M.con([.225, yT(.2) + .120, -1.95], ruota(0, 1.50, 0), 1, () => { nuda(M); M.tubo([[-.09, .085, -.12], [-.05, .125, .10]], .010, 5); M.tubo([[.02, .09, -.14], [.05, .12, .12]], .008, 4); M.vernice(ROSSO, .1, .5); M.tubo([[.07, .10, -.02], [.09, .13, .12]], .016, 6); });
  // ruota di scorta sdraiata, legata con una cinghia da camion
  cinghia(M, [[.13, 2.085, -2.30], [.115, 2.40, -2.28], [.05, 2.445, -2.27], [-.33, 2.45, -2.25], [-.71, 2.445, -2.23], [-.775, 2.40, -2.22], [-.80, 2.225, -2.21]], { dove: .52, seme: 2, coda: true, col: [.125, .070, .032], n: [[1, 0, 0], [.8, .6, 0], [.2, 1, 0], [0, 1, 0], [-.2, 1, 0], [-.8, .6, 0], [-1, 0, 0]] });
  // tre taniche in fila dietro la porta tonda, con la catena
  for (const [x, c, g] of [[.300, V.per(GRAFITE, 1.7), .04], [.475, [.075, .080, .050], -.03], [.650, ROSSO, .02]]) tanica(M, [x, yT(x) + .200, -2.47], ruota(0, g, 0), c, .12); M.ferro(.25, [.15, .143, .132]); catenella(M, [[.790, 2.21, -2.55], [.735, 2.30, -2.645], [.475, 2.315, -2.660], [.215, 2.30, -2.640], [.200, 2.10, -2.52]], .0085);
  // sul tetto della cabina: due taniche, un telo per l'ombra, due fari spaiati, la tromba per farsi aprire il portone
  tanica(M, [-.20, 2.170, -.30], ruota(0, .04, 0), [.085, .078, .066], .12); tanica(M, [-.385, 2.168, -.31], ruota(0, -.05, .02), VERDE, .12); M.gomma(.03, .8); M.tubo([[-.09, 1.97, -.30], [-.085, 2.26, -.30], [-.12, 2.385, -.30], [-.47, 2.385, -.30], [-.49, 2.26, -.30], [-.485, 1.97, -.30]], .010, 4);
  M.con([.30, 2.052, -.19], ruota(0, Math.PI / 2 - .05, 0), 1, () => telo(M, .62, .082, { seme: 3, corde: 2, lembo: false, col: [.115, .110, .078] })); M.con([.36, 2.075, .335], ruota(-.04, .05, 0), 1, () => brucia(M, .75, () => faroDi(M, 'utilitaria', { seme: 2 }), 2)); M.con([-.34, 2.085, .335], ruota(-.03, -.07, 0), 1, () => brucia(M, .9, () => faroDi(M, 'furgone', { seme: 5 }), 2)); scuro(M, .4); for (const x of [.36, -.34]) M.scatola([x, 1.985, .285], [.035, .022, .040], .004); M.con([.01, 1.962, .27], ruota(0, -.06, 0), 1, () => brucia(M, .85, () => altoparlante(M, { r: .10, det: .5, seme: 2 })));
  // badile e piccone legati fuori dalla ringhiera destra
  M.mat([.105, .070, .042], .85, 0, 0, TIPO.OSSO); M.tubo([[-.832, 2.17, -.86], [-.836, 2.165, -1.92]], .015, 6); M.tubo([[-.834, 2.10, -1.02], [-.838, 2.095, -1.80]], .016, 6); M.ferro(.18, [.17, .162, .15], .45); { const L = [[0, .024], [.05, .078], [.17, .088], [.26, .060], [.31, .012]]; M.griglia((i, j) => { const [z, w] = L[i], q = (j - 1.5) / 1.5; return [-.842 - .022 * (1 - q * q), 2.165 + q * w, -1.90 - z]; }, 4, 3, {}); M.griglia((i, j) => { const [z, w] = L[i], q = (j - 1.5) / 1.5; return [-.836 - .022 * (1 - q * q), 2.165 + q * w, -1.90 - z]; }, 4, 3, { gira: true }); } trave(M, [[-.838, 1.90, -.985], [-.838, 2.02, -1.010], [-.838, 2.10, -1.018], [-.838, 2.19, -1.012], [-.838, 2.28, -.985]], .012, .014, { lato: [1, 0, 0] }); cuoio(M); for (const z of [-1.24, -1.69]) M.tubo([[-.795, 2.235, z], [-.858, 2.20, z], [-.862, 2.08, z], [-.805, 2.06, z]], .009, 4);
  // un tondino con lo straccio rosso: si vede oltre le dune
  scuro(M, .3); M.tubo([[-.86, 1.98, -2.71], [-.885, 2.55, -2.76], [-.925, 3.05, -2.88]], t => .008 * (1 - t * .6), 4); M.tornio([[.020, 0], [.018, .05], [.010, .07], [.0003, .072]], 7, [-.86, 1.965, -2.71], [-.1, 1, 0]); M.stoffa([.21, .032, .018], .95); M.griglia((i, j) => [-.918 + .012 * Math.sin(i * 1.9 + j), 3.00 - j * .045 - .02 * i * i / 9 - .012 * Math.sin(i * 1.3), -2.865 - i * .062 + (i === 4 ? .02 * (j % 2) : 0)], 4, 3, {});
}

// ------------------------------------------------------------------ interni: plancia di lamiera, manometri, leve, sedili di altri mezzi
function interni(M) {
  const X = (c = [.035, .03, .026], ru = .9) => M.mat(c, ru, 0, .12, TIPO.GOMMA);
  X(); M.poli([[-.86, .645, .78], [.86, .645, .78], [.86, .645, -.60], [-.86, .645, -.60]], [0, 1, 0]); M.poli([[-.74, .60, .79], [.74, .60, .79], [.72, 1.33, .79], [-.72, 1.33, .79]], [0, 0, -1]);
  // plancia: lamiera con il bordo piegato, cuoio crepato sopra
  const pr = [[.86, 1.335], [.70, 1.335], [.555, 1.318], [.515, 1.29], [.510, 1.20], [.52, 1.10], [.58, 1.06], [.70, 1.05]], pl = (a, b, n) => M.griglia((i, j) => { const x = mix(-.80, .80, i / 10), [z, y] = pr[a + j]; return [x * (z > .75 ? .86 : 1), y, z - .06 * (x / .80) ** 2]; }, 10, b - a); X([.060, .038, .024], .8); pl(0, 3); grafite(M, .14, 1.5); pl(3, 7);
  grafite(M, .16, 1.8); const c = [.37, 1.378]; M.griglia((i, j) => { const q = [[-.185, -.085], [-.185, .070], [-.16, .098], [.16, .098], [.185, .070], [.185, -.085]][i], z = [.585, .505, .50, .515][j], k = [1.02, 1.02, .97, .93][j]; return [c[0] + q[0] * k, c[1] + q[1] * k, z]; }, 5, 3); buio(M); M.poli([[c[0] - .18, c[1] - .085, .575], [c[0] + .18, c[1] - .085, .575], [c[0] + .18, c[1] + .095, .575], [c[0] - .18, c[1] + .095, .575]], [0, 0, -1]);
  // quadro dei manometri, girato verso chi guida: olio, acqua, aria, benzina. Sotto, le levette dei fari e della dinamo
  M.con([-.045, 1.292, .470], ruota(.10, Math.PI - .42, 0), 1, () => { grafite(M, .10, 1.4); lastra(M, [[-.160, -.090], [.160, -.090], [.160, .070], [.140, .092], [-.140, .092], [-.160, .070]], .008, [0, 0, 0], ...FR, { smusso: .003, riv: .15, mg: .012, rr: .006, mat: chiodi }); M.con([0, 0, .008], null, 1, () => { manometro(M, -.092, .022, .052, 2.2); manometro(M, .036, .030, .046, .7); manometro(M, .122, .044, .031, 1.5); manometro(M, .118, -.030, .031, 2.9); });
    for (let k = 0; k < 4; k++) { const x = -.125 + k * .052, g = k % 3 ? 1 : -1; lucido(M); barra(M, [x, -.062, .008], [x, -.062, .014], .011, 7); M.tubo([[x, -.062, .012], [x, -.062 + g * .012, .040]], .0042, 5); k === 2 ? M.vernice(ROSSO, 0, .4) : M.gomma(.03, .4); M.tornio([[.0003, -.008], [.008, -.005], [.0085, .004], [.0003, .010]], 6, [x, -.062 + g * .014, .044], V.n([0, g * .4, 1])); } });
  // valvola della benzina, tubi di rame dei manometri, cordicella della tromba, un pistone e due dadi appesi al filo di ferro
  M.vernice(ROSSO, .1, .5); M.con([-.30, 1.235, .485], ruota(0, Math.PI, 0), 1, () => { M.tubo(tratti(9).map(t => [Math.cos(t * 6.28318) * .042, Math.sin(t * 6.28318) * .042, .035]), .007, 5, { aperto: true }); for (const a of [.3, 2.4, 4.5]) M.tubo([[0, 0, .030], [Math.cos(a) * .042, Math.sin(a) * .042, .035]], .005, 4, { aperto: true }); scuro(M, .2, 1.6); barra(M, [0, 0, -.02], [0, 0, .040], .010, 6); }); M.mat([.30, .135, .065], .35, .9, .1, TIPO.FERRO); for (const [a, b] of [[[-.13, 1.20, .505], [-.22, 1.09, .50]], [[-.04, 1.20, .515], [-.02, 1.075, .515]]]) M.tubo(morbida([a, V.add(a, [0, -.05, .0]), V.add(b, [.02, .03, 0]), b], 3), .005, 4, { aperto: true });
  M.stoffa([.17, .125, .07], .95); M.tubo([[.66, 1.93, .10], [.655, 1.80, .11], [.66, 1.71, .10]], .004, 3); M.mat([.105, .070, .042], .8, 0, 0, TIPO.OSSO); M.tubo([[.61, 1.705, .10], [.71, 1.705, .10]], .011, 5); scuro(M, .1, 1.8); M.tubo([[-.035, 1.90, .405], [-.035, 1.80, .405]], .0025, 3); lucido(M); M.tornio([[.0003, -.030], [.024, -.028], [.024, -.008], [.021, -.006], [.024, -.002], [.021, .002], [.024, .006], [.024, .020], [.0003, .022]], 10, [-.035, 1.775, .405], [.15, 1, 0]); ottone(M); dado(M, [-.050, 1.738, .405], [1, .2, 0], .013); dado(M, [-.022, 1.732, .410], [.4, .2, 1], .011);
  // sedili: da un autocarro quello di chi guida, dalla pattuglia l'altro, con un sacco di monete sopra; leve e pedali
  M.con([.37, .985, -.12], null, 1, () => sedileDi(M, 'autocarro', { basi: false, seme: 2, rotto: .5, col: [.075, .042, .024], col2: [.13, .090, .055] })); X(); cassa6(M, [.37, .755, -.12], [.19, .11, .21]); M.con([-.40, .955, -.14], null, 1, () => sedileDi(M, 'pattuglia', { basi: false, seme: 3, col: [.040, .040, .042], col2: [.085, .080, .072] })); scuro(M, .4); cassa6(M, [-.40, .745, -.14], [.20, .10, .21]); sacco(M, [-.41, .955, -.10], ruota(0, .5, 0), 5, TELA);
  scuro(M, .1, 1.8); M.tubo(morbida([[.02, .66, .22], [.03, .92, .20], [.05, 1.12, .12]], 2), .010, 5); M.tubo([[-.07, .66, .20], [-.075, .95, .15]], .009, 5); ottone(M, 0); M.tornio([[.0003, -.03], [.024, -.018], [.028, 0], [.022, .02], [.0003, .028]], 8, [.052, 1.145, .11], [0, 1, 0]); cuoio(M); cassa6(M, [-.075, .965, .147], [.016, .03, .016]); scuro(M); for (const x of [.27, .38, .50]) { M.tubo([[x, .80, .62], [x, .68, .74]], .008, 4); cassa6(M, [x, .80, .61], [.028, .040, .008], ruota(.5, 0, 0)); }
  // rinforzi di tubo dietro i montanti
  M.due(() => { scuro(M, .2, 1.2); M.tubo(morbida([[.80, .70, -.54], [.80, 1.30, -.54], [.70, 1.82, -.53], [.62, 1.90, -.50], [0, 1.915, -.50]], 2), .018, 5); }); M.tubo([[-.60, 1.895, .40], [0, 1.91, .41], [.60, 1.895, .40]], .015, 5);
}

// fuliggine: dove soffiano gli scarichi corti, su per il fianco
const FULIGGINE = [[-1, 0], [-1, 1], [-1, 2], [1, 2]].map(([s, k]) => { const [x, y, z] = TUBI[k][8]; return [[s * (x - .075), y - .02, z], V.n([0, .72, -.69]), .48, .125]; });
/** Il mozzo si lucida con lo straccio: è l'orgoglio di chi guida. */
function ruota_(seme, disegno, n) { const g = ruotaMezzo({ r: RW, b: .20, cerchio: .275, disegno, n, vernice: V.per(GRAFITE, 1.25), ruggine: .10, fori: 8, dentro: .45, anello: true, dadi: 8, seg: 36, seme }), xd = mix(.16, -.07, .45); for (let i = 0, j = 0, q = 0; j < g.p.length; i++, j += 3, q += 4) if (g.p[j] > xd + .02 && Math.hypot(g.p[j + 1], g.p[j + 2]) < .062) { g.c.set([.50, .48, .44], j); g.m.set([.20, 1, .05, TIPO.FERRO], q); } return g; }

const PARTI = [telaio, cabina, fronte, cassone, corazza, caveau, coda, cofano, motore, maglio, scarichi, fianchi, porte, tetto, interni];
export default {
  id: 'ariete', nome: 'Ariete',
  P: {
    massa: 4300, inerzia: [12400, 12700, 2600], baricentro: [0, .74, .10], aereo: { cxA: 3.5 },
    assi: [
      { z: ZA, x: .92, r: RW, largo: .20, inerzia: 11, sterza: 1, trazione: .4, freno: 5450, molla: 78000, compr: 6200, estens: 10800, barra: 40000, finecorsa: 640000, aderenza: 1, attacco: 1.0, su: .20, giu: .20 },
      { z: ZP, x: .92, r: RW, largo: .20, inerzia: 11, trazione: .6, freno: 2950, molla: 72000, compr: 5800, estens: 10000, barra: 18000, finecorsa: 640000, aderenza: 1.05, attacco: 1.0, su: .20, giu: .20 }],
    ruota: { rilassamento: .34, sensibilitaCarico: .09 },
    motore: { coppia: [[600, 930], [1000, 1180], [1600, 1360], [2200, 1400], [2800, 1380], [3400, 1290], [4000, 1140], [4500, 960], [5000, 740], [5300, 520]], minimo: 680, limite: 5000, inerzia: .75, attrito: [42, .036] },
    cambio: { rapporti: [2.2, 1.4, 1.0], retro: -2.2, finale: 4.6, rendimento: .86, tempoCambiata: .36, attesaMinima: .9, salita: [2100, 4500], scalata: [1150, 2850], convertitore: { capacita: .021, moltiplica: 1.75, blocco: 14 }, differenziale: { precarico: 230, rigidezza: 150, massimo: 2300 } },
    freni: { stazionamento: 1900, accompagna: 700 }, sterzo: { angoloMax: 34, margine: 1.12, andata: 3.1, andataVeloce: 2.1, ritorno: 4.8, autoallineamento: .62 },
    aiuto: { imbardata: 23000, tagliaGas: .62, slipMax: 2.6, massimo: 29000 },
    gusci: [ // cassa con parafanghi, pedane e ruota di scorta; cabina con il carico; testa col paraurti; maglio con le ali di guardrail
      [[.45, .62, 2.25], [1.15, .66, 1.05], [1.15, .66, -.95], [.82, .62, -2.98], [1.15, 1.0, 2.2], [1.15, 1.0, -2.15], [1.14, 1.2, 1.75], [1.14, 1.2, -1.75], [.84, 1.34, 2.05], [.33, 1.46, 1.85], [.88, 1.5, -.6], [.86, 1.5, -2.35], [.58, .78, -3.15], [.3, 1.62, -3.15]],
      [[.84, 1.28, .88], [.86, 1.28, -2.55], [.62, 1.93, .68], [.70, 1.88, -.5], [.66, 1.88, -2.55], [.64, 2.16, .36], [.64, 2.24, -2.34], [.52, 2.46, -.3], [.44, 2.46, -2.32]],
      [[.42, .62, 2.1], [.40, 1.36, 2.1], [.48, 1.38, 2.45], [.30, 1.46, 2.55], [.47, 1.22, 2.78], [.24, 1.25, 2.98], [.36, .95, 2.95], [.28, .78, 3.13], [.27, .55, 3.02], [1.13, .55, 2.46], [1.13, .55, 2.80], [1.13, .79, 2.46], [1.13, .79, 2.80]]],
  },
  corpo() { const M = new Modello(); for (const f of PARTI) f(M); usura(M, FULIGGINE); spegni(M, .26, .4); return M.fine(); },
  vetri() { const M = new Modello(); M.mat([.03, .035, .035], .12, 0, 0, 0); M.due(() => { for (const [, , a, b, c, d] of VETRI) M.griglia((i, j) => cab(mix(a, b, i), mix(c, d, j), -.035), 1, 1); }); M.con([.855, .80, -.02], null, 1, () => vetroPortiera(M, 'pattuglia', POLIZIA)); const o = V.add(PF, PN, .012), [a, b, c, d] = VETROD; M.destra(() => M.poli([[a, c], [b, c], [b, d], [a, d]].map(([u, v]) => V.add(V.add(o, [0, 0, -1], u), PW, v)), PN)); return M.fine(); },
  ruote: [() => ruota_(77, 'blocchi', 16), () => ruota_(31, 'frecce', 16)],
  mozzi: [0, 1].map(k => () => { const M = new Modello(); scuro(M, .3, 1.1); M.tornio([[.055, -.20], [.075, -.19], [.075, -.13], [.185, -.125], [.192, -.11], [.178, -.10], [.178, -.07], [.190, -.065], [.190, -.045], [.176, -.04], [.176, -.01], [.150, .015], [.0003, .02]], 20, [0, 0, 0], [1, 0, 0]); if (!k) { M.scatola([-.15, 0, 0], [.035, .15, .045], .012); M.tubo([[-.16, -.03, .02], [-.17, -.05, .17]], .020, 6); } return M.fine(); }),
  sosp: [
    { t: 'ponte', asse: 0, r: .055, diff: .16, x: -.30, dentro: .16 }, { t: 'ponte', asse: 1, r: .062, diff: .19, dentro: .16 },
    { t: 'coil', asse: 0, su: [.55, 1.285, 1.66], giu: [-.36, .06, 0], r: .036, molla: .072, giri: 7, filo: .011, col: [.16, .15, .135], colMolla: [.042, .040, .038] },
    { t: 'braccio', asse: 0, su: [.43, .66, .70], giu: [-.44, -.04, -.04], r: .028, scatolato: 1.5 },
    { t: 'coil', asse: 1, su: [.58, 1.15, -1.72], giu: [-.34, .05, -.12], r: .040, molla: .080, giri: 6, filo: .013, col: [.16, .15, .135], colMolla: [.042, .040, .038] },
    { t: 'braccio', asse: 1, su: [.45, .66, -.62], giu: [-.30, -.06, .02], r: .034, scatolato: 1.6 },
  ],
  scorte: [{ p: [-.33, 2.262, -2.25], rot: [0, 0, Math.PI / 2], asse: 0, s: .9 }],
  volante: { p: [.37, 1.34, .43], inc: .42, s: 1.05 }, strumenti: { p: [.37, 1.382, .562], inc: -.12, s: 1.08, max: 200, giri: 6 }, tergi: { x: [.36, .36], y: 1.33, r: .36, z: .3 },
  cintura: 1.38, basso: [.78, .42],
  vista: { dist: 7.8, alt: 2.9, mira: 1.15, dentro: [.37, 1.62, -.02], inc: .075, siede: { piedi: [.93, .62], schiena: .20 } },
  ombra: [.72, 2.5],
  fiamme: [...TUBI.map((T, k) => ({ p: [-T[8][0], T[8][1], T[8][2]], d: [-.30, .75 - .04 * k, -.42], r: .055, l: .55 - .06 * k, quando: 'cambio' })), { p: TUBI[2][8], d: [.30, .67, -.42], r: .055, l: .43, quando: 'cambio' }, ...CANNE.map(({ z, y }, k) => ({ p: [XK, y - .02, z], d: [.03, 1, -.16], r: .062, l: .80 - .14 * k, quando: 'cambio' }))],
  fumo: CANNE.map(({ z, y }) => ({ p: [XK, y, z], col: [.05, .045, .04], quanto: 1 })),
  prove: { t100: [6, 8.8], vmax: [155, 195], frena: [46, 64], pendenza: 26, gradino: .5 },
};
