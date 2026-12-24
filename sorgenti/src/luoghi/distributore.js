// Ultima Sosta: l'area di servizio sul rettilineo, dove adesso si distilla e si scambia carburante.
/* La storia, che decide ogni pezzo di questo file.
   Prima: benzina, un bar e, dietro, il deposito dell'azienda che teneva pulita l'autostrada. Per contratto doveva tenere qui uno spazzaneve pronto e un mucchio di sale, anche se in riva al mare non è mai nevicato: il sale è ancora tutto lì.
   Il crollo: i serbatoi si sono svuotati in una settimana. Le pompe sono ferme sull'ultimo prezzo, il vento ha piegato la pensilina e staccato le lettere.
   Adesso: chi vive nel bar ha capito che la benzina si può rifare. Olio bruciato, fondi di serbatoio e gusci di plastica si cuociono in una cisterna; il vapore si raffredda in un serpentino di rame; quello che gocciola passa nella tela, finisce nei fusti e si scambia a peso.
   Un'insegna spenta è una torretta: ci si sale con la scala di un'autobotte dei pompieri, si vede chi arriva e si accende il fuoco che fa da faro. Le lettere cadute sono panche, una letteraccia tiene su la pompa.
   Quello che manca: sul muro del deposito c'è la sagoma pulita della lama numero 1, con i due ganci vuoti. È davanti allo Spazzaneve, parcheggiato sotto la pensilina; la numero 2 è rimasta perché ha una costola rotta. Una striscia di sale va dal mucchio al mezzo. Anche il cavalletto dello spargisale è vuoto.
   Origine: il mezzo sotto la pensilina, che guarda la strada (+Z). */
import { Modello, TIPO, V, lim, mix, sm, morbida, ruota } from '../attrezzi.js';
import { caso, rum } from '../rumore.js';
import { foglio, grecata, trave, putrella, asta, fune, dado, dadi, pneumatico, bidone, ritaglio, scritta, traliccio, mucchio, cumulo as cumuloG, blocco, tronco, sposta } from '../grandi.js';
import { lamaNeve, cono, segnalimite, segnale } from '../recupero/strada.js';

// ------------------------------------------------------------------ colori: quasi solo ferro, ruggine e polvere. Le vernici di prima restano a chiazze, bruciate dal sole
const CREMA = [.31, .265, .19], ACQUA = [.060, .110, .100], ROSSO = [.175, .045, .028], GIALLO = [.27, .165, .050], GRAFITE = [.050, .046, .042], LEGNO = [.150, .108, .072], TELA = [.27, .215, .145], SALE = [.50, .50, .48];
const cemento = (M, c = [.27, .24, .20]) => M.mat(c, .92, 0, 0, TIPO.OSSO), legno = (M, k = 1) => M.mat(V.per(LEGNO, k), .9, 0, 0, TIPO.OSSO), tela = (M, k = 1) => M.mat(V.per(TELA, k), .92, 0, 0, TIPO.GOMMA), tinta = (M, c, ruv = .6) => M.mat(c, ruv, 0, 0, TIPO.GOMMA);
const ferraccio = (M, k = 1) => M.ferro(.72, V.per([.115, .100, .088], k), .7), grafite = (M, rug = .42) => M.vernice(GRAFITE, rug, .6), rame = M => M.mat([.50, .215, .095], .30, .9, .06, TIPO.FERRO), ottone = M => M.mat([.21, .138, .056], .44, .85, .35, TIPO.FERRO), nero = (M, k = .018) => M.gomma(k, .9);

// ------------------------------------------------------------------ attrezzi di questo file
/** Sabbia portata dal vento, del colore del terreno qui attorno */
const cumulo = (M, a, b, fuori, h, l, seme, n) => cumuloG(M, a, b, fuori, h, l, seme, n, [.155, .080, .040]);
/** Faccia piana con la normale vera, voltata verso v */
const piana = (M, q, v) => { const n = V.n(V.x(V.sub(q[1], q[0]), V.sub(q[2], q[0]))); M.poli(q, V.p(n, v) < 0 ? V.per(n, -1) : n); };
/** Rotazione che porta X su U e Y verso W */
const base = (U, W) => { const u = V.n(U), n = V.n(V.x(U, W)), w = V.x(n, u); return p => [0, 1, 2].map(k => u[k] * p[0] + w[k] * p[1] + n[k] * p[2]); };
/** Cassa a spigoli smussati lungo +Y: S = [[quota, mezza larghezza, mezza profondità, smusso, spostata in z, colore], ...]. op.via(tratto, faccia) toglie una faccia: 0 +x, 2 +z, 4 -x, 6 -z, le dispari sono gli spigoli; op.sopra false: senza coperchio */
function guscio(M, S, op = {}) {
  const col = M.col, G = ([y, a, b, r, c = 0]) => [[a, r - b], [a, b - r], [a - r, b], [r - a, b], [-a, b - r], [-a, r - b], [r - a, -b], [a - r, -b]].map(([x, z]) => [x, y, z + c]), N = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  for (let k = 0; k < S.length - 1; k++) { const A = G(S[k]), B = G(S[k + 1]); if (S[k + 1][5]) M.col = S[k + 1][5]; for (let i = 0; i < 8; i++) if (!(op.via && op.via(k, i))) piana(M, [A[i], A[(i + 1) % 8], B[(i + 1) % 8], B[i]], [N[i][0], .01, N[i][1]]); }
  if (op.sopra !== false) M.poli(G(S[S.length - 1]), [0, 1, 0]); M.col = col;
}
/** Quarant'anni di sole su un pezzo del magazzino: colori quasi spenti (a), più scuri (b), vernice più mangiata dalla ruggine */
function bruciato(M, f, a = .55, b = .72, rug = .16) {
  const v = M.p.length / 3; f(); for (let i = v; i < M.p.length / 3; i++) { const j = i * 3, l = M.c[j] * .3 + M.c[j + 1] * .55 + M.c[j + 2] * .15; for (let q = 0; q < 3; q++) M.c[j + q] = mix(M.c[j + q], l * [1.10, .96, .78][q], a) * b; if (M.m[i * 4 + 3] < .1) M.m[i * 4 + 2] = Math.min(.85, M.m[i * 4 + 2] + rug); }
}
/** Catena vista da qualche metro: maglie piatte, una di fronte e una di taglio, 8 triangoli l'una */
function catena(M, a, b, r = .034, passo = .17, cala = 0) {
  const n = Math.max(2, Math.round((V.l(V.sub(b, a)) + cala) / passo)), P = k => V.add(V.mix(a, b, k / n), [0, -4 * cala * k / n * (1 - k / n), 0]);
  for (let k = 0; k < n; k++) { const p = P(k), q = P(k + 1), d = V.n(V.sub(q, p)), u = V.n(V.x(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])); trave(M, V.add(p, d, -r * .6), V.add(q, d, r * .6), r * 2, r * .75, k % 2 ? u : V.x(d, u), false); }
}
/** Gancio di ferro: pende da o, alto circa 9 r */
const gancio = (M, o, r = .035) => { ferraccio(M, 1.3); M.tubo(morbida([[0, 0, 0], [0, -4, 0], [0, -6, 1.4], [0, -8.4, 0], [0, -7.6, -2.2], [0, -5.8, -2.6]].map(p => V.add(o, V.per(p, r))), 2), t => r * (1.15 - .55 * t), 5); };
/** Tanica da 20 litri vista da qualche passo: o centro della base, g girata */
function tanica(M, o, g, c = GRAFITE, op = {}) { M.con(o, op.rot || ruota(0, g, 0), 1, () => { M.vernice(c, .45, .6); guscio(M, [[0, .085, .17, .03], [.42, .085, .17, .03], [.46, .06, .145, .03]]); trave(M, [0, .50, -.09], [0, .50, .07], .035, .022); trave(M, [0, .47, -.02], [0, .50, -.02], .03, .03, [0, 0, 1], false); }); }
/** Ultima passata su tutto il posto: la vernice è spenta e impolverata, la ruggine è scura e non arancio vivo */
function sole(M) {
  for (let i = 0; i < M.p.length / 3; i++) { const j = i * 3, t = M.m[i * 4 + 3]; if (t < .1) { const l = M.c[j] * .3 + M.c[j + 1] * .55 + M.c[j + 2] * .15; M.m[i * 4 + 2] *= VECCHIA; for (let q = 0; q < 3; q++) M.c[j + q] = mix(M.c[j + q], l * [1.08, .97, .80][q], .25) * .80; } else if (t < .4 && M.m[i * 4 + 1] > .8 && M.m[i * 4 + 2] > .4) M.m[i * 4 + 2] *= .85; }
}
const VECCHIA = .62;
/** Fusto leggero per le file: asse qualunque, c centro. testa: colore dei coperchi */
function fusto(M, c, asse, r = .29, l = .88, op = {}) {
  const R = base(...(Math.abs(asse[1]) > .9 ? [[1, 0, 0], asse] : [V.x(asse, [0, 1, 0]), asse])), h = l / 2, n = op.n ?? 10, s = op.seme ?? c[0] * 3 + c[2], pr = [[.96, -h], [1, -h + .03], [1.035, -h * .31], [1, -h * .22], [1, h * .22], [1.035, h * .31], [1, h - .03], [.96, h]].filter((_, k) => op.nervi !== false || k < 2 || k > 5), P = (a, q, y) => { const e = r * q * (1 - .10 * Math.max(0, rum(Math.cos(a) * 1.1 + s, Math.sin(a) * 1.1 + y * 2.1))); return V.add(c, R([Math.cos(a) * e, y, Math.sin(a) * e])); };
  M.griglia((i, j) => P(i / n * 6.28318, ...pr[j]), n, pr.length - 1, { chiusa: true, gira: true }); for (const g of op.base ? [1, -1] : [1]) M.poli(Array.from({ length: n }, (_, i) => P(i / n * 6.28318, .93, g * (h - .025))), R([0, g, 0]));
}
// ---- fuoco. L'elettronica è morta, il fuoco no: brace e pareti rischiarate usano il materiale che fa luce da solo, il chiarore nell'aria è un alone messo a mano
const brace = (M, forza = 1) => M.mat([1, .19, .02], 0, forza, .3, TIPO.NEON), rischiara = (M, c, forza) => M.mat(c, 0, forza, .3, TIPO.NEON);
/** Chiarore attorno a un fuoco. lontano: da vicino e da sotto non si vede, da centinaia di metri fa da faro */
const chiarore = (M, p, r, forza, lontano, notte = false) => M.luci.push({ a: M.qui(p), b: M.qui(p), r, col: [1, .40, .085], forza, guizzo: 0, fase: 0, n: lontano ? [0, 1, 0] : undefined, notte });

// ------------------------------------------------------------------ pensilina
const PX = 9.6, PZ = 4.9, PR = 2, LX = 2 * (PX - PR), LZ = 2 * (PZ - PR), LC = PR * Math.PI / 2;
/** Quota del bordo basso: pende verso sinistra (-X), dove l'ala ha ceduto. Sopra il mezzo resta oltre i 6 metri. */
const quota = (x, z) => 6.42 + .070 * x + .035 * z - .145 * Math.max(0, -x - 6.4) ** 2 * (1 - .055 * z) + .035 * Math.max(0, x - 7.4) ** 2;
/** Contorno arrotondato: s metri partendo dall'angolo davanti a sinistra -> [x, z, nx, nz] */
const giro = s => { for (let k = 0; ; k = (k + 1) % 4) { const l = k % 2 ? LZ : LX, d = [[1, 0], [0, -1], [-1, 0], [0, 1]][k], n = [[0, 1], [1, 0], [0, -1], [-1, 0]][k], m = k % 2 ? PX : PZ; if (s <= l) return [n[0] * m + d[0] * (s - l / 2), n[1] * m + d[1] * (s - l / 2), ...n]; s -= l; if (s <= LC) { const a = s / PR, c = Math.cos(a), e = Math.sin(a), q = [n[0] * c + d[0] * e, n[1] * c + d[1] * e]; return [d[0] * l / 2 + n[0] * (m - PR) + q[0] * PR, d[1] * l / 2 + n[1] * (m - PR) + q[1] * PR, ...q]; } s -= LC; } };
/** Tutto ciò che sta sulla pensilina si costruisce dritto (x, altezza dal bordo, z) e poi si piega con lei. */
const piega = f => { let u = [0, 0, 0]; const e = .05, g = () => [(quota(u[0] + e, u[2]) - quota(u[0] - e, u[2])) / e / 2, (quota(u[0], u[2] + e) - quota(u[0], u[2] - e)) / e / 2]; return M => { M.tr = { p: p => { u = p; const [a, b] = g(); return [p[0] - a * p[1], quota(p[0], p[2]) + p[1], p[2] - b * p[1]]; }, n: n => { const [a, b] = g(); return V.n([n[0] - a * n[1], n[1] + a * n[0] + b * n[2], n[2] - b * n[1]]); } }; f(M); M.tr = null; }; };

const pensilina = piega(M => {
  const r = caso(41), pieni = [], zmax = x => PZ - PR + Math.sqrt(Math.max(0, PR * PR - Math.max(0, Math.abs(x) - PX + PR) ** 2)) - .12;
  // fascia: pannelli bombati a due colori, ognuno ammaccato a modo suo; qualcuno manca, uno penzola
  for (let k = 0, s = 0; k < 4; k++) { const n = k % 2 ? 3 : 7, l = (k % 2 ? LZ : LX) / n; for (let i = 0; i < n; i++) { pieni.push([s, s + l, 3]); s += l; } pieni.push([s, s + LC, 6]); s += LC; }
  const pr = [[.09, -.17], [.01, -.02], [.33, .035], [.345, .06], [.43, .06], [.445, .035], [.96, 0], [.96, -.17]], col = [ACQUA, ACQUA, ACQUA, GRAFITE, GRAFITE, CREMA, CREMA, CREMA], via = new Set([4, 9, 17]), pende = 21;
  pieni.forEach(([a, b, n], q) => {
    if (via.has(q)) return; const g = r() * 9, am = .03 + .06 * r(), f = (i, j) => { const t = i / n, [x, z, nx, nz] = giro(mix(a + .012, b - .012, t)), [h, o] = pr[j], d = o + am * rum(t * 2.3 + g, h * 1.7 + q) + .03 * (r() - .5) * (j > 1 && j < 6) - (i === 0 || i === n ? .012 : 0); return [x + nx * d, h + .02 * rum(t * 2 + g, 3), z + nz * d]; };
    M.vernice(CREMA, .46 + .20 * r(), .6); const P0 = f(n, 6), giu = q === pende ? p => { const x = p[0] - P0[0], y = p[1] - P0[1], z = p[2] - P0[2], c = Math.cos(.55), e = Math.sin(.55), l = Math.hypot(x, z); return [P0[0] + x * (l * c + y * e) / (l || 1), P0[1] + y * c - l * e, P0[2] + z * (l * c + y * e) / (l || 1) + .04]; } : p => p;
    M.griglia((i, j) => giu(f(i, j)), n, 7, { colore: (i, j) => col[j] }); M.vernice([.13, .10, .078], .7); if (q !== pende) M.griglia((i, j) => { const [x, z, nx, nz] = giro(mix(a, b, i / n)); return [x - nx * .035, .03 + j * .92, z - nz * .035]; }, n, 1, { gira: true });
  });
  // telaio dietro la fascia, dove si vede
  ferraccio(M); for (const [a, b] of [...via].map(q => pieni[q])) for (const h of [.16, .82]) { const p = giro(a - .1), q = giro(b + .1); trave(M, [p[0] - p[2] * .12, h, p[1] - p[3] * .12], [q[0] - q[2] * .12, h, q[1] - q[3] * .12], .06, .10, [0, 1, 0], false); }
  // copertura grecata: moduli di quattro falde, alcuni volati via, altri arricciati dal vento
  const passo = .235, nf = Math.floor(2 * (PX - .15) / passo), stato = Array.from({ length: Math.ceil(nf / 4) }, () => [r(), r(), r()]); stato[4][0] = stato[9][0] = stato[13][0] = .01; stato[6][0] = stato[16][0] = .99;
  M.vernice([.19, .165, .135], .66); grecata(M, nf, k => { const m = stato[k >> 2], z = zmax(-PX + .15 + (k + .5) * passo); return m[0] < .10 ? null : m[0] > .95 ? [[-z, z * (.05 + .5 * m[1])]] : [[-z, z]]; }, (u, v, h, k) => { const m = stato[k >> 2], ar = m[0] > .95 ? Math.max(0, v + 1.5) ** 2 * .055 : m[0] > .86 ? Math.max(0, v - 2.6) ** 2 * .14 : 0; return [-PX + .15 + u * passo, .90 + h * .06 + ar + m[2] * .02, v]; }, { nv: 2, gira: true, sotto: Q => Q.vernice([.135, .115, .095], .6) });
  // ossatura: due travi lunghe a doppia T, travetti, controsoffitto a pannelli sopravvissuto a metà
  ferraccio(M, 1.1); const tx = [-9.2, -7.4, -6.2, -3, 1, 5, 9.25]; for (const z of [-1.35, 1.35]) for (let k = 0; k < 6; k++) putrella(M, [tx[k], .53, z], [tx[k + 1], .53, z], .22, .42);
  for (let k = 0; k < 11; k++) { const x = -8.75 + k * 1.75, z = zmax(x); M.vernice([.13, .085, .060], .7); trave(M, [x, .82, -z], [x, .82, 0], .09, .15, [0, 1, 0], false); trave(M, [x, .82, 0], [x, .82, z], .09, .15, [0, 1, 0], false); ferraccio(M); if (k % 2) for (const s of [1, -1]) asta(M, [x, .74, s * z * .97], [x, .13, s * z * .97], .03); }
  M.vernice([.30, .265, .20], .46, .7); for (let i = 0; i < 11; i++) for (let j = 0; j < 6; j++) { const x = -8.55 + i * 1.71, z = -3.95 + j * 1.58, c = r(), c2 = r(), fuori = Math.abs(j - 2.5) > 2; if (Math.abs(x) + .75 > PX - .3 || Math.hypot(Math.max(0, Math.abs(x) + .8 - PX + PR), Math.max(0, Math.abs(z) + .75 - PZ + PR)) > PR - .1 || c > (fuori ? .66 : .34) || (Math.abs(Math.abs(x) - 7.3) < 1.2 && Math.abs(z) < 2)) continue;
    const giu = c2 > .84 && Math.abs(x) > 6.1 ? 1.1 : c2 > .7 ? .10 : 0, w = .82, l = .76; foglio(M, (a, b) => { const u = a - 1, v = b / 2 * 2 * l; return [x + u * w, .12 - v * Math.sin(giu) - .025 * (1 - u * u) * (b % 2) + .02 * c2, z - l + v * Math.cos(giu)]; }, 2, 2, { nudo: giu < .5, tagli: giu > .5, sp: .03 }); }
  // teli buttati sopra i buchi e legati: scavalcano il bordo e pendono davanti
  for (const [x0, x1, dietro, giu, k, s] of [[2.9, 6.3, -1.2, 1.35, 1, 3], [-3.5, -1.2, .8, .85, .82, 8]]) { tela(M, k); const n = 6; foglio(M, (i, j) => { const u = i / n, x = mix(x0, x1, u), pi = .05 * Math.sin(u * 19 + s); if (j < 3) return [x + .05 * rum(j, s), 1.02 + .05 * rum(i * .9, j + s) + (j === 2 ? .03 : 0), mix(dietro, PZ + .02, j / 2)]; const q = (j - 2) / 3; return [x + (u - .5) * -.18 * q, 1.0 - giu * q * (.82 + .22 * rum(i * 1.3 + s, 2)), PZ + .13 + pi + .06 * q]; }, n, 5, { nudo: true, tagli: false, gira: true, colore: (i, j, p) => V.per(TELA, k * (.82 + .3 * rum(i * .7 + s, j * .9))), buco: (i, j) => j === 5 ? .55 + rum(i * 2.1, s) : 1 }); ferraccio(M); for (const x of [x0 + .1, x1 - .1]) M.tubo([[x, 1.0, PZ + .15], [x + .02, .30, PZ + .16], [x, -.02, PZ - .10]], .022, 3, { aperto: true }); }
  // lettere di lamiera sul bordo davanti, con il loro telaio; la Z è caduta, vedi isole()
  ferraccio(M); for (const h of [1.32, 2.28]) asta(M, [-5.3, h, 4.42], [5.35, h, 4.42], .045); for (let k = 0; k < 6; k++) { const x = -5 + k * 2.03; asta(M, [x, .95, 4.42], [x, 2.36, 4.42], .045); asta(M, [x, 2.28, 4.42], [x, .97, 3.2], .04); }
  M.vernice(ROSSO, .55, .6); scritta(M, 'BENZINA', [0, 1.83, 4.56], [1, 0, 0], [0, 1, 0], 1.55, { aria: 1.7, sp: .12, ogni: k => k === 3 ? null : k === 1 ? { storta: -.05 } : k === 5 ? { storta: .16, giu: .2 } : {} });
});
// ------------------------------------------------------------------ piloni e marciapiedi
const PIL = 7.45, ZETA = [-7.55, .74, 4.55];
function piloni(M) {
  for (const s of [1, -1]) {
    const rotto = s < 0, cima = quota(s * PIL, 0) + .16, r = caso(rotto ? 7 : 8), asse = y => s * PIL - (rotto ? .42 * sm(.6, 2.35, y) * sm(cima + .4, 2.35, y) : 0), mz = y => [mix(.33, .21, y / cima), mix(.52, .33, y / cima)], P = (y, u, v) => { const [a, b] = mz(Math.max(0, y)); return [asse(y) + u * a, y, v * b]; };
    const Y = rotto ? [0, 1.1, 1.9, 2.35, 2.8, 3.6, cima] : [0, 1.5, 3, 4.5, cima]; ferraccio(M, 1.1);
    for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) M.tubo(Y.map(y => P(y, u, v)), .055, 4, { aperto: true });
    const nb = 9; for (let k = 0; k < nb; k++) { const y0 = .1 + k * (cima - .5) / nb, y1 = .1 + (k + 1) * (cima - .5) / nb, g = k % 2 ? 1 : -1; for (const q of [1, -1]) { trave(M, P(y0, q, g), P(y1, q, -g), .07, .02, [q, 0, 0], false); trave(M, P(y0, g, q), P(y1, -g, q), .07, .02, [0, 0, q], false); } }
    // rivestimento di lamiera, strappato in alto e crepato dalla ruggine in basso
    const alto = rotto ? [3.3, 1.9, 2.7, 4.2] : [4.9, 2.6, 5.2, 3.7]; for (let k = 0; k < 4; k++) { const v0 = [[1, 0], [0, 1], [-1, 0], [0, -1]][k], w = [-v0[1], v0[0]]; M.vernice(ACQUA, .58, .6); foglio(M, (i, j) => { const y = mix(-.1, alto[k] + .25, j / 8), t = 1 - i, p = P(y, v0[0] + w[0] * t, v0[1] + w[1] * t), d = .035 + .05 * rum(i * .8 + k * 3, y * .9 + s) * (i === 1 ? 1 : .4) + (rotto ? .09 * Math.exp(-(((y - 2.35) / .3) ** 2)) * (i === 1 ? 1 : 0) * (k === 2 ? 1 : -1) : 0); return [p[0] + v0[0] * d, y, p[2] + v0[1] * d]; }, 2, 8, { nudo: true, sp: .03, buco: (i, j, p) => alto[k] - p[1] + .5 * rum(i * 1.4 + k * 5, 2.2 + s) , colore: (i, j, p) => p[1] > 1.55 ? CREMA : p[1] > 1.2 ? GRAFITE : ACQUA }); }
    // testa a T e fazzoletti, piastra a terra
    ferraccio(M, 1.2); putrella(M, [s * PIL, cima, -1.95], [s * PIL, cima, 1.95], .26, .30); for (const g of [1, -1]) { trave(M, P(cima - 1.35, 0, g * .8), [s * PIL, cima - .15, g * 1.75], .16, .12); } trave(M, [s * PIL, .17, 0], [s * PIL, .24, 0], 1.0, 1.35, [0, 0, 1]); for (const u of [-.4, .4]) for (const v of [-.56, .56]) dado(M, [s * PIL + u, .24, v], [0, 1, 0], .05);
    if (rotto) { // puntelli saldati in fretta: due tubi, una rotaia, il castello di traversine sotto l'ala
      M.vernice(GIALLO, .66); M.tubo([[-9.05, -.4, 1.15], [-7.62, cima - .3, .62]], .085, 7); ferraccio(M); putrella(M, [-8.9, -.4, -1.25], [-7.62, cima - .35, -.62], .10, .14); M.ferro(.6); for (const y of [2.05, 2.75]) trave(M, [asse(y) - .40, y, 0], [asse(y) + .40, y, 0], 1.16, .09, [0, 1, 0]);
    }
  }
}

/** Marciapiede ovale di cemento con il bordo a strisce e gli archi di tubo che proteggono le pompe */
function isole(M) {
  for (const s of [1, -1]) {
    const x0 = s * PIL, w = .70, l = 3.75, q = [], r = caso(5 + s); for (const g of [1, -1]) { for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI; q.push([g * Math.cos(a) * w, g * (l - w + Math.sin(a) * w)]); } for (const z of [1.95, .85, -.85, -1.95]) q.push([-g * w, g * z]); }
    const n = q.length, orlo = q.map(() => .035 + .05 * r() ** 3), alto = q.map(() => .20 - .05 * r() ** 4), G = (k, d, y) => { const [a, b] = q[(k + n) % n]; return [x0 + a * (1 - d / w), y, b * (1 - d / l)]; };
    for (let k = 0; k < n; k++) { const j = (k + 1) % n, f = Math.floor(k / 1.5) % 2; cemento(M, f ? [.235, .185, .10] : [.10, .088, .075]); const o = [q[k][0] + q[j][0], 0, q[k][1] + q[j][1]], a = orlo[k], b = orlo[j]; M.poli([G(k, 0, -.4), G(j, 0, -.4), G(j, 0, alto[j] - b), G(k, 0, alto[k] - a)], o); M.poli([G(k, 0, alto[k] - a), G(j, 0, alto[j] - b), G(j, b, alto[j]), G(k, a, alto[k])], [o[0], 2, o[2]]); }
    cemento(M); M.griglia((i, j) => { const [a, y, b] = G(i, orlo[i % n], alto[i % n]), t = [0, .2, .999][j]; return [mix(a, x0, t), y + .012 * rum(a * 3, b * 3 + j) * (j ? 1 : 0), mix(b, lim(b, w - l, l - w), t)]; }, n, 2, { chiusa: true, gira: true, normale: () => [0, 1, 0] });
    M.vernice(GIALLO, .68); const arco = (z, storto) => { M.tubo(morbida([[x0 - .52, -.4, z], [x0 - .52 + storto * .15, .62, z + storto * .35], [x0 - .36 + storto * .25, .84, z + storto * .55], [x0 + .36 + storto * .1, .84, z + storto * .4], [x0 + .52, .62, z + storto * .2], [x0 + .52, -.4, z]], 2), .055, 6, { aperto: true }); }; arco(l + .22, s < 0 ? -.9 : .12); if (s > 0) arco(-l - .22, .3);
  }
  // la Z caduta dall'insegna, appoggiata all'arco piegato
  M.vernice(ROSSO, .55, .6); scritta(M, 'Z', ZETA, [1, .10, .12], [-.06, .93, -.36], 1.55, { sp: .12 });
}
/** Una pompa di prima del crollo: quadrante tondo con la lancetta ferma, globo di vetro, tubo di gomma. op: col, globo: 'sano' | 'rotto', aperta: senza sportello, tubo: 'su' | 'giu', storta, rug, seme */
function pompa(M, o, rot, op = {}) {
  M.con(o, op.storta ? p => ruota(0, rot, 0)(ruota(op.storta[0], 0, op.storta[1])(p)) : ruota(0, rot, 0), 1, () => {
    const Y = [[0, .37, .28], [.10, .37, .28], [.115, .33, .245], [1.26, .335, .25], [1.285, .355, .27], [1.36, .355, .27], [1.385, .33, .245], [1.60, .325, .24], [1.82, .31, .225], [1.95, .25, .17], [2.0, .13, .09]], n = 12, sg = Math.sign, se = op.seme || 1, rug = op.rug ?? .58;
    const P = (i, j) => { const a = (i - .5) / n * 6.28318, c = Math.cos(a), s = Math.sin(a), [y, w, d] = Y[j], b = j === 3 || j > 6 ? .035 * rum(c * 1.7 + se * 3, y * 1.9 + s) : 0; return [sg(c) * Math.abs(c) ** .34 * (w + b), y, sg(s) * Math.abs(s) ** .34 * (d + b)]; };
    // carcassa con l'oblò del quadrante
    M.vernice(op.col, rug, .6); foglio(M, P, n, 10, { chiusa: true, gira: true, nudo: true, sp: .02, colore: (i, j) => j < 2 ? GRAFITE : j > 3 && j < 6 ? [.16, .15, .13] : j < 4 ? op.col : CREMA, buco: (i, j, p) => p[2] > .12 ? Math.hypot(p[0], p[1] - 1.61) - .165 : 1 });
    M.cromo(.5); M.tornio([[.205, -.005], [.19, .025], [.165, .02], [.158, -.03]], 12, [0, 1.61, .235], [0, 0, 1]); tinta(M, [.33, .295, .22]); M.poli(Array.from({ length: 12 }, (_, k) => [Math.cos(k * .5236) * .172, 1.61 + Math.sin(k * .5236) * .172, .218]), [0, 0, 1]);
    nero(M, .02); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28318, c = Math.cos(a), s = Math.sin(a), q = (x, y) => [x * c - y * s, 1.61 + x * s + y * c, .222]; M.poli([q(.10, -.008), q(.145, -.008), q(.145, .008), q(.10, .008)], [0, 0, 1]); } M.vernice(ROSSO, .2); const ago = 2.2 + se * 1.7; trave(M, [-Math.cos(ago) * .03, 1.61 - Math.sin(ago) * .03, .226], [Math.cos(ago) * .13, 1.61 + Math.sin(ago) * .13, .226], .008, .016, [0, 0, 1], false);
    M.vernice(op.col, rug + .08, .6); trave(M, [0, .24, .252], [0, .96, .252], .47, .022, [0, 0, 1]); M.cromo(.5); trave(M, [.16, .56, .27], [.16, .68, .27], .025, .03, [0, 0, 1]); M.vernice(CREMA, .55); trave(M, [0, 1.10, .256], [0, 1.22, .256], .42, .018, [0, 0, 1]);
    // tubo di gomma e pistola: sul fianco, oppure per terra
    M.gomma(.028, .75); const T = op.tubo === 'giu' ? [[.33, 1.48, .02], [.52, 1.50, .05], [.60, 1.1, .12], [.50, .35, .30], [.62, .02, .62], [1.0, .03, .85], [1.35, .03, .55]] : [[.33, 1.48, 0], [.50, 1.52, 0], [.60, 1.05, .03], [.56, .32, .06], [.47, .24, .10], [.43, .55, .12], [.41, .98, .10]], f = T[T.length - 1], giu = op.tubo === 'giu'; M.tubo(morbida(T, 2), .030, 4, { aperto: true });
    M.cromo(.5); M.tubo(giu ? [f, V.add(f, [.10, .02, -.12]), V.add(f, [.24, -.01, -.24])] : [f, V.add(f, [0, .15, 0]), V.add(f, [-.02, .22, .09]), V.add(f, [-.03, .17, .26])], .028, 5); if (!giu) { ferraccio(M); trave(M, [.33, 1.13, .10], [.46, 1.13, .10], .10, .03); }
    // globo in cima: una lente di vetro lattiginoso, oppure solo il cerchio rimasto
    ferraccio(M); asta(M, [0, 1.97, 0], [0, 2.08, 0], .06, 6); if (op.globo === 'sano') { tinta(M, CREMA, .35); const g = [[.0004, -.075], [.17, -.06], [.215, -.03], [.215, .03], [.17, .06], [.0004, .075]]; M.griglia((i, j) => { const a = i / 11 * 6.28318; return [Math.cos(a) * g[j][0], 2.28 + Math.sin(a) * g[j][0], g[j][1]]; }, 11, 5, { chiusa: true, colore: (i, j) => j > 1 && j < 4 ? ROSSO : [.40, .37, .30] }); }
    else { M.cromo(.6); const c = []; for (let k = 0; k <= 10; k++) { const a = -1.4 + k * .55; c.push([Math.cos(a) * .2, 2.27 + Math.sin(a) * .2, .02 * Math.sin(k)]); } M.tubo(c, .022, 4); tinta(M, [.36, .34, .28], .25); M.poli([[-.10, 2.09, 0], [.13, 2.11, 0], [.17, 2.25, 0], [.04, 2.20, 0]], [0, 0, 1]); }
  });
}
/** L'unica che funziona: una pompa a mano imbullonata sul coperchio di un fusto. Pesca dal serbatoio interrato, il tombino è lì accanto */
function pompaAMano(M, o, rot) {
  M.con(o, ruota(0, rot, 0), 1, () => {
    grafite(M, .5); bidone(M, [0, .44, 0], [0, 1, 0], .30, .88, { seg: 11, ammacca: .8, seme: 4 }); M.vernice(ROSSO, .5); M.griglia((i, j) => { const a = i / 11 * 6.28318; return [Math.cos(a) * .306, .40 + j * .10, Math.sin(a) * .306]; }, 11, 1, { chiusa: true, gira: true });
    // piastra, cilindro d'ottone lucidato dalle mani, bocca, leva lunga con il manico fasciato
    ferraccio(M, 1.3); trave(M, [0, .87, 0], [0, .92, 0], .30, .30, [0, 0, 1]); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) dado(M, [x * .11, .92, z * .11], [0, 1, 0], .024, 5); ottone(M); M.tornio([[.10, .92], [.10, .95], [.075, .97], [.075, 1.42], [.095, 1.44], [.095, 1.49], [.03, 1.52], [.03, 1.60]], 9, [0, 0, 0], [0, 1, 0]);
    M.tubo(morbida([[0, 1.34, .06], [0, 1.36, .22], [0, 1.30, .34], [0, 1.16, .37]], 2), .036, 6, { aperto: true }); M.ferro(.35, [.20, .185, .165]); asta(M, [0, 1.58, 0], [0, 1.66, .0], .026, 5); trave(M, [0, 1.46, -.10], [0, 1.66, -.16], .07, .03, [0, 0, 1]); trave(M, [0, 1.70, .03], [0, 1.58, -.16], .035, .05); trave(M, [0, 1.58, -.16], [.10, 1.30, -.98], .035, .05); M.stoffa([.09, .05, .028], .7); M.tubo([[.075, 1.375, -.78], [.105, 1.29, -1.02]], .034, 6);
    // il tubo va a riempire una tanica, con l'imbuto e la tela che fa da filtro
    M.gomma(.028, .75); M.tubo(morbida([[0, 1.18, .37], [.02, .95, .42], [.10, .72, .55], [.16, .70, .66]], 2), .032, 5, { aperto: true }); tanica(M, [.17, 0, .66], .3, ROSSO); ferraccio(M, 1.6); M.tornio([[.022, .50], [.028, .58], [.125, .72], [.13, .72]], 9, [.155, 0, .60], [0, 1, 0]); tela(M, .8); M.tornio([[.02, .60], [.115, .725], [.14, .73], [.15, .69]], 9, [.155, 0, .60], [0, 1, 0]);
  });
}
function pompe(M) {
  const h = .19; pompa(M, [PIL - .02, h, 1.55], -1.12, { col: ROSSO, globo: 'sano', seme: 1, tubo: 'su' }); pompaAMano(M, [PIL - .05, h, 2.85], -.75);
  pompa(M, [-PIL, h - .03, 2.0], 1.25, { col: ROSSO, globo: 'rotto', seme: 3, tubo: 'giu', storta: [-.05, .13], rug: .68 });
  // delle altre due restano la piastra e i tubi tagliati; una carcassa è stata sdraiata e fa da panca
  ferraccio(M, 1.2); for (const [x0, z0] of [[-PIL, -2.1], [PIL, -2.2]]) { trave(M, [x0 - .3, .22, z0], [x0 + .3, .22, z0], .5, .05); for (const [x, z, a] of [[-.12, .1, .5], [.1, -.1, .28]]) M.tubo([[x0 + x, .2, z0 + z], [x0 + x, .2 + a, z0 + z], [x0 + x + .12, .3 + a, z0 + z + .05]], .04, 5, { aperto: true }); }
}
// ------------------------------------------------------------------ l'insegna sulla torre, che adesso è un posto di vedetta
/* Un prisma a tre lati in cima a un traliccio: una faccia guarda chi arriva dal rettilineo, una chi entra nel piazzale. Il terzo lato ha perso i pannelli: da dietro si vedono telaio e montanti.
   VERSI: dove guardano le due facce (angolo da +Z verso +X). SPIGOLO: l'angolo fra le due, dove arriva la scala. TY: sotto e sopra dell'insegna. PIANO: quota del pavimento della vedetta. */
const INS = [-13.4, 0, 1.6], VERSI = [.70, -1.3944], SPIGOLO = -.3472, LATO = 7.5, TY = [7.3, 11.5], PIANO = 11.68, SCALA = { z0: 14.25, z1: 3.30, w: .40 };
const attorno = (a, q, y) => [INS[0] + Math.sin(a) * q, y, INS[2] + Math.cos(a) * q], spigolo = (k, l, y) => attorno(SPIGOLO + k * 2.0944, l / 1.732, y), torre = t => mix(1.55, 1.0, t);
function insegna(M) {
  // dado di cemento spaccato e torre a traliccio
  M.con(INS, ruota(0, VERSI[0], 0), 1, () => {
    cemento(M); foglio(M, (i, j) => { const a = (i + .5) / 4 * 6.28318, k = [1.02, 1, .93, .0][j]; return [Math.sign(Math.cos(a)) * 1.20 * k, [-1.2, .50, .58, .58][j] + (j > 0 && j < 3 ? .10 * rum(i * 2.3, 4) : 0), Math.sign(Math.sin(a)) * 1.20 * k]; }, 4, 3, { chiusa: true, gira: true, nudo: true, tagli: false });
    ferraccio(M, 1.25); traliccio(M, [0, .3, 0], [0, TY[1], 0], torre, torre, 7, { su: [0, 0, 1], c: .14, r: .038, passo: 7, manca: (k, i, g) => g && k === 2 && i === 1 });
  });
  // telaio del prisma: due triangoli, tre montanti, razze fino alla torre, due diagonali sul lato rimasto aperto
  ferraccio(M, 1.1); for (const y of TY) for (let k = 0; k < 3; k++) trave(M, spigolo(k, LATO + .3, y), spigolo(k + 1, LATO + .3, y), .26, .24); for (let k = 0; k < 3; k++) trave(M, spigolo(k, LATO + .2, TY[0]), spigolo(k, LATO + .2, TY[1]), .24, .24, [0, 0, 1], false);
  for (const y of [TY[0] + .1, TY[1] - .3]) for (let k = 0; k < 3; k++) trave(M, attorno(0, 0, y), spigolo(k, LATO, y), .10, .12, [0, 1, 0], false); asta(M, spigolo(1, LATO, TY[0]), spigolo(2, LATO, TY[1]), .045); asta(M, spigolo(2, LATO, TY[0]), spigolo(1, LATO, TY[1]), .045);
  const mezzo = (TY[0] + TY[1]) / 2, b = LATO / 2; for (const q of [0, 1]) M.con(attorno(VERSI[q], LATO / 3.464, 0), ruota(0, VERSI[q], 0), 1, () => {
    const r = caso(77 + q), manca = q ? [6] : [3], molle = q ? 1 : 6; ferraccio(M); for (const x of [-1.87, 0, 1.87]) trave(M, [x, TY[0], -.05], [x, TY[1], -.05], .09, .09, [0, 0, 1], false); trave(M, [-b, mezzo, -.05], [b, mezzo, -.05], .08, .08, [0, 1, 0], false);
    // otto fogli di lamiera smaltata, ognuno piegato a modo suo: uno è volato via, uno è rimasto appeso per un angolo
    for (let k = 0; k < 8; k++) { const l = r(), g = r() * 9; if (manca.includes(k)) continue; const x0 = -b + .02 + (k % 4) * 1.865, y0 = k > 3 ? mezzo + .01 : TY[0] + .04, giu = k === molle ? .13 : 0; M.vernice(V.per(CREMA, .74 + .34 * l), .40 + .26 * r(), .62); M.griglia((i, j) => { const u = i / 3 * 1.855, v = j / 3 * 2.05, a = u - (giu ? 1.855 : 0), c = v - (giu ? 2.05 : 0); return [x0 + (giu ? 1.855 : 0) + a * Math.cos(giu) - c * Math.sin(giu), y0 + (giu ? 2.05 : 0) + a * Math.sin(giu) + c * Math.cos(giu), .10 + .075 * rum(u * 1.1 + g, v * .9) + (giu ? .10 * (3 - i) / 3 : 0)]; }, 3, 3); }
    // le lettere di ferro. Dove una è caduta resta la vernice di prima, che lì sotto non ha preso sole
    const riga = (t, y, h, persa, storta) => { M.vernice([.125, .090, .062], .22, .6); scritta(M, t, [0, y, .165], [1, 0, 0], [0, 1, 0], h, { aria: 1.05, sp: .008, retro: false, ogni: k => k === persa ? {} : null }); grafite(M, .22); scritta(M, t, [0, y, .235], [1, 0, 0], [0, 1, 0], h, { aria: 1.05, sp: .13, retro: false, ogni: k => k === persa ? null : k === storta ? { storta: t === 'ULTIMA' ? -.30 : .24, giu: .55 } : {} }); }; riga('ULTIMA', mezzo + 1.06, 1.42, q ? -1 : 3, q ? 2 : 5); riga('SOSTA', mezzo - 1.03, 1.55, q ? 2 : 3, q ? 4 : -1);
  });
  // tiranti piantati nella sabbia
  ferraccio(M); for (const [a, p] of [[[-13.7, 7.1, 1.3], [-19.9, -.1, .4]], [[-13.5, 7.1, 1.0], [-16.2, -.1, -5.4]], [[-13.0, 7.0, 1.4], [-10.4, -.1, -4.9]]]) { fune(M, a, p, .18, .032, 3); M.tubo([V.add(p, [0, -.6, 0]), V.add(p, V.per(V.n(V.sub(a, p)), .42))], .055, 5); }
  // la T di SOSTA è ancora dove si è piantata
  ferraccio(M, .62); scritta(M, 'T', [-16.9, .42, 4.7], [.80, .30, .52], [-.34, .94, -.05], 1.55, { sp: .13 }); cumulo(M, [-17.8, 0, 4.35], [-16.0, 0, 5.2], [-.42, 0, .9], .26, .8, 4, 5); cumulo(M, [-16.0, 0, 5.0], [-17.8, 0, 4.2], [.42, 0, -.9], .30, .9, 6, 5);
}
/** La vedetta. Riferimento: centro della torre, +Z verso lo spigolo dove arriva la scala */
function vedetta(M) {
  const R = 4.62, largo = z => (R - z) * .5774;
  M.con(INS, ruota(0, SPIGOLO, 0), 1, () => {
    // la scala di un'autobotte dei pompieri: due tronconi infilati, con le sponde a traliccio e i pioli lucidati dagli stivali
    const F = [0, -.12, SCALA.z0], T = [0, PIANO - .02, SCALA.z1], d = V.n(V.sub(T, F)), n = V.n(V.x([1, 0, 0], d)), su = V.per(n, n[1] < 0 ? -1 : 1), P = (t, x, h) => V.add(V.add(V.mix(F, T, t), [x, 0, 0]), su, h), lungo = V.l(V.sub(T, F));
    for (const [t0, t1, w, h0, c] of [[0, .57, SCALA.w + .07, -.10, ROSSO], [.47, 1, SCALA.w, 0, null]]) {
      if (c) M.vernice(c, .56, .6); else ferraccio(M, 1.5); for (const s of [1, -1]) { trave(M, P(t0, s * w, h0 - .04), P(t1, s * w, h0 - .04), .05, .09, su, true); asta(M, P(t0 + .02, s * w, h0 + .40), P(t1 - .01, s * w, h0 + .40), .026); const m = 8; for (let k = 0; k <= m; k++) { const t = mix(t0 + .02, t1 - .01, k / m); asta(M, P(t, s * w, h0), P(t, s * w, h0 + .40), .017, 3); if (k < m) asta(M, P(t, s * w, h0), P(mix(t0 + .02, t1 - .01, (k + 1) / m), s * w, h0 + .40), .015, 3); } }
      M.ferro(.30, [.24, .225, .20]); const m = Math.round((t1 - t0) * lungo / .37); for (let k = 0; k < m; k++) { const t = mix(t0, t1, (k + .6) / m); if (c || t > .57) asta(M, P(t, -w, h0 + .01), P(t, w, h0 + .01), .024, 4); }
    }
    legno(M, .8); trave(M, [-.95, .02, SCALA.z0 + .12], [.95, .06, SCALA.z0 + .10], .26, .24); ferraccio(M); for (const s of [1, -1]) { asta(M, [s * .78, -.6, SCALA.z0 - .2], [s * .74, .55, SCALA.z0 - .1], .045, 5); catena(M, [s * .74, .45, SCALA.z0 - .1], P(.035, s * .47, .1), .03, .14); } trave(M, [-.62, PIANO - .10, SCALA.z1 + .05], [.62, PIANO - .10, SCALA.z1 + .05], .10, .16);
    // pavimento di assi spaiate, qualcuna più corta
    const r = caso(88); for (let k = 0; k < 15; k++) { const z = SCALA.z1 - .19 - k * .372, x = largo(z) - .06; legno(M, .62 + .55 * r()); trave(M, [-x + .25 * r() * (k > 3), PIANO - .035 + .012 * r(), z], [x - .25 * r() * (k > 3), PIANO - .035 + .012 * r(), z], .345, .065); }
    // parapetto: ogni lato con quello che c'era. fianco(g): x lungo il bordo, y dal pavimento, +z in fuori
    const fianco = (g, f) => M.con([Math.sin(g) * R / 2, PIANO, Math.cos(g) * R / 2], ruota(0, g, 0), 1, f), paletto = (x, h = 1.12) => asta(M, [x, -.5, -.02], [x, h, -.02], .035, 5);
    fianco(-1.0472, () => { // verso il rettilineo: un cartello di curva, un guardrail, una portiera con il finestrino da cui guardare
      ferraccio(M, 1.1); for (const x of [-3.7, -2.1, -.3, 1.35, 2.55]) paletto(x); for (const y of [.42, .74]) M.griglia((i, j) => [-3.85 + i * 1.02, y + j * .075 - .15, .05 + [0, .055, 0, .055, 0][j] + .03 * rum(i * 1.3, y)], 4, 4); 
      M.vernice([.34, .30, .225], .42, .6); trave(M, [-1.95, .62, .09], [.15, .56, .09], .012, .86, [0, 1, 0]); M.vernice([.045, .042, .039], .34, .6); for (let k = 0; k < 4; k++) { const x = -1.72 + k * .5; for (const s of [1, -1]) M.poli([[x, .59 + s * .40 - .02, .098], [x + .24, .59 + s * .40 - .02, .098], [x + .44, .58, .098], [x + .20, .58, .098]], [0, 0, 1]); }
      sportello(M, [.42, .02, .07], GIALLO, 1);
    });
    fianco(1.0472, () => { // verso il piazzale: lamiera grecata, un cofano, un'altra portiera
      ferraccio(M, 1.1); for (const x of [-2.55, -1.2, .55, 2.2, 3.75]) paletto(x); M.vernice([.17, .15, .125], .66, .7); M.griglia((i, j) => [-2.55 + i * .16, .06 + j * .98 + .03 * rum(i * .6, 4), .05 + (i % 4 > 1 ? .05 : 0) + .02 * rum(i * .4, j)], 11, 1); M.vernice(ROSSO, .6, .6); foglio(M, (i, j) => { const u = i / 4 - .5, v = j / 2; return [1.38 + u * 1.55 * (1 - .12 * v), .05 + v * 1.12 + .03 * rum(i, 2), .06 + .10 * (1 - 4 * u * u) + .03 * v]; }, 4, 2, { nudo: true, sp: .03 }); sportello(M, [2.32, .02, .07], ACQUA, 0);
    });
    fianco(3.14159, () => { ferraccio(M, 1.1); for (const x of [-3.7, -1.3, 1.2, 3.6]) paletto(x, 1.08); for (const y of [.55, 1.05]) asta(M, [-3.75, y, -.02], [3.7, y + .03, -.02], .028); tela(M, .8); M.griglia((i, j) => [-1.3 + i * .62, .98 - j * .86 + .04 * rum(i * 1.4, j), .03 + .05 * Math.sin(i * 2.1) * j], 4, 1, { gira: true }); });
    // telo d'ombra su quattro pali storti
    const TE = [[-3.0, 2.35, -1.9], [3.1, 2.75, -1.95], [1.55, 2.15, 1.35], [-1.75, 2.45, 1.25]]; ferraccio(M, 1.1); for (const p of TE) asta(M, [p[0] * 1.03, PIANO - .3, p[2] * 1.02], [p[0], PIANO + p[1] + .12, p[2]], .035, 5); const r2 = caso(5); foglio(M, (i, j) => { const u = i / 6, v = j / 4, p = V.mix(V.mix(TE[0], TE[1], u), V.mix(TE[3], TE[2], u), v), q = 16 * u * (1 - u) * v * (1 - v); return [p[0] * (1 - .07 * q), PIANO + p[1] - .30 * q + .05 * rum(i * .9, j * 1.1), p[2] * (1.06 - .1 * q)]; }, 6, 4, { nudo: true, tagli: false, gira: true, buco: (i, j) => i > 0 && i < 6 && j > 0 && j < 4 ? (r2() < .06 ? -.4 : 1) : .6 + rum(i * 1.9, j * 2.3), colore: (i, j) => V.per(TELA, .72 + .22 * ((i >> 1) + j) % .44 + .15 * rum(i, j)) });
    // sedile d'auto girato verso il rettilineo, cannocchiale fatto con due fari, campana ricavata da una bombola
    M.con([-1.25, PIANO, -.35], ruota(0, -1.15, 0), 1, () => { M.stoffa([.085, .055, .035], .7); guscio(M, [[.10, .27, .25, .06], [.34, .28, .27, .08], [.40, .24, .23, .08]]); M.con([0, .34, -.24], ruota(-.22, 0, 0), 1, () => guscio(M, [[0, .27, .06, .05], [.52, .25, .06, .05], [.62, .18, .04, .03]])); legno(M); trave(M, [-.24, .05, .1], [.24, .05, .1], .5, .10); });
    M.con([-1.75, PIANO, .95], ruota(0, -1.2, 0), 1, () => { ferraccio(M, 1.2); for (let k = 0; k < 3; k++) asta(M, [Math.cos(k * 2.094) * .30, 0, Math.sin(k * 2.094) * .30], [0, 1.22, 0], .02, 3); ottone(M); M.tubo([[0, 1.27, -.42], [0, 1.31, .05], [0, 1.31, .06], [0, 1.36, .55], [0, 1.36, .56], [0, 1.385, .78]], t => t < .3 ? .035 : t < .7 ? .05 : .075, 7); });
    M.con([1.52, PIANO + 1.98, 1.30], null, 1, () => { ferraccio(M, 1.3); M.tornio([[.15, -.52], [.145, -.48], [.13, -.12], [.07, -.02], [.0004, 0]], 8, [0, 0, 0], [0, 1, 0]); asta(M, [0, -.05, 0], [0, .14, 0], .02, 3); asta(M, [0, -.45, 0], [0, -.95, .02], .014, 3); });
    guardia(M, [-1.95, PIANO, .10], -1.25);
    // il fuoco che di notte fa da faro: un cesto di tondino sul palo più alto, lontano dalla tela
    ferraccio(M, 1.1); const C = CESTO; asta(M, [C[0] * .97, PIANO - .8, C[2] * .97], [C[0], C[1] - .30, C[2]], .055, 6); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28318; asta(M, [C[0] + Math.cos(a) * .14, C[1] - .30, C[2] + Math.sin(a) * .14], [C[0] + Math.cos(a) * .40, C[1] + .28, C[2] + Math.sin(a) * .40], .02, 3); } for (const [q, y] of [[.27, 0], [.40, .27]]) M.tubo(Array.from({ length: 10 }, (_, k) => [C[0] + Math.cos(k / 9 * 6.28318) * q, C[1] + y, C[2] + Math.sin(k / 9 * 6.28318) * q]), .02, 3, { aperto: true });
    brace(M, .42); M.tornio([[.13, -.24], [.27, .02], [.18, .12], [.0004, .17]], 7, C, [0, 1, 0]); chiarore(M, V.add(C, [0, .45, 0]), 1.5, .55); chiarore(M, V.add(C, [0, .6, 0]), 5.5, 2.6, true);
    // un telo chiaro sull'asta: vuol dire che c'è roba da scambiare
    ferraccio(M); asta(M, [3.55, PIANO - .5, -1.98], [3.62, PIANO + 3.7, -2.05], .035, 5); M.stoffa([.25, .20, .135], .85); M.griglia((i, j) => { const u = i / 6, h = mix(.62, .22, u); return [3.62 + .10 * Math.sin(u * 7), PIANO + 3.62 - j * h - u * u * .55, -2.05 - u * 1.75 + .05 * Math.sin(u * 9 + j)]; }, 6, 1);
  });
}
/** Cesto del fuoco, nel riferimento della vedetta */
const CESTO = [-3.62, PIANO + 3.05, -1.98];
/** Portiera d'auto tagliata nel piano XY, faccia +Z, con il finestrino aperto: o angolo in basso a sinistra, g 1 = specchiata */
function sportello(M, o, col, g) { const f = P => g ? P.map(([x, y]) => [1.06 - x, y]) : P; M.vernice(col, .60, .6); ritaglio(M, f([[.05, 0], [1.02, 0], [1.06, .10], [1.06, .60], [1.02, 1.02], [.42, 1.06], [.02, .62], [0, .12]]), .07, o, [1, 0, 0], [0, 1, 0], { buchi: [f([[.12, .66], [.98, .66], [.95, .96], [.46, .99]])] }); M.cromo(.5); const x = o[0] + (g ? .94 : .12); trave(M, [x - .07, o[1] + .52, o[2] + .05], [x + .07, o[1] + .52, o[2] + .05], .03, .03); }
/** La guardia finta: un cappotto su una croce di tubi, con un elmo fatto di una coppa di ruota. Da lontano sembra che lassù ci sia sempre qualcuno */
function guardia(M, o, g) {
  M.con(o, ruota(0, g, 0), 1, () => {
    ferraccio(M); asta(M, [0, 0, 0], [0, 1.62, 0], .03, 5); asta(M, [-.34, 1.38, 0], [.34, 1.40, 0], .03, 4); M.stoffa([.085, .062, .042], .85); M.griglia((i, j) => { const a = i / 9 * 6.28318, [q, y, s] = [[.33, .42, .8], [.27, .90, .75], [.24, 1.12, .72], [.27, 1.36, .62], [.10, 1.47, .9]][j]; return [Math.cos(a) * q, y - (j ? 0 : .10 * rum(i * 1.7, 3)), Math.sin(a) * q * s]; }, 9, 4, { chiusa: true, gira: true }); for (const s of [1, -1]) M.tubo([[s * .20, 1.38, 0], [s * .42, 1.20, .06], [s * (s > 0 ? .40 : .30), .98, .22]], t => .085 - .02 * t, 6, { aperto: true });
    M.stoffa([.20, .155, .105], .9); M.tornio([[.06, 1.42], [.14, 1.48], [.10, 1.55], [.115, 1.66], [.09, 1.76], [.0004, 1.78]], 8, [0, 0, 0], [0, 1, 0]); nero(M, .012); for (const s of [1, -1]) M.poli(Array.from({ length: 6 }, (_, k) => [s * .045 + Math.cos(k * 1.047) * .035, 1.655 + Math.sin(k * 1.047) * .035, .118]), [0, 0, 1]); M.cromo(.45); M.tornio([[.19, 1.70], [.17, 1.73], [.12, 1.81], [.0004, 1.84]], 9, [0, 0, 0], [0, 1, 0]);
    ferraccio(M, 1.2); asta(M, [-.30, .95, .24], [.42, 1.12, .36], .024, 5);
  });
}
// ------------------------------------------------------------------ l'alambicco
/* Riferimento: fila lungo x, davanti (+z) il piazzale. Da destra a sinistra: il mucchio di plastica da sciogliere, il camino, la cisterna sul fuoco, la vasca con il serpentino, i filtri, i fusti pieni all'ombra, lontani dal fuoco.
   CAL: cisterna (centro, raggio, mezza lunghezza). BOCCHE: dove brucia, fra le pile di blocchi. VASCA: centro della vasca del serpentino */
const ALA = [15.4, 0, 5.0], ALG = -1.10, CAL = { x: 1.95, y: 2.04, r: .92, l: 1.62 }, BOCCHE = [1.19, 2.71], VASCA = [-1.35, -.10];
function alambicco(M) {
  const r = caso(31), { x: cx, y: cy, r: R, l: L } = CAL;
  M.con(ALA, ruota(0, ALG, 0), 1, () => {
    // focolare: tre pile di blocchi di cemento anneriti, muro di fondo rischiarato, letto di brace, assi che bruciano
    for (const x of [.42, 1.95, 3.48]) for (let k = 0; k < 4; k++) { const g = (r() - .5) * .07, s = (r() - .5) * .10; cemento(M, V.per(k > 1 ? [.060, .050, .042] : [.165, .140, .115], .8 + .4 * r())); trave(M, [x - g, .015 + k * .255 + .125, -.76 + s], [x + g, .015 + k * .255 + .125, .80 + s], .42, .248); }
    ferraccio(M); for (const x of [.42, 1.95, 3.48]) trave(M, [x, 1.05, -.62], [x, 1.05, .62], .30, .08); for (const x of BOCCHE) {
      const muro = (P, v) => { M.griglia((i, j) => { const p = P(i / 3, j / 2), k = Math.exp(-(((p[1] - .15) / .36) ** 2)); rischiara(M, [1, .26, .040], .03 + .17 * k); return p; }, 3, 2, { normale: () => v }); }; for (const [P, v] of [[(u, h) => [x - .56 + u * 1.12, h * 1.04, -.74], [0, 0, 1]], [(u, h) => [x - .545, h * 1.04, .70 - u * 1.44], [1, 0, 0]], [(u, h) => [x + .545, h * 1.04, -.74 + u * 1.44], [-1, 0, 0]]]) muro(P, v);
      M.griglia((i, j) => { const u = i / 4 * 2 - 1, v = j / 4 * 2 - 1, k = r(); brace(M, .38); M.col = k > .62 ? [.05, .012, .004] : k > .3 ? [1, .15, .015] : [1, .30, .04]; return [x + u * .50, (.05 + .15 * (1 - u * u) * (1 - v * v) + .05 * r()) * (Math.abs(u) + Math.abs(v) > 1.9 ? .2 : 1), .06 + v * .68]; }, 4, 4, { gira: true, colore: () => { const k = r(); return k > .60 ? [.06, .014, .004] : k > .3 ? [1, .15, .015] : [1, .30, .04]; } });
      for (let k = 0; k < 3; k++) { legno(M, .16 + .12 * r()); const a = (r() - .5) * .8, z = .55 + .25 * r(); trave(M, [x - .30 + k * .30 - Math.sin(a) * .5, .14, z - .95], [x - .30 + k * .30 + Math.sin(a) * .3, .22 + .06 * r(), z], .09, .07); }
    }
    // cenere rastrellata davanti, una pala piantata
    M.mat([.095, .082, .068], .95, 0, 0, TIPO.GOMMA); for (const [x, z, q] of [[1.3, 1.35, .75], [2.75, 1.2, .6]]) { const n = 9, P = Array.from({ length: n }, (_, i) => { const a = i / n * 6.28318, e = q * (.75 + .5 * r()); return [x + Math.cos(a) * e, -.01, z + Math.sin(a) * e * .7]; }); for (let i = 0; i < n; i++) piana(M, [P[i], P[(i + 1) % n], [x, .09, z - .1]], [0, 1, 0]); } legno(M); asta(M, [2.62, .05, 1.28], [2.95, 1.25, 1.62], .024, 4); M.ferro(.3, [.18, .17, .155]); ritaglio(M, [[-.12, 0], [.12, 0], [.12, .24], [0, .30], [-.12, .24]], .015, [2.60, .30, 1.26], [1, 0, -.2], [-.24, -.94, -.25]);
    // la cisterna: nera di fuliggine sotto, dove lecca il fuoco; sopra ruggine, polvere e una fascia della vernice di prima
    const S = [[-1, 0], [-1, .6], [-.985, .86], [-.94, 1], [-.36, 1], [-.35, 1.03], [-.30, 1.03], [-.29, 1], [.33, 1], [.34, 1.03], [.39, 1.03], [.40, 1], [.94, 1], [.985, .86], [1, .6], [1, 0]]; M.vernice(CREMA, .58, .65); M.griglia((i, j) => { const t = i / 14 * 6.28318, [u, q] = S[j], b = 1 - .05 * Math.max(0, rum(t * 1.4, u * 3.1)); return [cx + Math.sign(u) * (Math.abs(u) * L + .20 * Math.sqrt(Math.max(0, 1 - (q / .9) ** 2))), cy + Math.cos(t) * R * q * b, Math.sin(t) * R * q * b]; }, 14, 15, { chiusa: true, colore: (i, j) => { const h = Math.cos(i / 14 * 6.28318), k = sm(.35, -.55, h + .25 * rum(i * 1.3, j * .7)); return V.mix(j > 3 && j < 8 ? ROSSO : [.19, .165, .13], [.016, .014, .013], k); } });
    for (const x of BOCCHE) { M.griglia((i, j) => { const t = 3.14159 + (j / 3 - .5) * 1.35; return [x - .52 + i * .52, cy + Math.cos(t) * (R + .012), Math.sin(t) * (R + .012)]; }, 2, 3, { normale: p => V.n([0, p[1] - cy, p[2]]), gira: false }); const v = M.p.length / 3; for (let q = v - 12; q < v; q++) { M.c.splice(q * 3, 3, .9, .22, .035); M.m.splice(q * 4, 4, 0, .16, .3, TIPO.NEON); } }
    // duomo con il collo di cigno di rame, valvola con il contrappeso, manometro grande che si legge dal piazzale
    const dx = cx - .55; ferraccio(M, 1.2); M.tornio([[.33, -.08], [.33, .15], [.41, .16], [.41, .22], [.34, .23], [.17, .36], [.12, .40]], 10, [dx, cy + R, 0], [0, 1, 0]); for (let k = 0; k < 7; k++) { const a = k * .8976; dado(M, [dx + Math.cos(a) * .37, cy + R + .22, Math.sin(a) * .37], [0, 1, 0], .032, 5); }
    rame(M); M.tubo(morbida([[dx, cy + R + .34, 0], [dx, cy + R + .85, 0], [dx - .30, cy + R + 1.20, 0], [.2, cy + R + 1.17, -.03], [-.55, cy + R + .95, -.06], [-.83, cy + R + .55, -.10], [-.83, 3.12, -.10]], 2), t => mix(.105, .052, sm(0, .85, t)), 7, { aperto: true }); M.stoffa([.17, .13, .085]); for (const [p, q, w] of [[[dx, cy + R + .42, 0], [dx, cy + R + .60, 0], .125], [[-.74, 3.72, -.09], [-.83, 3.45, -.10], .085]]) asta(M, p, q, w, 7);
    ferraccio(M); asta(M, [cx + .45, cy + R - .05, .12], [cx + .45, cy + R + .42, .12], .035, 5); asta(M, [cx + .45, cy + R + .24, .12], [cx + .45, cy + R + .24, .34], .028, 4); trave(M, [cx + .45, cy + R + .44, .12], [cx + 1.05, cy + R + .50, .12], .04, .03); M.tornio([[.0004, -.09], [.09, -.08], [.09, .07], [.0004, .08]], 8, [cx + 1.0, cy + R + .38, .12], [0, 1, 0]); manometro(M, [cx + .45, cy + R + .24, .36], .17, .7);
    // scaletta per caricare dal portello, tappo di scarico con il secchio della pece
    ferraccio(M, 1.3); for (const x of [cx + 1.02, cx + 1.36]) asta(M, [x, 0, 1.32], [x, 2.55, .72], .026, 4); for (let k = 0; k < 7; k++) { const t = (k + .7) / 7.6; asta(M, [cx + 1.02, 2.55 * t, 1.32 - .60 * t], [cx + 1.36, 2.55 * t, 1.32 - .60 * t], .02, 3); } 
    // camino: tronconi di tubo e un fusto, nero in cima, con il cappello
    const K = [3.18, -1.22]; M.vernice([.105, .085, .070], .66, .7); M.tubo([[K[0] - .3, .62, -.70], [K[0] - .1, .72, -1.05], [K[0], 1.0, K[1]], [K[0], 1.75, K[1]], [K[0] + .02, 3.4, K[1]], [K[0] + .05, 4.9, K[1] - .02]], .235, 8, { aperto: true }); M.mat([.022, .019, .017], .95, 0, 0, TIPO.OSSO); M.tubo([[K[0] + .05, 4.85, K[1] - .02], [K[0] + .10, 6.0, K[1] - .03], [K[0] + .17, 6.95, K[1] - .05]], t => .225 - .02 * t, 8, { aperto: true }); M.tornio([[.36, 7.12], [.30, 7.16], [.0004, 7.40]], 8, [K[0] + .17, 0, K[1] - .05], [0, 1, 0]); for (let k = 0; k < 3; k++) asta(M, [K[0] + .17 + Math.cos(k * 2.1) * .19, 6.85, K[1] - .05 + Math.sin(k * 2.1) * .19], [K[0] + .17 + Math.cos(k * 2.1) * .28, 7.16, K[1] - .05 + Math.sin(k * 2.1) * .28], .015, 3);
    ferraccio(M); for (const y of [1.75, 3.35, 4.85]) M.tornio([[.235, -.05], [.30, -.045], [.30, .045], [.235, .05]], 8, [K[0] + .03, y, K[1]], [0, 1, 0]); for (const p of [[5.5, -.1, -2.9], [.9, -.1, -4.0], [4.9, -.1, 1.9]]) { fune(M, [K[0] + .06, 5.0, K[1]], p, .10, .022, 3); asta(M, V.add(p, [0, -.4, 0]), V.add(p, [0, .25, 0]), .035); }
    // la vasca del serpentino, tagliata da un silos, su un castello di tubi e traversine; l'acqua si scalda e fuma
    const [vx, vz] = VASCA; ferraccio(M, 1.2); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) asta(M, [vx + a * .66, -.3, vz + b * .66], [vx + a * .58, .86, vz + b * .58], .045); for (const s of [1, -1]) { asta(M, [vx - .64, .12, vz + s * .64], [vx + .60, .80, vz + s * .60], .028); asta(M, [vx + s * .64, .12, vz - .64], [vx + s * .60, .80, vz + .60], .028); } for (const z of [-.52, 0, .52]) { legno(M, .75 + .2 * r()); trave(M, [vx - .82, .93, vz + z], [vx + .82, .93, vz + z], .30, .13); }
    M.vernice([.16, .145, .12], .62, .65); M.tornio([[.79, .99], [.80, 1.42], [.84, 1.44], [.84, 1.51], [.80, 1.53], [.79, 2.10], [.83, 2.13], [.75, 2.13], [.74, 1.88]], 13, [vx, 0, vz], [0, 1, 0]); tinta(M, [.020, .032, .030], .08); M.poli(Array.from({ length: 12 }, (_, k) => [vx + Math.cos(k * .5236) * .76, 1.93, vz + Math.sin(k * .5236) * .76]), [0, 1, 0]);
    rame(M); { const n = 9, giri = 5, P = []; for (let k = 0; k <= n * giri; k++) { const a = k / n * 6.28318; P.push([vx + Math.cos(a) * .52, 3.12 - k / n * .245, vz + Math.sin(a) * .52]); } M.tubo(P, .047, 4, { aperto: true }); M.tubo(morbida([[vx + .25, 1.20, vz + .70], [vx + .25, 1.20, vz + 1.0], [vx + .25, 1.08, vz + 1.12]], 2), .036, 5, { aperto: true }); } ferraccio(M); for (let k = 0; k < 3; k++) { const a = k * 2.094 + .5; asta(M, [vx + Math.cos(a) * .59, 1.9, vz + Math.sin(a) * .59], [vx + Math.cos(a) * .57, 3.24, vz + Math.sin(a) * .57], .022, 3); }
    // quello che gocciola: cono di tela su un treppiede, mezzo fusto pieno d'ambra
    const fx = vx + .25, fz = vz + 1.16; ferraccio(M); for (let k = 0; k < 3; k++) { const a = k * 2.094 + .4; asta(M, [fx + Math.cos(a) * .52, -.03, fz + Math.sin(a) * .52], [fx + Math.cos(a) * .26, .98, fz + Math.sin(a) * .26], .02, 3); } M.tubo(Array.from({ length: 10 }, (_, k) => [fx + Math.cos(k / 9 * 6.28318) * .25, .98, fz + Math.sin(k / 9 * 6.28318) * .25]), .018, 3, { aperto: true }); filtro(M, [fx, .99, fz], .25, .48); mezzoFusto(M, [fx, 0, fz]);
    // la corda con gli altri filtri ad asciugare e gli imbuti appesi
    ferraccio(M); asta(M, [-2.55, -.4, 1.25], [-2.52, 1.95, 1.25], .035, 5); asta(M, [-4.0, -.4, 1.45], [-4.05, 2.05, 1.45], .035, 5); fune(M, [-2.52, 1.9, 1.25], [-4.05, 2.0, 1.45], .07, .015, 4); filtro(M, [-2.86, 1.86, 1.29], .15, .52, .9); filtro(M, [-3.22, 1.84, 1.34], .16, .60, .7); for (const [x, q] of [[-3.60, .19], [-3.88, .13]]) { ferraccio(M, 1.7); M.tornio([[q, 0], [q * .9, .03], [q * .18, q * 1.2], [q * .14, q * 2]], 8, [x, 1.88 - q * 2.1, 1.40], [0, 1, 0]); }
    // rastrelliera: i fusti buoni, all'ombra di un telo. Sulle teste le tacche: quante volte è passato
    ferraccio(M, 1.1); for (const x of [-7.05, -5.35, -3.55]) for (const z of [-.42, .42]) asta(M, [x, -.4, z], [x, 1.78, z], .04); for (const y of [.24, 1.02]) for (const z of [-.40, .40]) trave(M, [-7.2, y, z], [-3.4, y, z], .07, .09); for (const [k, y] of [[0, .62], [1, .62], [2, .62], [3, .62], [4, .62], [0, 1.40], [2, 1.40], [3, 1.40]]) {
      const x = -6.72 + k * .71 + .03 * r(); M.vernice(V.per([GRAFITE, ROSSO, [.10, .085, .07], ACQUA, GRAFITE][(k + (y > 1 ? 2 : 0)) % 5], .8 + .5 * r()), .5 + .2 * r(), .6); fusto(M, [x, y, .02 * r()], [0, 0, 1], .295, .90, { n: 9, nervi: false, base: true, seme: k + y * 7 }); ottone(M); M.tubo([[x, y - .19, .42], [x, y - .19, .53], [x, y - .27, .55]], .018, 4, { aperto: true }); trave(M, [x - .05, y - .15, .50], [x + .05, y - .15, .50], .02, .015); M.mat([.42, .38, .30], .9, 0, 0, TIPO.GOMMA); for (let q = 0; q < 1 + (k * 7 + (y > 1 ? 2 : 0)) % 4; q++) M.poli([[-.012, -.07], [.012, -.07], [.018, .07], [-.006, .07]].map(([a, b]) => [x - .10 + q * .055 + a, y + .10 + b, .432]), [0, 0, 1]); }
    tanica(M, [-6.0, 0, .78], 1.2, ROSSO); tanica(M, [-4.62, 0, .74], 1.7, GRAFITE); mezzoFusto(M, [-5.28, 0, .72], .17, .24);
    { const A = [[-7.35, 2.75, -.95], [-3.1, 3.0, -1.05], [-2.95, 2.3, 1.6], [-7.45, 2.15, 1.55]]; ferraccio(M); for (const p of A) asta(M, [p[0], -.5, p[2]], [p[0], p[1] + .1, p[2]], .035, 5); telo(M, A, 8, 4, .30, 7, .85); }
    // da sciogliere: gusci di televisori, plance, paraurti. Non funziona più niente, ma la plastica brucia bene
    for (const [x, y, z, a, b, c, g, s, v] of [[4.75, .24, .15, .32, .24, .26, .3, 0, 1], [5.45, .21, .35, .28, .21, .24, -.5, .2, 1], [5.2, .19, -.45, .36, .19, .22, 1.2, 0, 0], [6.1, .16, -.05, .42, .14, .20, .2, .1, 0], [5.05, .62, -.05, .26, .20, .22, -.2, .12, 1], [5.75, .52, .10, .34, .15, .18, .9, -.2, 0], [4.55, .16, -.75, .50, .10, .14, .6, .1, 0], [6.0, .20, .85, .24, .20, .20, -1.0, .35, 1], [5.4, .92, .05, .22, .17, .19, .5, -.15, 1]]) M.con([x, y, z], ruota(0, g, s), 1, () => { tinta(M, V.per([.060, .056, .050], .35 + 1.1 * r())); trave(M, [-a, 0, 0], [a, 0, 0], c * 2, b * 2); if (v) { nero(M, .012); M.poli([[-a * .78, -b * .70, c + .004], [a * .78, -b * .70, c + .004], [a * .78, b * .78, c + .004], [-a * .78, b * .78, c + .004]], [0, 0, 1]); } });
    chiarore(M, [cx, .55, .85], 1.9, .55); cumulo(M, [3.75, 0, -1.6], [-.4, 0, -1.0], [0, 0, -1], .34, 1.2, 9, 6);
  });
}
/** Dove brucia il fuoco sotto la cisterna, nel riferimento del luogo */
const FIAMME = BOCCHE.map(x => V.add(ruota(0, ALG, 0)([x, .16, .12]), ALA));
/** Manometro d'ottone, faccia +Z: c centro del dorso, r raggio, ago da 0 a 1 */
function manometro(M, c, r, ago) { ottone(M); M.tornio([[r * .8, -.03], [r, -.01], [r * 1.06, .035], [r * .92, .045]], 12, c, [0, 0, 1]); tinta(M, [.42, .38, .29], .4); const P = (a, q, z) => [c[0] + Math.cos(a) * q, c[1] + Math.sin(a) * q, c[2] + z]; M.poli(Array.from({ length: 12 }, (_, k) => P(k * .5236, r * .95, .028)), [0, 0, 1]); nero(M, .014); for (let k = 0; k < 8; k++) { const a = 3.9 - k * .67, w = r * .035; M.poli([P(a, r * .64, .031), P(a, r * .84, .031)].flatMap((p, i) => [-w, w].map(q => [p[0] - Math.sin(a) * (i ? -q : q), p[1] + Math.cos(a) * (i ? -q : q), p[2]])), [0, 0, 1]); } M.vernice(ROSSO, .1); const a = 3.9 - ago * 4.69; trave(M, P(a, -r * .16, .036), P(a, r * .66, .036), .006, r * .10, [0, 0, 1], false); }
/** Filtro di tela a cono, appeso per il bordo in o: r raggio, h lungo; in punta è nero d'olio */
const filtro = (M, o, r, h, k = 1) => { tela(M); M.griglia((i, j) => { const a = i / 8 * 6.28318, [q, y] = [[1, 0], [.74, -.42], [.12, -1]][j]; return [o[0] + Math.cos(a) * r * q, o[1] + y * h + (j ? 0 : .015 * Math.sin(i * 2.3)), o[2] + Math.sin(a) * r * q]; }, 8, 2, { chiusa: true, colore: (i, j) => V.mix(V.per(TELA, k), [.045, .025, .012], [0, .45, .95][j]) }); };
/** Mezzo fusto aperto, con dentro la benzina rifatta: ambra */
function mezzoFusto(M, o, r = .30, h = .42) { grafite(M, .6); M.tornio([[r, 0], [r * 1.02, h * .5], [r, h], [r * .92, h], [r * .9, h * .3]], 10, o, [0, 1, 0]); M.mat([.26, .115, .022], .10, 0, 0, TIPO.GOMMA); M.poli(Array.from({ length: 10 }, (_, k) => [o[0] + Math.cos(k * .628) * r * .93, o[1] + h * .72, o[2] + Math.sin(k * .628) * r * .93]), [0, 1, 0]); }
/** Telo teso fra quattro punti A = [dietro sx, dietro dx, davanti dx, davanti sx]: si insella, è fatto di teli cuciti di colori diversi, ha qualche strappo ai bordi */
function telo(M, A, n, m, cala, seme, k = 1) {
  const r = caso(seme); foglio(M, (i, j) => { const u = i / n, v = j / m, p = V.mix(V.mix(A[0], A[1], u), V.mix(A[3], A[2], u), v), q = 16 * u * (1 - u) * v * (1 - v), c = V.per(V.add(V.add(A[0], A[1]), V.add(A[2], A[3])), .25), o = .16 * (1 - q) * (u === 0 || u === 1 || v === 0 || v === 1 ? 1 : 0) * (4 * u * (1 - u) + 4 * v * (1 - v)) * .5; return [mix(p[0], c[0], o), p[1] - cala * q + .05 * rum(i * .9 + seme, j * 1.1), mix(p[2], c[2], o)]; }, n, m, { nudo: true, tagli: false, gira: true, buco: (i, j) => i > 0 && i < n && j > 0 && j < m ? (r() < .05 ? -.35 : 1) : .55 + rum(i * 1.9 + seme, j * 2.3), colore: (i, j) => V.per(TELA, k * (.74 + .30 * ((Math.floor(i / 2) * 3 + Math.floor(j / 2) * 5 + seme) % 4) / 3 + .12 * rum(i, j + seme))) });
  ferraccio(M); // cuciture di fil di ferro lungo i bordi
}
// ------------------------------------------------------------------ l'officina: il paranco sotto la pensilina e il telone teso dietro
const PAR = [6.36, 0, -3.48];
/** Sei cilindri in linea di un camion, lungo Z: o centro. Un motore smontato, visto da qualche passo: basamento, testa, coperchio, collettore con i tronconi, volano, ventola, coppa */
function motore(M, o, rot, s) {
  M.con(o, rot, s, () => {
    M.mat([.165, .140, .112], .7, .2, .35, TIPO.OSSO); for (const [z0, z1, w, y0, y1] of [[-.62, .62, .36, -.18, .20], [-.60, .60, .29, .20, .40]]) M.griglia((i, j) => { const q = [[-.5, y0], [-.5, mix(y0, y1, .8)], [-.38, y1], [.38, y1], [.5, mix(y0, y1, .8)], [.5, y0]][i], k = j === 0 || j === 3 ? .94 : 1; return [q[0] * w * k, q[1], [z0, z0 + .03, z1 - .03, z1][j]]; }, 5, 3); for (const g of [1, -1]) M.poli([[-.17, -.18], [.17, -.18], [.17, .16], [.10, .38], [-.10, .38], [-.17, .16]].map(([x, y]) => [x, y, g * .605]), [0, 0, g]);
    M.vernice(ROSSO, .35, .55); trave(M, [0, .455, -.56], [0, .455, .56], .20, .12); M.ferro(.3, [.30, .28, .245], .45); for (let k = 0; k < 3; k++) for (const g of [1, -1]) trave(M, [g * .185, -.10, -.40 + k * .40], [g * .185, .12, -.40 + k * .40], .28, .02, [g, 0, 0], false); for (let k = 0; k < 4; k++) dado(M, [0, .515, -.42 + k * .28], [0, 1, 0], .028, 5); M.mat([.075, .066, .056], .7, 0, 0, TIPO.OSSO); trave(M, [0, -.29, -.5], [0, -.29, .5], .24, .23);
    M.ferro(.75, [.26, .15, .095], .7); for (let k = 0; k < 6; k++) { const z = -.48 + k * .192; M.tubo([[.13, .30, z], [.26, .30, z], [.31, .22, z * .9]], .04, 5, { aperto: true }); } M.tubo([[.31, .22, -.50], [.31, .20, .44], [.33, .02, .60], [.34, -.22, .62]], .062, 6, { aperto: true });
    M.ferro(.35, [.20, .185, .165]); M.tornio([[.10, -.03], [.25, -.03], [.25, .03], [.0004, .04]], 12, [0, -.02, -.64], [0, 0, -1]); M.tornio([[.0004, .05], [.10, .04], [.10, -.02]], 8, [0, .12, .66], [0, 0, 1]); ferraccio(M); for (let k = 0; k < 5; k++) { const a = k * 1.2566, c = Math.cos(a), e = Math.sin(a); trave(M, [c * .05, .12 + e * .05, .72], [c * .27, .12 + e * .27, .74], .11, .012, [e * .5, -c * .5, .8], false); }
    ferraccio(M, 1.2); asta(M, [-.20, .05, -.1], [-.31, .05, -.1], .075, 7); asta(M, [-.17, .30, .30], [-.29, .30, .30], .06, 6);
  });
}
function paranco(M) {
  const [x, , z] = PAR, q = quota(x, z), cima = q + .24, my = 2.30, R = ruota(0, .75 + Math.PI, .07);
  // rotaia di ferro sotto le travi della pensilina, carrello a due ruote, bozzello
  ferraccio(M, 1.1); putrella(M, [x, quota(x, -1.0) + .22, -1.0], [x, quota(x, -4.7) + .22, -4.7], .20, .24); for (const s of [1, -1]) { M.tornio([[.10, -.03], [.115, 0], [.10, .03], [.03, .035]], 9, [x + s * .06, cima - .02, z], [s, 0, 0]); trave(M, [x + s * .13, cima + .06, z], [x + s * .13, cima - .42, z], .20, .025, [s, 0, 0]); } asta(M, [x - .16, cima - .38, z], [x + .16, cima - .38, z], .035, 5);
  M.vernice(ROSSO, .5); M.tornio([[.10, -.11], [.23, -.10], [.24, 0], [.23, .10], [.10, .11]], 12, [x, cima - .55, z], [1, 0, 0]); ferraccio(M, 1.3); M.tornio([[.30, -.02], [.33, 0], [.30, .02], [.22, .02], [.22, -.02]], 12, [x + .18, cima - .55, z], [1, 0, 0]);
  // la catena che porta il peso e quella per tirare, che gira ad anello fin quasi a terra
  ferraccio(M, 1.15); for (const s of [-.07, .07]) catena(M, [x, cima - .62, z + s], [x, my + 1.42, z + s * .7], .042, .25); M.ferro(.45, [.17, .155, .135]); M.tornio([[.05, -.11], [.13, -.08], [.13, .08], [.05, .11]], 8, [x, my + 1.35, z], [1, 0, 0]); gancio(M, [x, my + 1.28, z], .042);
  ferraccio(M, 1.3); catena(M, [x + .18, cima - .60, z - .30], [x + .22, 1.05, z - .34], .032, .38); catena(M, [x + .18, cima - .60, z + .30], [x + .22, 1.05, z - .16], .032, .38); trave(M, [x + .22, 1.04, z - .36], [x + .22, 1.04, z - .14], .05, .05);
  // il motore imbragato
  motore(M, [x, my, z], R, 1.35); ferraccio(M, 1.1); const cg = [x, my + .97, z]; for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) catena(M, cg, V.add([x, my, z], R([a * .20, .30, b * .62])), .030, .15);
  // sotto: due traversine, il mezzo fusto che raccoglie l'olio
  for (const s of [1, -1]) { legno(M, .7); trave(M, [x - .55 + s * .30, .10, z - .75 + s * .1], [x - .40 + s * .30, .10, z + .60 + s * .1], .22, .20); } M.con([x - .38, .20, z - .1], null, 1, () => mezzoFusto(M, [0, 0, 0], .34, .26));
  // ganci e catene che pendono dal bordo: qui si appende tutto
  for (const [a, b, l, g] of [[-4.75, -4.72, 1.9, 1], [-5.55, -4.60, 1.1, 0], [8.9, 2.6, 2.5, 1]]) { const y = quota(a, b) + .55; ferraccio(M, 1.15); catena(M, [a, y, b], [a, y - l, b], .042, .25); if (g) gancio(M, [a, y - l, b], .04); }
  for (const [a, b, l] of [[8.9, 2.6, 2.95]]) { const y = quota(a, b) + .55 - l; pneumatico(M, [a, y - .32, b], V.n([1, .05, .45]), .40, .12, { seg: 10 }); }
}
/** Il telone dell'officina, dal bordo dietro della pensilina a due pali: sotto c'è il banco */
const TENDA = [[1.7, 3.05, -9.35], [6.55, 2.70, -9.05], [6.5, quota(6.5, -4.95) + .10, -5.02], [1.5, quota(1.5, -4.95) + .10, -5.02]], BANCO = [3.95, 0, -7.75], BANG = .12;
function officina(M) {
  telo(M, TENDA, 9, 5, .55, 13, .95); ferraccio(M, 1.1); for (const [p, q] of [[TENDA[0], [.7, -.1, -11.2]], [TENDA[1], [7.2, -.1, -10.9]]]) { asta(M, [p[0], -.9, p[2]], [p[0], p[1] + .16, p[2]], .055, 5); fune(M, [p[0], p[1] + .10, p[2]], q, .06, .025, 2); asta(M, V.add(q, [0, -.4, 0]), V.add(q, [.04, .30, .06]), .04, 4); }
  M.con(BANCO, ruota(0, BANG, 0), 1, () => {
    // banco: una sponda di pickup posata su due fusti; sopra morsa, testata aperta con i pistoni, chiavi; sotto cassette
    const r = caso(17); for (const x of [-.95, .95]) { M.vernice(x > 0 ? ROSSO : GRAFITE, .55, .6); fusto(M, [x, .42, 0], [0, 1, 0], .29, .86, { seme: x + 4 }); } M.vernice([.105, .13, .085], .5, .6); foglio(M, (i, j) => [mix(-1.45, 1.45, i / 6), .90 + (i % 2 ? .025 : 0) + .012 * rum(i, j), mix(-.36, .36, j / 2)], 6, 2, { gira: true, sp: .05 });
    M.ferro(.4, [.17, .155, .135]); M.con([-1.05, .94, .12], ruota(0, .3, 0), 1, () => { trave(M, [0, .05, 0], [0, .16, 0], .16, .18, [0, 0, 1]); for (const z of [-.09, .13]) trave(M, [-.10, .22, z], [.10, .22, z], .06, .15); trave(M, [0, .19, -.18], [0, .19, .22], .07, .07); asta(M, [0, .19, .2], [0, .19, .36], .018, 4); asta(M, [-.13, .19, .34], [.13, .19, .34], .014, 4); });
    ferraccio(M); trave(M, [-.35, 1.0, -.08], [.45, 1.0, -.02], .24, .15); for (let k = 0; k < 4; k++) { M.ferro(.3, [.24, .225, .20]); asta(M, [-.25 + k * .2, 1.06, -.05], [-.25 + k * .2, 1.10, -.05], .06, 7); M.tornio([[.055, 0], [.055, .11], [.0004, .115]], 8, [.72 + (k % 2) * .16, .93, -.14 + (k >> 1) * .22], [0, 1, 0]); }
    for (const [x, z, w] of [[-.25, .05, .5], [.35, -.05, .42]]) { legno(M, .7 + .4 * r()); trave(M, [x - w / 2, .17, z], [x + w / 2, .17, z], .42, .32); nero(M); trave(M, [x - w / 2 + .03, .325, z], [x + w / 2 - .03, .325, z], .36, .02); }
  });
}
// ------------------------------------------------------------------ il bar, dove adesso vive chi distilla
const BAR = [13.6, 0, -9.6], BGIRO = -.45, BX = 4.2, BZ = 2.6;
function bar(M) {
  M.con(BAR, ruota(0, BGIRO, 0), 1, () => {
    const r = caso(63), tetto = z => 3.02 + .075 * z, onda = [[0, 0], [.16, 0], [.21, 1], [.37, 1], [.42, 0]], porta = [-3.38, -2.16], vetr = [-1.45, 2.45];
    // zoccolo di muratura con l'intonaco crepato: gira tutto attorno, si apre sulla porta
    const muro = (a, b, n) => { const d = V.n(V.sub(b, a)), o = [-d[2], 0, d[0]], g = r() * 20; foglio(M, (i, j) => { const p = V.mix(a, b, i / n), [y, s] = [[-1.5, .02], [.0, .03], [.42, .015], [.86, .02], [.93, .0], [.95, -.10]][j]; return [p[0] + o[0] * (s + .03 * rum(i * 1.1 + g, y * 2)), y + (j > 2 ? .03 * rum(i * 1.7 + g, 5) : 0), p[2] + o[2] * (s + .03 * rum(i * 1.1 + g, y * 2))]; }, n, 5, { nudo: true, tagli: false, colore: (i, j, p) => p[1] > .30 + .25 * rum(i * 1.3 + g, 1) ? [.062, .095, .085] : [.23, .19, .15] }); };
    cemento(M); muro([-BX, 0, BZ], [porta[0], 0, BZ], 2); muro([porta[1], 0, BZ], [BX, 0, BZ], 9); muro([BX, 0, BZ], [BX, 0, -BZ], 6); muro([BX, 0, -BZ], [-BX, 0, -BZ], 9); muro([-BX, 0, -BZ], [-BX, 0, BZ], 6);
    // pareti di lamiera grecata sopra lo zoccolo, con porta e vetrina ritagliate, qualche foglio mancante o rattoppato
    const parete = (a, b, buchi, col) => { const d = V.n(V.sub(b, a)), o = [-d[2], 0, d[0]], L = V.l(V.sub(b, a)), n = Math.floor(L / .42) * 4, g = r() * 30; M.vernice(col, .36); grecata(M, n, k => { const u = (Math.floor(k / 4) + (k % 4 + .5) / 4) * .42, z = a[2] + d[2] * u; let t = [[.90, tetto(z) + .04]]; for (const [u0, u1, y0, y1] of buchi) if (u > u0 && u < u1) t = t.flatMap(([p, q]) => [[p, Math.min(q, y0)], [Math.max(p, y1), q]].filter(([p, q]) => q > p + .05)); return t; }, (u, v, h) => { const x = Math.min(u, L), c = h * .045 + .035 * rum(x * .7 + g, v * .8); return [a[0] + d[0] * x + o[0] * c, v, a[2] + d[2] * x + o[2] * c]; }, { onda, nv: 1 }); };
    parete([-BX, 0, BZ], [BX, 0, BZ], [[porta[0] + BX, porta[1] + BX, 0, 2.30], [vetr[0] + BX, vetr[1] + BX, .8, 2.52]], CREMA); parete([BX, 0, BZ], [BX, 0, -BZ], [[1.3, 2.5, 1.35, 2.2]], CREMA); parete([BX, 0, -BZ], [-BX, 0, -BZ], [[1.7, 3.0, 1.2, 2.4], [5.1, 5.6, .5, 1.6]], CREMA); parete([-BX, 0, -BZ], [-BX, 0, BZ], [[3.3, 4.0, 0, 1.45]], CREMA);
    ferraccio(M, 1.1); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) trave(M, [x * BX, .9, z * BZ], [x * BX, tetto(z * BZ), z * BZ], .13, .13, [0, 0, 1], false);
    const toppa = (x, y, w, h, z, col, a = 0) => { M.vernice(col, .55); const c = Math.cos(a), s = Math.sin(a), q = (u, v) => [x + u * c - v * s, y + u * s + v * c, z + .02 * rum(u * 3, v * 3)]; foglio(M, (i, j) => q(mix(-w, w, i / 2), mix(-h, h, j / 2)), 2, 2, { nudo: true }); M.ferro(.5); for (const u of [-.86, .86]) for (const v of [-.84, .84]) dado(M, q(u * w, v * h), [0, 0, 1], .022, 4); }; toppa(-1.80, 1.75, .30, .62, BZ + .075, ACQUA, .05);
    // tetto grecato con lo sbalzo, un foglio sollevato e un buco da cui entra la luce
    M.vernice([.19, .16, .125], .6); grecata(M, 36, k => k > 22 && k < 27 ? [[-BZ - .3, -1.4], [.6, BZ + .5]] : k > 5 && k < 10 ? [[-BZ - .3, 1.9]] : [[-BZ - .3, BZ + .5]], (u, v, h, k) => [-4.5 + u * .25, tetto(v) + .06 + h * .065 + (k > 31 ? .10 * Math.max(0, v - .5) ** 2 : 0), v], { gira: true, nv: 2, sotto: Q => Q.vernice([.16, .12, .09], .6) });
    // vetrina: telaio, montanti, vetri rotti
    const V0 = .93, V1 = 2.55, z = BZ + .02, cas = [vetr[0], -.15, 1.15, vetr[1]]; M.vernice(ACQUA, .5); trave(M, [vetr[0] - .1, V0, z + .05], [vetr[1] + .1, V0, z + .05], .26, .08); trave(M, [vetr[0] - .06, V1, z], [vetr[1] + .06, V1, z], .14, .11); for (const x of cas) trave(M, [x, V0, z], [x, V1, z], .09, .12, [0, 0, 1], false);
    M.mat([.10, .105, .095], .10, 0, 0, TIPO.GOMMA); cas.slice(0, 3).forEach((x0, c) => { const a = x0 + .045, b = cas[c + 1] - .045, S = [[a, V0 + .04], [b, V0 + .04], [b, V1 - .05], [a, V1 - .05]]; if (c === 2) { M.poli([[a, S[0][1], z], [b - .5, S[0][1], z], [b - .22, 1.42, z], [b - .42, 1.85, z], [b - .05, 2.2, z], [b, S[2][1], z], [a, S[2][1], z]], [0, 0, 1]); return; } for (let k = 0; k < 4; k++) { const [p, q] = [S[k], S[(k + 1) % 4]], n = k % 2 ? 3 : 4, m = [(a + b) / 2, 1.75]; for (let i = 0; i < n; i++) { if (r() < .22) continue; const t0 = (i + .1 * r()) / n, t1 = (i + .75 + .25 * r()) / n, l = (.12 + .55 * r() ** 2) * (k === 2 ? 1.2 : .8), A = V.mix([...p, z], [...q, z], t0), B = V.mix([...p, z], [...q, z], t1), C = V.mix(V.mix(A, B, .3 + .4 * r()), [...m, z], l); M.poli([A, B, C], [0, 0, 1]); } } });
    // porta scardinata, aperta in fuori
    M.con([porta[0] + .02, .10, BZ + .06], ruota(.03, -1.95, .06), 1, () => { M.vernice(ACQUA, .48); ritaglio(M, [[0, 0], [1.12, 0], [1.12, 2.12], [0, 2.12]], .05, [0, 0, 0], [1, 0, 0], [0, 1, 0], { buchi: [[[.16, 1.05], [.96, 1.05], [.96, 1.94], [.16, 1.94]]] }); M.vernice(CREMA, .5); trave(M, [.16, .55, .035], [.96, .55, .035], .5, .02, [0, 0, 1]); M.cromo(.5); trave(M, [1.02, .92, .06], [1.02, 1.12, .06], .03, .05, [0, 0, 1]); }); M.vernice(ACQUA, .5); for (const x of porta) trave(M, [x, 0, BZ + .02], [x, 2.34, BZ + .02], .10, .13, [0, 0, 1], false); trave(M, [porta[0] - .05, 2.34, BZ + .02], [porta[1] + .05, 2.34, BZ + .02], .13, .10);
    // dentro: pavimento, fodera di coperte, bancone, scaffali con i barattoli, una lampada a olio appesa: qui ci vive qualcuno
    cemento(M, [.17, .145, .115]); M.griglia((i, j) => [mix(-BX, BX, i / 5), .08, mix(-BZ, BZ, j / 3)], 5, 3, { gira: true }); M.stoffa([.13, .095, .062]); M.griglia((i, j) => [mix(-BX + .06, BX - .06, i / 6), mix(.08, 2.8, j / 2), -BZ + .10], 6, 2); for (const s of [1, -1]) M.griglia((i, j) => [s * (BX - .10), mix(.08, 2.9, j / 2), mix(-BZ, BZ, i / 4)], 4, 2, { gira: s > 0 });
    legno(M); trave(M, [-.9, .98, -.35], [2.5, .98, -.35], .62, .06); M.vernice(ROSSO, .5); trave(M, [-.85, .52, -.10], [2.45, .52, -.10], .05, .88); const [lx, ly, lz] = LUME; ferraccio(M); asta(M, [lx, 2.95, lz], [lx, ly + .30, lz], .02, 3); ottone(M); M.tornio([[.0004, -.12], [.09, -.10], [.10, -.03], [.05, 0]], 8, LUME, [0, 1, 0]); M.tornio([[.14, .30], [.05, .38], [.0004, .39]], 8, LUME, [0, 1, 0]); brace(M, 1); M.tornio([[.025, .02], [.045, .08], [.0004, .20]], 6, LUME, [0, 1, 0]); chiarore(M, LUME, 1.1, .42, false, true); legno(M, .8); for (const x of [-1.9, .2, 2.3]) trave(M, [x, .1, -2.26], [x, 2.35, -2.26], .06, .34, [0, 0, 1], false); for (const y of [.75, 1.32, 1.9]) trave(M, [-1.95, y, -2.26], [2.35, y - (y > 1.5 ? .22 : 0), -2.26], .36, .04);
    for (let k = 0; k < 15; k++) { const y = [.77, 1.34][k % 2], x = -1.75 + (k * .53) % 3.9, h = .16 + .12 * r(), q = .07 + .04 * r(); M.vernice([ROSSO, ACQUA, CREMA, GIALLO][Math.floor(r() * 4)], .45); const e = [0, 1, 2, 3, 4, 5].map(i => [x + Math.cos(i * 1.047) * q, -2.24 + Math.sin(i * 1.047) * q]); for (let i = 0; i < 6; i++) { const [a, b] = [e[i], e[(i + 1) % 6]]; M.poli([[a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + h, b[1]], [a[0], y + h, a[1]]], [a[0] + b[0] - 2 * x, 0, a[1] + b[1] + 4.48]); } M.poli(e.map(([a, b]) => [a, y + h, b]), [0, 1, 0]); }
    // cartellone sul tetto, tenuto da dietro
    M.vernice(CREMA, .42); foglio(M, (i, j) => { const x = mix(-3.95, 3.6, i / 9), [y, d] = [[3.28, 0], [3.36, .03], [4.26, .03], [4.34, 0]][j]; return [x, y + .025 * (x > 1.5 ? (x - 1.5) * -.9 : 0), BZ + .34 + d + .05 * rum(i * .9, j * .8 + 3)]; }, 9, 3, { sp: .03, retro: Q => Q.ferro(.9, [.13, .09, .065]), buco: (i, j, p) => Math.hypot(p[0] - 3.7, p[1] - 4.4) - .55, colore: (i, j) => j === 0 || j === 3 || i === 0 ? ACQUA : CREMA }); grafite(M, .2); scritta(M, 'BAR', [.9, 3.80, BZ + .44], [1, 0, 0], [0, 1, 0], .74, { sp: .07, aria: 2.4, retro: false, ogni: k => k === 2 ? { storta: -.16, giu: .35 } : {} }); M.ferro(.75, [.15, .11, .085]); for (const x of [-3.6, -1.2, 1.2, 3.1]) { asta(M, [x, 4.15, BZ + .28], [x, tetto(1) + .1, 1.0], .035); asta(M, [x, 3.0, BZ + .28], [x, 4.2, BZ + .28], .04); }
    // il distributore di bibite è morto: gli hanno aperto la pancia e fa da armadio
    armadio(M, [3.12, .06, BZ + .56]);
    // tendone a strisce: costole di tubo e tela strappata
    M.ferro(.6, [.20, .16, .125]); const ten = (x, t) => [x, 2.86 - .10 * t - .62 * t * t, BZ + .08 + 1.45 * t]; for (const x of [-1.75, .15, 1.95, 3.80]) M.tubo([0, .5, 1].map(t => ten(x, t)), .032, 4, { aperto: true }); asta(M, ten(-1.8, 1), ten(3.85, 1), .032); for (let k = 0; k < 13; k++) { if (k === 4 || k === 9) continue; const x0 = -1.75 + k * .427, corta = k === 3 || k === 10 ? .55 : 1; M.stoffa(k % 2 ? [.23, .185, .125] : [.125, .048, .032]); M.griglia((i, j) => { const x = x0 + i * .427, t = Math.min(1, j / 4 * 1.0) * corta, p = ten(x, t), c = Math.sin((x + 1.75) / 1.87 * Math.PI) ** 2 * .10 * Math.sin(t * 3.1); return j === 5 ? [x, p[1] - .22 - .10 * r(), p[2] + .03] : [x, p[1] - c + .03, p[2]]; }, 1, corta < 1 ? 4 : 5, { gira: true }); }
    cumulo(M, [BX + .05, 0, BZ - .2], [BX + .05, 0, -BZ - .3], [1, 0, 0], .85, 2.1, 3); cumulo(M, [BX + .4, 0, -BZ - .05], [-1.2, 0, -BZ - .05], [0, 0, -1], .62, 1.6, 7); cumulo(M, [-.9, 0, BZ + .05], [BX + .2, 0, BZ + .05], [0, 0, 1], .26, .9, 5);
    // sul tetto e di fianco: bidone dell'acqua, canna della stufa, bombole
    M.vernice([.10, .10, .095], .5); bidone(M, [2.9, 3.62, -1.3], [1, .04, .1], .42, 1.25, { base: true, seme: 3 }); M.ferro(.7, [.15, .11, .085]); for (const x of [2.5, 3.3]) { trave(M, [x, 3.15, -1.75], [x, 3.15, -.85], .07, .10); } M.vernice([.09, .075, .062], .6, .7); M.tubo([[-3.2, 2.7, -1.7], [-3.2, 4.1, -1.7], [-3.14, 5.0, -1.72]], .13, 7, { aperto: true }); M.tornio([[.24, 5.10], [.18, 5.14], [.0004, 5.30]], 7, [-3.13, 0, -1.72], [0, 1, 0]); for (const q of [-.12, .12]) asta(M, [-3.14 + q, 4.95, -1.72], [-3.13 + q, 5.14, -1.72], .02, 3); for (const [z, c] of [[-.1, ROSSO], [.32, [.07, .068, .062]]]) { M.vernice(c, .5); M.tornio([[.15, -.1], [.15, 1.12], [.12, 1.24], [.05, 1.30], [.05, 1.40], [.0004, 1.42]], 9, [-BX - .24, 0, z], [0, 1, 0]); }
  });
}
/** La lampada a olio sopra il bancone, nel riferimento del bar */
const LUME = [.5, 2.05, -.6];
/** Il distributore automatico, morto da quarant'anni: tolto il vetro e aperto lo sportello, sui ripiani ci stanno le latte dei filtri, l'imbuto, il pane secco. o: angolo a terra al centro */
function armadio(M, o) {
  M.con(o, ruota(0, -.04, .02), 1, () => {
    const W = .52, H = 1.92, D = .40, r = caso(24); M.vernice(ROSSO, .55, .62); const faccia = (q, v) => piana(M, q, v); faccia([[-W, 0, -D], [-W, H, -D], [-W, H, D], [-W, 0, D]], [-1, 0, 0]); faccia([[W, 0, -D], [W, H, -D], [W, H, D], [W, 0, D]], [1, 0, 0]); faccia([[-W, H, -D], [W, H, -D], [W, H, D], [-W, H, D]], [0, 1, 0]); for (const x of [-W + .035, W - .035]) trave(M, [x, 0, D], [x, H, D], .07, .05, [0, 0, 1], false); trave(M, [0, 0, D], [0, .20, D], W * 2 - .14, .05, [0, 0, 1], false); trave(M, [0, H - .22, D], [0, H, D], W * 2 - .14, .05, [0, 0, 1], false);
    nero(M, .03); faccia([[-W, 0, -D + .03], [W, 0, -D + .03], [W, H, -D + .03], [-W, H, -D + .03]], [0, 0, 1]); for (const s of [1, -1]) faccia([[s * (W - .01), 0, -D], [s * (W - .01), 0, D], [s * (W - .01), H, D], [s * (W - .01), H, -D]], [-s, 0, 0]);
    for (const y of [.24, .68, 1.10, 1.48]) { legno(M, .7 + .4 * r()); trave(M, [-W + .02, y, 0], [W - .02, y, 0], D * 1.8, .035); for (let k = 0; k < 4; k++) { const x = -.36 + k * .24 + .05 * r(), h = .16 + .14 * r(); M.vernice([CREMA, ROSSO, GRAFITE, ACQUA][Math.floor(r() * 4)], .55, .6); M.tornio([[.085, 0], [.085, h], [.0004, h + .005]], 7, [x, y + .02, .16], [0, 1, 0]); } }
    // lo sportello aperto a sinistra, con quello che resta della cornice e una fila di chiodi per gli attrezzi
    M.con([-W, .03, D + .03], ruota(0, -1.95, .02), 1, () => { M.vernice(ROSSO, .55, .62); ritaglio(M, [[0, 0], [1.0, 0], [1.0, 1.86], [0, 1.86]], .06, [0, 0, 0], [1, 0, 0], [0, 1, 0], { buchi: [[[.14, .85], [.70, .85], [.70, 1.68], [.14, 1.68]]] }); M.vernice(CREMA, .6); trave(M, [.14, .45, .035], [.86, .45, .035], .02, .46, [0, 1, 0]); ferraccio(M); for (const x of [.28, .42, .56]) asta(M, [x, .85, 0], [x, 1.68, 0], .018, 4); });
  });
}
// ------------------------------------------------------------------ il deposito dell'azienda dell'autostrada
// riferimento: il muro lungo x a z = -2.9, davanti (+z) il piazzale. A sinistra la tettoia del sale, a destra il posto delle lame
const DEP = [-17.6, 0, -14.4], DGIRO = .70, ARANCIO = [.215, .085, .032];
function deposito(M) {
  M.con(DEP, ruota(0, DGIRO, 0), 1, () => {
    const r = caso(66), zm = -2.9, muro = (a, b, h, n, m, g) => { const d = V.n(V.sub(b, a)), o = [-d[2], 0, d[0]]; foglio(M, (i, j) => { const p = V.mix(a, b, i / n), y = mix(-1.5, h(i / n), j ? .35 + .65 * (j - 1) / (m - 1) : 0), k = .16 + .035 * rum(i * 1.3 + g, y * 1.1); return [p[0] + o[0] * k, y, p[2] + o[2] * k]; }, n, m, { sp: .32, colore: (i, j, p) => V.mix([.215, .165, .115], [.29, .25, .195], lim((p[1] - .25) / 1.6 + .5 * rum(i * .9 + g, p[1] * 1.7), 0, 1)) }); };
    // muri di cemento che tengono il sale; quello lungo continua oltre la tettoia
    cemento(M); muro([-4.35, 0, zm], [9.0, 0, zm], t => 2.75 + .10 * rum(t * 19, 3) - (t > .93 ? .7 : 0), 13, 4, 1); muro([-4.2, 0, 2.3], [-4.2, 0, zm], () => 1.75 + .1 * rum(4, 1), 5, 3, 4); muro([3.75, 0, zm], [3.75, 0, .9], t => 1.75 - .5 * t, 3, 3, 7);
    // il mucchio: grigio, duro in superficie, scavato a palate sul davanti
    mucchio(M, [-.35, 0, -.95], 3.5, 2.35, 2.25, 5, { col: SALE, grana: -.55, rame: -3, n: 13, m: 4, piatto: .12 }); mucchio(M, [1.6, 0, 1.75], 1.5, 1.0, .55, 8, { col: V.per(SALE, .94), grana: -.55, rame: -3, n: 9, m: 2 });
    legno(M); asta(M, [.55, 1.25, 1.05], [1.05, 2.35, 1.75], .026, 4); M.ferro(.5, [.24, .22, .20]); M.poli([[.42, 1.30, .92], [.68, 1.25, 1.02], [.60, .98, .92], [.40, 1.02, .84]], [.3, .5, 1]);
    // striscia di sale caduta dal cassone, dal mucchio fin quasi al mezzo: nel riferimento del deposito il mezzo sta in STRISCIA[1]
    M.mat([.26, .225, .18], .95, 0, 0, TIPO.OSSO); for (let k = 0; k < 11; k++) { const t = (k + .3 + .5 * r()) / 11, p = V.mix(STRISCIA[0], STRISCIA[1], t), q = (.17 + .22 * r()) * (1.1 - .6 * t), h = .045 + .05 * r(), n = 6, g = r() * 6, P = Array.from({ length: n }, (_, i) => { const a = i / n * 6.28318, e = q * (.85 + .3 * r()); return [p[0] + Math.cos(a) * e * 1.4 + .25 * Math.sin(g), -.01, p[2] + Math.sin(a) * e]; }), c = [p[0] + .25 * Math.sin(g), h, p[2]]; for (let i = 0; i < n; i++) piana(M, [P[i], P[(i + 1) % n], c], [0, 1, 0]); }
    // tettoia: pali d'acciaio, arcarecci, lamiera grecata con un foglio che manca, il frontalino dell'azienda
    M.ferro(.62, [.19, .15, .12]); const yt = z => mix(3.75, 4.75, (z + 3.3) / 6.4); for (const x of [-4.2, -.3, 3.75]) { if (x !== -.3) putrella(M, [x, -1.5, 2.75], [x, yt(2.75), 2.75], .16, .18, [0, 0, 1]); trave(M, [x, 2.6, zm], [x, yt(zm), zm], .14, .14, [0, 0, 1], false); trave(M, [x, yt(-3.2) + .06, -3.2], [x, yt(3.0) + .06, 3.0], .10, .18, [0, 1, 0]); } for (const z of [-3.0, -.2, 2.75]) trave(M, [-4.5, yt(z) + .19, z], [4.1, yt(z) + .19, z], .08, .10); asta(M, [-4.2, 3.0, 2.75], [-2.9, yt(2.75), 2.75], .05); asta(M, [3.75, 3.2, 2.75], [2.6, yt(2.75), 2.75], .05);
    M.vernice([.20, .17, .135], .62); grecata(M, 36, k => k > 12 && k < 17 ? [[-3.3, -.4]] : k > 27 && k < 32 ? [[-1.2, 3.1]] : [[-3.3, 3.1]], (u, v, h, k) => [-4.6 + u * .245, yt(v) + .25 + h * .06 + (k > 31 ? .06 * Math.max(0, v) ** 2 : 0), v], { gira: true, nv: 2, sotto: Q => Q.vernice([.17, .13, .10], .6) });
    M.vernice(ARANCIO, .46); foglio(M, (i, j) => [mix(-4.62, 4.2, i / 9), yt(3.1) - .24 + j * .62 + .02 * rum(i, j), 3.14 + .05 * rum(i * .8, j + 3)], 9, 1, { sp: .03, buco: (i, j, p) => Math.hypot(p[0] - 3.9, (p[1] - 5.0) * .8) - .55 }); M.vernice(CREMA, .30); grafite(M, .4); scritta(M, 'SALE', [-1.9, yt(3.1) + .07, 3.215], [1, 0, 0], [0, 1, 0], .44, { aria: 1.6, sp: .006, retro: false });
    // il posto delle lame: della numero 1 resta la sagoma pulita sul muro, con i due ganci vuoti; la numero 2 è qui sotto, con una costola rotta e l'angolo piegato
    const zp = zm + .21, X = 6.75; cemento(M, [.42, .375, .30]); for (const [a, b, y0, y1] of [[-1.60, -1.0, 1.20, 2.16], [-1.0, 1.0, 1.26, 2.12], [1.0, 1.60, 1.20, 2.16]]) M.griglia((i, j) => [X + mix(a, b, i / 2), mix(y0, y1, j) + .02 * rum(i * 2 + a, j), zp + .02], 2, 1); M.vernice([.09, .075, .06], .3); for (const x of [-.9, .9]) { M.ferro(.45, [.26, .22, .18]); M.tubo([[X + x, 1.72, zp - .08], [X + x, 1.68, zp + .26], [X + x, 1.86, zp + .32]], .035, 5); trave(M, [X + x, 1.55, zp + .03], [X + x, 1.90, zp + .03], .14, .03, [0, 0, 1]); }
    cemento(M, [.06, .052, .045]); for (const [n, y] of [[1, 1.72], [2, .62]]) for (let k = 0; k < n; k++) M.poli([[-.035, -.22], [.035, -.22], [.045, .22], [-.02, .22]].map(([a, b]) => [X - 1.98 + k * .15 + a, y + b, zp + .04]), [0, 0, 1]);
    legno(M); for (const x of [-1.0, .95]) trave(M, [X + .15 + x, .07, zm + .35], [X + .15 + x, .07, zm + 1.45], .22, .15);
    const t0 = M.tr, piegata = p => { const k = Math.max(0, p[0] - .62); return [p[0] - .30 * k, p[1] + .10 * k, p[2] + 1.05 * k * k]; }; M.con([X + .12, .15, zm + 1.02], ruota(-.24, .05, 0), 1, () => { const t = M.tr; M.tr = { p: p => t.p(piegata(p)), n: n => t.n(n) }; bruciato(M, () => lamaNeve(M, 2.75, { det: .5, attacco: false, bandiere: false, strisce: 'rosse', col: ARANCIO, consumo: .8, seme: 9 }), .3, .85); M.tr = t; }); M.tr = t0;
    M.vernice(ARANCIO, .55); trave(M, [X + 1.62, .07, zm + 1.75], [X + 2.25, .12, zm + 2.05], .05, .16, [0, 1, 0]); trave(M, [X + 1.18, .95, zm + .80], [X + 1.52, .30, zm + 1.32], .05, .14, [1, 0, 0]);
    // il cavalletto dello spargisale, vuoto anche lui
    M.vernice(GIALLO, .5); for (const x of [4.75, 5.95]) { for (const z of [.25, 1.45]) asta(M, [x, -.05, z], [x, 1.02, z], .036, 4); asta(M, [x, 1.0, .20], [x, 1.0, 1.50], .036, 4); asta(M, [x, .3, .25], [x, .3, 1.45], .028, 4); } asta(M, [4.75, .3, .25], [5.95, .3, .25], .028, 4); asta(M, [4.75, 1.0, .25], [5.95, 1.0, .25], .036, 4); mucchio(M, [5.35, 0, .85], .75, .62, .24, 11, { col: SALE, grana: -.55, rame: -3, n: 7, m: 2 });
    // coni impilati, sacchi di sale su un bancale, i cartelli tirati via dall'autostrada: qui sono lamiera buona, già tagliata
    pilaConi(M, [2.85, 0, 3.55], 4); pilaConi(M, [3.40, 0, 3.80], 2); M.con([4.35, .19, 3.35], ruota(0, 2.2, 1.38), 1, () => bruciato(M, () => cono(M, { det: .5, seme: 5 })));
    legno(M); for (const z of [3.0, 3.35, 3.7]) trave(M, [-3.35, .05, z], [-2.15, .05, z], .12, .10); for (const x of [-3.2, -2.75, -2.3]) trave(M, [x, .125, 2.9], [x, .125, 3.8], .20, .03); for (const [x, y, z, g, c] of [[-3.02, .14, 3.12, .05, 0], [-2.45, .14, 3.10, -.08, 1], [-3.0, .14, 3.56, .1, 1], [-2.42, .14, 3.55, 0, 0], [-2.92, .31, 3.30, 1.5, 0], [-2.40, .31, 3.34, 1.62, 1], [-1.75, .01, 3.55, .9, 1]]) sacco(M, [x, y, z], g, c);
    cartelli(M);
  });
}
/** Dal mucchio di sale al mezzo sotto la pensilina, nel riferimento del deposito */
const STRISCIA = (() => { const R = ruota(0, -DGIRO, 0), q = R(V.sub([-3.0, 0, -4.2], DEP)); return [[2.1, 0, 3.0], [q[0], 0, q[2]]]; })();
/** Coni infilati uno nell'altro: si vedono solo le basi e gli orli, tranne l'ultimo */
function pilaConi(M, o, n) { for (let k = 0; k < n - 1; k++) M.con(V.add(o, [.012 * Math.sin(k * 2.3), k * .085, .012 * Math.cos(k * 1.7)]), ruota(0, k * .4, 0), 1, () => { tinta(M, V.per([.26, .085, .030], .8 + .25 * (k % 2)), .8); trave(M, [-.19, .02, 0], [.19, .02, 0], .38, .035); M.tornio([[.135, .035], [.118, .125]], 8, [0, 0, 0], [0, 1, 0]); }); M.con(V.add(o, [0, (n - 1) * .085, 0]), ruota(.02, .5, .03), 1, () => bruciato(M, () => cono(M, { det: .5, seme: 2 }))); }
/** Sacco di sale da 25 chili, coricato: o centro della base, g girato di quanto */
function sacco(M, o, g, k) { M.con(o, ruota(0, g, 0), 1, () => { const c0 = k ? [.25, .225, .18] : [.31, .285, .235]; M.mat(c0, .8, 0, 0, TIPO.GOMMA); M.griglia((i, j) => { const a = i / 8 * 6.28318, t = j / 4 * 2 - 1, q = Math.sqrt(1 - Math.min(1, Math.abs(t)) ** 5), c = Math.cos(a), s = Math.sin(a); return [t * .30, .085 + Math.sign(s) * Math.abs(s) ** .7 * .085 * (.25 + .75 * q), Math.sign(c) * Math.abs(c) ** .7 * .20 * (.86 + .14 * q)]; }, 8, 4, { chiusa: true, gira: true, colore: (i, j) => j === 2 ? [.07, .09, .10] : c0 }); }); }
/** I cartelli: tre in piedi contro una rastrelliera di tubi accanto alla tettoia, gli altri in un mucchio alto un ginocchio lì davanti */
function cartelli(M) {
  ferraccio(M, 1.1); for (const x of [-6.75, -4.65]) { asta(M, [x, -.5, 2.55], [x, 1.0, 2.55], .045, 5); asta(M, [x, .95, 2.55], [x, -.1, 1.75], .035); } asta(M, [-6.9, .92, 2.55], [-4.5, .95, 2.55], .045, 5);
  const S = [['curva', .62, [-6.25, .60, 2.82], [-.26, .06, .10]], ['stop', .50, [-5.05, .50, 2.80], [-.24, -.05, .22]], ['pericolo', .56, [-5.62, .52, 2.98], [-.30, .02, -.16]], ['freccia', .62, [-5.95, .08, 3.60], [-1.50, .4, 0]], ['divieto', .42, [-5.35, .17, 3.52], [-1.38, 1.2, 0]], ['rombo', .46, [-5.75, .26, 3.66], [-1.32, 2.2, .1]], ['obbligo', .40, [-5.05, .12, 3.85], [-1.45, .9, 0]]];
  S.forEach(([t, r, o, g], k) => M.con(o, ruota(...g), 1, () => bruciato(M, () => segnale(M, t, r, { det: .4, seme: k + 3, storto: .8, rug: .5 }), .50, .70, .20)));
}
// ------------------------------------------------------------------ serbatoi, gomme, fusti
function serbatoi(M) {
  // il grande, coricato sulle selle di cemento, sfondato da un lato
  const c = [-2.6, 1.95, -16.6], a = .16, R = 1.32, L = 3.5, X = [Math.cos(a), 0, Math.sin(a)], Z = [-Math.sin(a), 0, Math.cos(a)], P = (u, q, t) => V.add(V.add(V.add(c, X, u), [0, Math.cos(t) * q, 0]), Z, Math.sin(t) * q), S = [[-1, 0], [-1, .5], [-1, .8], [-.985, .95], [-.96, 1], [-.48, 1], [-.47, 1.018], [-.44, 1.018], [-.43, 1], [.05, 1], [.06, 1.018], [.09, 1.018], [.10, 1], [.55, 1], [.56, 1.018], [.59, 1.018], [.60, 1], [.96, 1], [.985, .95], [1, .8], [1, .5], [1, 0]];
  M.vernice([.235, .20, .150], .52); foglio(M, (i, j) => { const t = i / 18 * 6.28318, [u, q] = S[j], g = .42 * Math.sqrt(Math.max(0, 1 - (q / .88) ** 2)), am = .22 * Math.exp(-(((u - .3) / .22) ** 2 + ((t - 1.15) / .5) ** 2)); return P(Math.sign(u) * (Math.abs(u) * L + g), R * q * (1 - am) * (1 + .012 * rum(t * 2, u * 4)), t); }, 18, 21, { chiusa: true, nudo: true, sp: .05, buco: (i, j, p) => Math.hypot((S[j][0] + .22) * 3.4, (i / 18 * 6.28318 - 1.75) * .95) - .52 + .25 * rum(i * 1.7, j * 1.1), colore: (i, j) => j > 9 && j < 13 ? ROSSO : j > 5 && j < 8 ? ROSSO : [.235, .20, .150] });
  cemento(M); for (const u of [-2.2, 2.1]) { const n = 7, q = []; for (let k = 0; k <= n; k++) { const t = mix(2.1, 4.18, k / n); q.push([Math.sin(t) * (R + .02), 1.95 + Math.cos(t) * (R + .02)]); } ritaglio(M, [[-1.5, -.8], [1.5, -.8], [1.35, .95], ...q.map(([x, y]) => [x, y]), [-1.35, .95]], .42, V.add([c[0], 0, c[2]], X, u), Z, [0, 1, 0]); }
  M.ferro(.6, [.20, .16, .13]); for (const s of [-.2, .2]) asta(M, V.add(P(2.9 + s, R + .05, 1.45), [0, 0, 0]), V.add(P(2.9 + s, R + .55, 2.35), [0, -1.2, 0]), .035); for (let k = 0; k < 6; k++) { const t = k / 6, p = V.mix(P(2.7, R + .05, 1.45), V.add(P(2.7, R + .55, 2.35), [0, -1.2, 0]), t), q = V.mix(P(3.1, R + .05, 1.45), V.add(P(3.1, R + .55, 2.35), [0, -1.2, 0]), t); asta(M, p, q, .03); } M.tornio([[.33, -.1], [.33, .14], [.40, .15], [.40, .22], [.0004, .24]], 11, P(-1.0, R, 0), [0, 1, 0]); M.tubo(morbida([P(3.1, R * .9, 3.0), P(3.5, R * 1.2, 3.0), [1.9, .42, -14.7], [2.3, .30, -14.1], [2.5, -.4, -13.8]], 3), .06, 6, { aperto: true });
  // il piccolo, alto sulle gambe: era l'acqua salata da spruzzare sulla strada, adesso è l'acqua da bere. Il livello lo dice un galleggiante: dentro sale lui, fuori scende il peso
  const o = [-7.6, 0, -14.6], G = (s, t, y) => [o[0] + s * mix(.95, .62, y / 3.3), y, o[2] + t * mix(.95, .62, y / 3.3)]; M.ferro(.7, [.17, .12, .09]); for (const s of [1, -1]) for (const t of [1, -1]) { trave(M, G(s, t, -1.2), G(s, t, 3.3), .11, .11, [s, 0, t], false); } for (const y of [1.1, 2.2, 3.28]) for (const s of [1, -1]) { trave(M, G(-1, s, y), G(1, s, y), .06, .10, [0, 1, 0], false); trave(M, G(s, -1, y), G(s, 1, y), .06, .10, [0, 1, 0], false); } for (const [y0, y1] of [[.05, 1.1], [1.1, 2.2], [2.2, 3.28]]) for (const s of [1, -1]) { asta(M, G(-1, s, y0), G(1, s, y1), .03); if (y0 < 2) asta(M, G(s, 1, y0), G(s, -1, y1), .03); }
  M.vernice(ACQUA, .50); const T = [[.0, 3.36], [.86, 3.36], [.90, 3.40], [.90, 4.0], [.915, 4.02], [.915, 4.08], [.90, 4.10], [.90, 4.75], [.80, 4.90], [.30, 5.06], [.0, 5.08]]; M.griglia((i, j) => { const t = i / 14 * 6.28318, [q, y] = T[j], k = q * (1 - .10 * Math.max(0, rum(t * 1.3, y * 1.2))); return [o[0] + Math.cos(t) * k, y, o[2] + Math.sin(t) * k]; }, 14, 10, { chiusa: true, gira: true, colore: (i, j) => j > 3 && j < 7 ? CREMA : ACQUA }); M.gomma(.03); M.tubo(morbida([[o[0] + .3, 3.4, o[2] + .4], [o[0] + .45, 2.5, o[2] + .95], [o[0] + .4, 1.2, o[2] + 1.05], [o[0] + .9, .05, o[2] + 1.5], [o[0] + 1.8, .04, o[2] + 1.6]], 3), .045, 5, { aperto: true });
  legno(M, .9); trave(M, [o[0] + .33, 3.45, o[2] + .90], [o[0] + .33, 5.25, o[2] + .90], .20, .035, [.35, 0, .94]); nero(M); for (let k = 0; k < 6; k++) trave(M, [o[0] + .27, 3.62 + k * .28, o[2] + .945], [o[0] + (k % 2 ? .34 : .40), 3.62 + k * .28, o[2] + .92], .02, .035, [0, 1, 0], false); ferraccio(M, 1.3); M.tubo([[o[0] + .1, 5.0, o[2] + .3], [o[0] + .30, 5.28, o[2] + .85], [o[0] + .36, 5.22, o[2] + 1.0], [o[0] + .36, 4.2, o[2] + 1.0]], .018, 4, { aperto: true }); M.tornio([[.0004, -.14], [.07, -.13], [.07, .10], [.0004, .12]], 7, [o[0] + .36, 4.1, o[2] + 1.0], [0, 1, 0]);
}
/** Le poche gomme rimaste: qui valgono più della benzina, per questo stanno contate e legate */
function gomme(M) {
  const r = caso(91), pila = (x, z, n, k) => { for (let i = 0; i < n; i++) pneumatico(M, [x + (r() - .5) * .16, .125 + i * .245, z + (r() - .5) * .16], V.n([(r() - .5) * .07, 1, (r() - .5) * .07]), k * (.93 + .12 * r()), .125, { seg: 11, nero: .028 + .03 * r(), coperto: i < n - 1 }); };
  pila(7.45, -7.45, 4, .43); pila(-7.0, -8.2, 2, .55); pneumatico(M, [7.85, .44, -6.70], V.n([.25, .28, 1]), .44, .13, { seg: 11 }); ferraccio(M, 1.3); catena(M, [7.02, .03, -7.35], [7.45, 1.12, -7.40], .03, .16); catena(M, [7.45, 1.12, -7.40], [7.90, .03, -7.30], .03, .16);
}
/** I bidoni accesi: due davanti alla pensilina, uno all'ingresso. x, z, quanto scende lì il terreno */
const BIDONI = [[6.1, 7.4, .05], [-6.1, 7.4, .24], [-5.8, 24.6, .55]];
function fusti(M) {
  const f = (p, col, op = {}, asse = [0, 1, 0]) => { M.vernice(col, op.rug ?? .5, .6); fusto(M, p, asse, .29, .88, { base: asse[1] < .9, ...op }); };
  BIDONI.forEach(([x, z, giu], q) => M.con([x, -giu, z], ruota(0, q * 1.3, 0), 1, () => {
    // fusto tagliato a feritoie: dentro si vede la brace, la lamiera sopra è bruciata fino al nero
    M.vernice([GRAFITE, ROSSO, GRAFITE][q], .85, .75); const h = .88, n = 10, P = (a, y, k = 1) => [Math.cos(a) * .30 * k, y, Math.sin(a) * .30 * k], pr = [-.25, .10, .30, .33, .56, .60, .86, .88]; M.griglia((i, j) => P(i / n * 6.28318, pr[j], j === 3 || j === 5 ? 1.04 : 1), n, 7, { chiusa: true, gira: true, colore: (i, j) => j > 4 ? [.018, .015, .013] : [GRAFITE, ROSSO, GRAFITE][q] });
    M.griglia((i, j) => { const k = [.10, .55][j]; rischiara(M, [1, .20, .025], k * .45); return P(i / n * 6.28318, [h, .52][j], .96); }, n, 1, { chiusa: true }); const rb = caso(q + 3); brace(M, .34); M.griglia((i, j) => { const a = i / 8 * 6.28318, k = [.285, .17, .001][j]; return [Math.cos(a) * k, [.52, .60, .66][j] + .05 * rb(), Math.sin(a) * k]; }, 8, 2, { chiusa: true, gira: true, colore: (i, j) => rb() > .5 ? [.16, .022, .006] : [1, .16, .015] });
    for (let k = 0; k < 5; k++) { const a = k * 1.2566 + .3; brace(M, .30); M.poli([[-.13, .13], [.13, .13], [.13, .27], [-.13, .27]].map(([u, y]) => P(a + u, y, 1.012)), [Math.cos(a), 0, Math.sin(a)]); } legno(M, .22); for (const [a, b] of [[.4, 1.0], [2.6, .8], [4.5, 1.1]]) trave(M, [0, .56, 0], [Math.cos(a) * .32, .56 + b * .55, Math.sin(a) * .32], .07, .06);
    chiarore(M, [0, 1.05, 0], .85, .5, false, true); chiarore(M, [0, 1.35, 0], 1.45, 1.1, true, true); mezzaCatasta(M, q);
  }));
  // i vuoti che aspettano, in fila lungo la pensilina e dietro
  f([-6.95, .42, -5.0], GIALLO); f([-7.62, .42, -5.15], GRAFITE); f([-8.3, .42, -5.05], ROSSO); f([-7.7, .28, -5.95], GRAFITE, { base: true }, V.n([1, .02, .25])); f([10.1, .44, -5.35], GRAFITE); f([10.75, .44, -4.95], ROSSO);
}
/** Quattro pezzi di traversina spaccati, accanto al fuoco */
function mezzaCatasta(M, q) { const r = caso(q + 70); for (let k = 0; k < 4; k++) { legno(M, .45 + .5 * r()); const y = .06 + (k > 2 ? .12 : 0), z = .55 + (k > 2 ? .10 : k * .14); trave(M, [-.38 + .1 * r(), y, z], [.36 + .1 * r(), y, z + .06 * r()], .12, .11); } }

// ------------------------------------------------------------------ l'ingresso
/** Segnalimite e coni del deposito dicono da dove si entra. Ogni voce: x, z, quanto scende lì il terreno, girato, che cos'è */
const VARCO = [[5.4, 14.2, .24, -.1, 's'], [5.2, 21.0, .27, 0, 's'], [-5.4, 13.8, .43, -.2, 's'], [-5.8, 17.3, .50, 0, 's'], [-5.3, 20.8, .54, 1.2, 'c']], TOTEM = [7.3, -.25, 23.4];
function ingresso(M) {
  VARCO.forEach(([x, z, giu, g, che], k) => M.con([x, -giu, z], ruota(0, g, 0), 1, () => bruciato(M, () => che === 's' ? segnalimite(M, { seme: k + 1, storto: k === 1 ? .30 : k === 3 ? -.22 : .08 }) : cono(M, { det: .5, seme: k, schiaccia: .9 }), .45, .60)));
  // il palo dell'ingresso: una rotaia piantata nella sabbia con quello che si trova qui, detto con i cartelli e con le cose appese
  M.con(TOTEM, ruota(0, .18, .03), 1, () => {
    ferraccio(M, 1.1); putrella(M, [0, -1.2, 0], [0, 4.5, 0], .16, .18, [0, 0, 1]); asta(M, [-1.05, 4.05, .02], [1.15, 4.15, .02], .05, 5); asta(M, [.75, 4.1, 0], [0, 3.35, 0], .035); asta(M, [-.75, 4.05, 0], [0, 3.35, 0], .035); for (const [t, r, y, g] of [['precedenza', .50, 3.45, .08], ['freccia', .62, 2.45, 3.12]]) M.con([0, y, .14], ruota(-.04, 0, g), 1, () => bruciato(M, () => segnale(M, t, r, { det: .4, seme: 5, storto: .5, rug: .4 }), .5, .7, .18));
    ferraccio(M, 1.2); catena(M, [.98, 4.1, .02], [.98, 3.35, .02], .03, .16); catena(M, [-.92, 4.0, .02], [-.92, 3.45, .02], .03, .16); tanica(M, [.98, 2.84, .02], .5, ROSSO); fusto(M, [-.92, 3.12, .02], [0, 1, 0], .19, .50, { nervi: false, base: true });
    cemento(M); foglio(M, (i, j) => { const a = (i + .5) / 6 * 6.28318, k = [1.02, 1, .0][j]; return [Math.cos(a) * .55 * k, [-.6, .30, .36][j] + .05 * rum(i * 2.3, j), Math.sin(a) * .55 * k]; }, 6, 2, { chiusa: true, gira: true, nudo: true, tagli: false });
  });
}
function rattoppi(M) {
  // castello di traversine con il puntone che regge l'ala ceduta
  const r = caso(29), c = [-8.75, -2.75]; for (let k = 0; k < 7; k++) for (const s of [1, -1]) { legno(M, .65 + .6 * r()); const y = .03 + k * .235, a = (r() - .5) * .10, d = k % 2 ? [Math.cos(a), 0, Math.sin(a)] : [-Math.sin(a), 0, Math.cos(a)], o = [c[0] + (k % 2 ? 0 : s * .42), y, c[1] + (k % 2 ? s * .42 : 0)], l = .72 + .16 * r(); trave(M, V.add(o, d, -l), V.add(o, d, l), .24, .225); }
  M.ferro(.75, [.16, .11, .08]); putrella(M, [c[0], 1.57, c[1]], [c[0] + .08, quota(...c) + .3, c[1]], .22, .24, [0, 0, 1]); trave(M, [c[0] - .5, 1.57, c[1]], [c[0] + .5, 1.57, c[1]], .5, .06); trave(M, [c[0] + .08, quota(...c) + .10, c[1] - .7], [c[0] + .08, quota(...c) + .04, c[1] + .7], .3, .08);
}
/** Lastre di cemento del piazzale: spaccate, storte, macchiate d'olio, qualcuna sparita sotto la sabbia. Sono alte tre dita: ci si passa sopra. */
function piazzale(M) {
  const r = caso(55), O = [[.5, 1.4, 1.7], [-.6, -2.0, 1.2], [5.6, 2.4, 1.2], [-5.2, 1.2, 1.1], [1.8, 5.4, .8]], unto = (p, c) => { let k = 1; for (const [x, z, q] of O) k = Math.min(k, .22 + .78 * sm(q * .35, q, Math.hypot(p[0] - x, p[2] - z) + .35 * rum(p[0] * 2.1, p[2] * 2.1))); return V.per(c, k); };
  const pezzo = (q, y, g, c) => {
    const n = q.length, m = q.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]), P = q.flatMap((p, k) => { const b = q[(k + 1) % n]; return [p, [(p[0] + b[0]) / 2 + .05 * (r() - .5), (p[1] + b[1]) / 2 + .05 * (r() - .5)]]; }), h = p => y + (p[0] - m[0]) * g[0] + (p[1] - m[1]) * g[1], unta = O.some(([x, z, k]) => Math.hypot(m[0] - x, m[1] - z) < k + 1.1), T = unta ? [0, .012, .5, 1] : [0, .012, 1], dove = (i, j) => { const p = P[i % P.length]; return [mix(p[0], m[0], T[j]), mix(p[1], m[1], T[j])]; };
    cemento(M, c); M.griglia((i, j) => { const p = dove(i, j); return [p[0], j ? h(p) : -.05, p[1]]; }, P.length, T.length - 1, { chiusa: true, normale: (p, n) => p[1] < 0 ? n : [-g[0], 1, -g[1]], colore: (i, j) => { const p = dove(i, j); return unto([p[0], 0, p[1]], c); } });
  };
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { const x = -5.0 + i * 3.33, z = -5.4 + j * 3.1, d = r(), c = V.per([.215, .178, .138], .8 + .4 * r()), y = .028 + .012 * r(), g = [(r() - .5) * .012, (r() - .5) * .012]; if ((i === 0 && j === 4) || (i === 3 && j === 0) || (i === 2 && j === 4) || (i === 0 && j === 0)) continue;
    const a = 1.62, b = 1.50, q = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => [x + u * (1 - (u * x > 0 && Math.abs(x) > 4 ? .5 * r() : 0)) + .10 * (r() - .5), z + v * (1 - (v > 0 && j > 2 ? .55 * r() : v < 0 && j < 1 ? .5 * r() : 0)) + .10 * (r() - .5)]); if (d < .30) { pezzo(q.reverse(), y, g, c); continue; }
    if (d < .58) { const k = Math.floor(r() * 4), t = .08 + .30 * r(), e = .08 + .30 * r(), m = (p, o, w) => [mix(p[0], o[0], w), mix(p[1], o[1], w)]; pezzo([...q.slice(0, k), m(q[k], q[(k + 3) % 4], t), m(q[k], q[(k + 1) % 4], e), ...q.slice(k + 1)].reverse(), y, g, c); continue; }
    const k = r() < .5 ? 0 : 1, t0 = .25 + .5 * r(), t1 = .25 + .5 * r(), A = q[k], B = q[k + 1], C = q[(k + 2) % 4], D = q[(k + 3) % 4], m = (p, e, t) => [mix(p[0], e[0], t), mix(p[1], e[1], t)], e = .018; pezzo([A, m(A, B, t0 - e), m(D, C, t1 - e), D].reverse(), y, g, c); pezzo([m(A, B, t0 + e), B, C, m(D, C, t1 + e)].reverse(), y - .012, [g[1] * 2, -g[0] * 2], V.per(c, .93)); }
}
export const zone = { pensilina, piloni, isole, pompe, insegna, vedetta, paranco, officina, alambicco, bar, deposito, serbatoi, gomme, fusti, ingresso, rattoppi, piazzale };

// ------------------------------------------------------------------ blocchi solidi
const specchio = (...p) => p.flatMap(([x, y, z]) => [[x, y, z], [-x, y, z]]), quadro = (y, a, b) => [[a, y, b], [-a, y, b], [a, y, -b], [-a, y, -b]];
function solidi() {
  const cima = quota(-PIL, 0) + .3, ala = (a, b) => [a, b].flatMap(x => [4.6, -4.6].flatMap(z => [0, .98].map(y => [x, quota(x, z) + y, z]))), isola = s => [-.4, .2].flatMap(y => [[.7, 3.1], [.35, 3.72]].flatMap(([x, z]) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [s * PIL + a * x, y, b * z]))), arco = (x, z, g) => blocco([x, .42, z], [.58, .46, .09], g), Z = base([1, .10, .12], [-.06, .93, -.36]);
  return [
    // piloni, puntello, castello di traversine, pensilina, marciapiedi, archi, pompe, la Z appoggiata al suo arco
    blocco([PIL, 3.3, 0], [.38, 3.8, .55]), [[-1, .36, 0], [2.35, .34, -.40], [cima, .24, 0]].flatMap(([y, a, d]) => [1, -1].flatMap(u => [1, -1].map(v => [-PIL + d + u * a, y, v * a * 1.55]))), tronco([-9.05, -.4, 1.15], [-7.62, 5.3, .62], .13, .13, 4), blocco([-8.75, .42, -2.75], [.84, 1.15, .84]), ala(-9.5, -6.4), ala(-6.4, 9.5),
    isola(1), isola(-1), arco(PIL, 4.02, 0), arco(PIL, -3.86, 0), blocco([PIL - .02, 1.1, 1.55], [.38, .95, .29], -1.12), tronco([PIL - .05, -.1, 2.85], [PIL - .05, 1.15, 2.85], .32, .32, 6), blocco([-PIL, 1.1, 2.0], [.39, .95, .30], 1.25), [[-.52, -.78], [.52, -.78], [.52, .78], [-.52, .78]].flatMap(([x, y]) => [-.03, .22].map(z => V.add(Z([x, y, z]), ZETA))).concat(blocco([-PIL, .42, 3.62], [.58, .46, .09])),
    // torre: dado, traliccio, insegna con il parapetto della vedetta, scala dei pompieri, la T piantata nella sabbia
    ...sposta(INS, VERSI[0], [[...quadro(-1, 1.22, 1.22), ...quadro(.58, 1.14, 1.14)], [...quadro(.5, .82, .82), ...quadro(TY[0], .66, .66)]]), [TY[0] - .1, PIANO + .05].flatMap(y => [0, 1, 2].map(k => spigolo(k, LATO + .5, y))), ...sposta(INS, SPIGOLO, [[[-.1, SCALA.z0], [PIANO, SCALA.z1]].flatMap(([y, z]) => [-.47, .47].flatMap(x => [-.10, .40].map(h => [x, y + h, z])))]), blocco([-16.9, .45, 4.75], [.55, .75, .28], -.6),
    // il motore appeso, il banco, i due pali del telone
    blocco([PAR[0], 2.38, PAR[2]], [.42, .72, .98], .75), blocco([BANCO[0], .5, BANCO[2]], [1.45, .46, .37], BANG), ...TENDA.slice(0, 2).map(p => tronco([p[0], -.5, p[2]], [p[0], p[1], p[2]], .09, .09, 4)),
    // alambicco: focolare, cisterna, camino, vasca, filtro, rastrelliera, mucchio di plastica
    ...sposta(ALA, ALG, [blocco([1.95, .5, .02], [1.76, .62, .80]), [-1.80, 1.80].flatMap(u => Array.from({ length: 8 }, (_, k) => { const a = (k + .5) * .7854; return [CAL.x + u, CAL.y + Math.cos(a) * .98, Math.sin(a) * .98]; })), tronco([3.18, .2, -1.22], [3.32, 7.1, -1.27], .28, .28, 5), tronco([VASCA[0], -.3, VASCA[1]], [VASCA[0], 2.13, VASCA[1]], .84, .84, 7), tronco([VASCA[0] + .25, -.2, VASCA[1] + 1.16], [VASCA[0] + .25, 1.0, VASCA[1] + 1.16], .42, .30, 5), blocco([-5.3, .75, .02], [1.92, 1.05, .50]), [...quadro(-.1, 1.0, .95), ...quadro(.70, .72, .50)].map(p => V.add(p, [5.25, 0, .05]))]),
    // il bar: muri uno per uno, la porta resta aperta; l'armadio sta davanti all'ultimo pezzo di muro; tetto col cartellone; sabbia
    ...sposta(BAR, BGIRO, [blocco([.50, 0, 2.38], [2.66, .95, .27]), blocco([-3.79, 1.05, 2.38], [.42, 2.05, .27]), blocco([-1.80, 1.05, 2.38], [.36, 2.05, .27]), [[2.45, 2.11], [4.2, 2.11], [4.2, 2.65], [3.62, 3.60], [2.60, 3.60], [2.45, 2.65]].flatMap(([x, z]) => [-1, 1.95].map(y => [x, y, z])), blocco([3.93, 1.05, 0], [.30, 2.05, 2.62]), blocco([0, 1.05, -2.34], [4.2, 2.05, .30]), blocco([-3.93, 1.05, 0], [.30, 2.05, 2.62]), [...blocco([0, 3.1, .1], [4.45, .20, 2.95]), ...specchio([3.8, 4.32, 2.95], [3.8, 4.32, 2.75])],
      [[4.2, -.3, 2.4], [4.2, -.3, -2.9], [4.2, .72, 1.0], [4.2, .72, -1.7], [6.1, -.06, .7], [6.1, -.06, -1.6]]]),
    // deposito: muri, mucchio di sale, tettoia, palo, lama, cavalletto, sacchi, cartelli
    ...sposta(DEP, DGIRO, [blocco([2.33, .6, -2.9], [6.68, 2.15, .18]), blocco([-4.2, .1, -.05], [.20, 1.65, 2.85]), blocco([3.75, 0, -1.0], [.18, 1.5, 1.9]), [...Array.from({ length: 8 }, (_, k) => { const a = k * .7854 + .39; return [-.35 + Math.cos(a) * 3.3, -.1, -.95 + Math.sin(a) * 2.3]; }), ...Array.from({ length: 5 }, (_, k) => { const a = k * 1.2566; return [-.35 + Math.cos(a) * .8, 1.95, -.95 + Math.sin(a) * .55]; })],
      [-4.6, 4.25].flatMap(x => [[-3.3, 3.95], [-3.3, 4.15], [3.15, 4.85], [3.15, 5.2]].map(([z, y]) => [x, y, z])), blocco([3.75, 1.6, 2.75], [.12, 3.1, .13]), [[-1.35, 0], [.65, 0], [1.45, .95]].flatMap(([x, z]) => [[.05, .20], [1.0, -.22], [.05, -.15]].map(([y, q]) => [6.87 + x, y, -1.88 + z + q])), blocco([5.35, .5, .85], [.66, .55, .66]), blocco([-2.75, .28, 3.35], [.62, .36, .50]), [...quadro(-.1, 1.10, .72), ...quadro(.95, 1.0, .15).map(p => V.add(p, [0, 0, -.42]))].map(p => V.add(p, [-5.65, 0, 3.15]))]),
    // serbatoi
    ...sposta([-2.6, 0, -16.6], -.16, [[-3.85, 3.85].flatMap(x => [[1.5, -.6], [1.34, 1.6], [.95, 2.88], [.38, 3.26]].flatMap(([z, y]) => [[x, y, z], [x, y, -z]]))]), [[-1, 1.03], [3.3, .80], [5.0, .72]].flatMap(([y, a]) => [[a, a], [a, -a], [-a, a], [-a, -a]].map(([x, z]) => [-7.6 + x, y, -14.6 + z])),
    // gomme, bidoni accesi, fusti, palo dell'ingresso
    tronco([7.55, -.1, -7.3], [7.55, 1.0, -7.3], .52, .45, 6), tronco([-7.0, -.3, -8.2], [-7.0, .5, -8.2], .56, .56, 6), ...BIDONI.map(([x, z, g]) => tronco([x, -.3 - g, z], [x, .88 - g, z], .31, .31, 6)), blocco([-7.62, .4, -5.08], [1.0, .48, .34]), blocco([10.42, .38, -5.15], [.66, .50, .31], -.55), tronco([TOTEM[0], -.8, TOTEM[2]], [TOTEM[0] - .12, 4.2, TOTEM[2]], .30, .12, 4),
  ];
}

export default {
  id: 'distributore', raggio: 28,
  corpo() { const M = new Modello(); for (const z of Object.values(zone)) z(M); sole(M); return M.fine(); },
  basso: [1.2, 0],
  gusci: solidi(),
  fuochi: [
    { p: V.add(ruota(0, SPIGOLO, 0)(V.add(CESTO, [0, .10, 0])), INS), r: .38, l: 1.8 },
    ...BIDONI.map(([x, z, g]) => ({ p: [x, .66 - g, z], r: .27, l: 1.3, notte: true })),
    ...FIAMME.map(p => ({ p, r: .34, l: 1.0 })),
    { p: V.add(ruota(0, BGIRO, 0)(V.add(LUME, [0, .06, 0])), BAR), r: .07, l: .5, notte: true },
  ],
  segnale: [-6.3, .9, -12.9],
};

/** Tubo a tronconi infilati uno nell'altro, che si stringe. Qui non serve: lo importa ancora portale.js, con il suo vecchio nome */
function tubazioneStretta(M, punti, r0, n = 8, seg = 8, fitto = 1) {
  const C = morbida(punti, 5), m = C.length - 1, L = [0]; for (let i = 1; i <= m; i++) L.push(L[i - 1] + V.l(V.sub(C[i], C[i - 1]))); const dove = t => { let k = 1; while (k < m && L[k] < t * L[m]) k++; return V.mix(C[k - 1], C[k], lim((t * L[m] - L[k - 1]) / (L[k] - L[k - 1]), 0, 1)); };
  const S = []; for (let k = 0; k < n; k++) for (const [t, g] of [[k ? .05 : 0, 1], [.86, .985], [.905, 1.09], [.995, 1.09]]) S.push([1 - (1 - (k + t) / n) ** fitto, g]); const pt = S.map(([t]) => dove(t)), rr = S.map(([t, g]) => r0 * ((1 - t) ** .75 * .95 + .05) * g); pt.push(dove(1)); rr.push(.02); const N = pt.length - 1;
  M.tubo(pt, t => rr[Math.round(t * N)], seg, { aperto: true });
}
export { tubazioneStretta as cornoLamiera };
