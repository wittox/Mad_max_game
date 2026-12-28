// La pulce di mare: un anfipode (di quelli che saltano sulla battigia) grande come un cane. Stretta di lato, dorso ad arco di piastre che si sovrappongono, coda ripiegata sotto che scatta nel salto.
// L'origine è il punto dove poggia; il suo alto è b.su (terreno, o lamiera se sta aggrappata).
import { Modello, V } from '../attrezzi.js'; import { fbm, rum } from '../rumore.js';
import { guscio, molle, occhio, TINTE } from './pelle.js'; import { quadroSu, punto, verso, per, da, osso, ss, misto, stringi, anelli, cono, gau, finito } from './gambe.js';

const RAD = Math.PI / 180, DORSO = [.150, .082, .046], ORLO = [.40, .29, .185], SCURO = [.060, .034, .022], TAU = Math.PI * 2;
/** Linea del dorso: angolo in gradi, 0 davanti in basso, 90 in cima. -> punto sul dorso e verso in fuori */
const dorso = f => { const a = f * RAD, k = f > 90 ? 1 - (f - 90) / 520 : 1; return { p: [0, .135 + .315 * Math.sin(a) * k, .375 * Math.cos(a) * k], n: V.n([0, Math.sin(a) * 1.1, Math.cos(a) * .95]) }; };
/** Una piastra: da f0 a f1 gradi, larga w, scende di h sui fianchi con il lobo. L'orlo dietro sporge sopra la piastra che segue */
function piastra(M, f0, f1, w, h, lobo, O = [0, 0, 0]) {
  const n = 6; guscio(M, DORSO, 3, .42); M.griglia((i, j) => { const f = f0 + (f1 - f0) * [0, .55, 1.16][j], { p, n: N } = dorso(f), t = (i / n * 2 - 1), a = t * 1.5708, g = [.95, 1.015, 1.045][j], d = h * (1 - Math.cos(a)) + (Math.abs(t) > .9 ? lobo * (j === 1 ? 1 : .35) : 0); const q = V.add(p, N, .012 * (g - 1) * 20 - d + .010 * gau(t, .15)); return V.sub([Math.sin(a) * w * g * (Math.abs(t) > .9 ? .97 : 1), q[1], q[2]], O); }, n, 2, { gira: false, colore: (i, j) => { const t = Math.abs(i / n * 2 - 1); return V.per(V.mix(V.mix(DORSO, SCURO, j === 0 ? .9 : .45 * (1 - t)), ORLO, j === 2 ? .85 : .18 + .4 * t * (.5 + rum(f0 * .3 + i, j * 2.1))), .9 + .3 * fbm(f0 * .1, i * .7, 2)); } });
}
const PERNO = V.add(dorso(112).p, dorso(112).n, -.09);
function tronco() {
  const M = new Modello(), F = [22, 36, 50, 63, 76, 89, 102, 116];
  molle(M, [.13, .058, .042], 3, .6); M.griglia((i, j) => { const { p, n } = dorso([14, 40, 68, 96, 116][j]), a = i % 6 / 6 * TAU, r = [.04, .062, .072, .070, .045][j], c = V.add(p, n, -[.10, .135, .145, .135, .11][j]); return V.add(V.add(c, [Math.cos(a) * r, 0, 0]), n, Math.sin(a) * r * 1.35); }, 6, 4, { chiusa: true, gira: true });
  for (let k = 0; k < F.length - 1; k++) { const u = k / 6; piastra(M, F[k], F[k + 1], .082 + .030 * Math.sin(Math.PI * (.18 + u * .72)), .135 + .045 * Math.sin(Math.PI * (.1 + u * .8)), .055 + .03 * Math.sin(Math.PI * u)); }
  // testa: tozza, con il muso in giù; occhi neri a fagiolo sui lati; mandibole
  guscio(M, V.mix(DORSO, ORLO, .25), 3, .42); M.con([0, .205, .325], p => { const c = Math.cos(.55), s = Math.sin(.55); return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c]; }, 1, () => { anelli(M, [[-.05, .078, .100], [.02, .082, .102], [.075, .066, .080, 0, -.012], [.115, .034, .046, 0, -.028], [.125, .002, .002, 0, -.03]], 8, { quad: 2.3, colore: (a, t) => V.mix(DORSO, ORLO, t * .7 + (Math.sin(a) < 0 ? .3 : 0)) }); occhio(M); for (const s of [1, -1]) M.con([s * .073, .030, .030], null, 1, () => M.griglia((i, j) => { const a = i % 6 / 6 * TAU, r = [1, .72, 0][j]; return [s * [0, .017, .024][j], Math.cos(a) * .036 * r, Math.sin(a) * .024 * r]; }, 6, 2, { chiusa: true, gira: s < 0 })); molle(M, TINTE.rosso, 4, .9); for (const s of [1, -1]) cono(M, [s * .022, -.075, .075], [-s * .1, -.8, .6], .024, .075, 4); });
  return finito(M);
}
/** Coda: quattro piastre che si arricciano sotto, poi gli aculei che spingono il salto. Origine nel perno */
function coda() {
  const M = new Modello(), F = [112, 128, 145, 163, 182]; molle(M, [.13, .058, .042], 3, .6); M.griglia((i, j) => { const { p, n } = dorso([112, 146, 182][j]), a = i % 5 / 5 * TAU, r = [.055, .042, .018][j]; return V.sub(V.add(V.add(p, n, -[.10, .075, .045][j]), [Math.cos(a) * r, 0, 0]), V.add(PERNO, n, -Math.sin(a) * r * 1.3)); }, 5, 2, { chiusa: true, gira: true });
  for (let k = 0; k < 4; k++) piastra(M, F[k], F[k + 1], .094 - k * .015, .125 - k * .022, .05 - k * .008, PERNO);
  guscio(M, SCURO, 3); const e = V.sub(V.add(dorso(186).p, dorso(186).n, -.04), PERNO); for (const [x, y, z, l] of [[.03, -.5, .5, .13], [-.03, -.5, .5, .13], [.022, -.9, -.1, .10], [-.022, -.9, -.1, .10]]) cono(M, V.add(e, [x, 0, 0]), [x * 5, y, z], .015, l); return finito(M);
}
/** Coscia delle zampe da salto: piastra larga e ovale. Lunga 1 */
function coscia() { const M = new Modello(); guscio(M, DORSO, .9, .42); anelli(M, [[0, .10, .10], [.16, .16, .34, 0, -.10], [.62, .15, .36, 0, -.10], [.92, .11, .17], [1, .02, .03]], 6, { quad: 2.1, gira: 1.5708, colore: (a, t) => V.mix(V.mix(DORSO, SCURO, t < .1 ? .7 : 0), ORLO, .15 + .55 * (Math.sin(a) < -.3 ? 1 : 0) + .3 * ss(.7, 1, t)) }); return finito(M); }
const SOTTILE = .06;
/** Asta: zampa sottile o antenna, tre pezzi con i nodi, appena curva. Lunga 1 e grossa 1 alla base (l'assottiglia la posa) */
function asta() { const M = new Modello(); guscio(M, ORLO, .9, .5); anelli(M, [[0, .9, .9], [.34, 1.05, 1.05, 0, 2.2], [.68, .70, .70, 0, 1.9], [1, .05, .05]].map(([z, ...q]) => [z, ...q.map(x => x * SOTTILE)]), 3, { quad: 2, gira: 1.5708, colore: (a, t) => V.mix([.30, .185, .105], SCURO, t > .9 ? 1 : t > .3 && t < .4 ? .55 : .1) }); return finito(M); }

/** Zampe sottili davanti: attacco e punto d'appoggio nel corpo; le due coppie da salto dietro */
const DAV = [[.052, .13, .27, .15, .33, 0], [.062, .15, .17, .20, .17, .45], [.066, .16, .08, .21, .03, .15]], DIE = [[.075, .20, -.02, .17, .235, -.17, .23, -.20, .6], [.070, .23, -.09, .15, .315, -.23, .19, -.36, .05]];
function posa(b, t, terra, metti) {
  const se = b.seme || 0, T = t + se * 17, st = b.stato, morta = st === 'muore', M = morta ? t : 0, come = b.come || b._come, piatta = morta && come === 'urto' ? ss(0, .14, M) : 0, fianco = morta && !piatta ? ss(0, .35, M) : 0, agg = st === 'aggrappata' ? 1 : 0;
  const v = Math.hypot(b.vx || 0, b.vz || 0), g = terra(b.x, b.z), volo = agg || morta ? 0 : st === 'aria' ? 1 : stringi((b.y - g - .12) / .25), corre = stringi(v / .8) * (1 - volo) * (agg || morta ? 0 : 1), cp = b.colpo || 0, s = .90 + .22 * se;
  // corsa a balzelli: il corpo si raccoglie e si stende. In aria: distesa, muso lungo la traiettoria
  const F = (b.passi || 0) / .62 * TAU + se * 9, onda = Math.sin(F), salita = volo * stringi((b.vy || 0) / Math.max(3, v), -1, 1) * .75, pronta = st === 'attacca' ? ss(0, .30, t) * (1 - ss(.38, .46, t)) : 0, morde = agg * Math.max(0, Math.sin(T * 9)) ** 2 * (.4 + .6 * (b.apre || 0));
  const muso = salita + .10 * onda * corre - .16 * agg - .16 * morde + .18 * pronta - .05 * Math.sin(T * 1.3) * (1 - corre), alto = (.020 * Math.abs(Math.sin(F * .5 + .4)) * 2 * corre - .055 * pronta - .050 * agg + .035 * volo + .006 * Math.sin(T * 3.1)) * (1 - fianco) - .04 * cp, su = b.su && V.l(b.su) > .1 ? b.su : [0, 1, 0], via = M > 1.6 ? ss(1.6, 2.5, M) * .22 : 0;
  let Q = quadroSu(b.x, b.y - via, b.z, b.rotta + .10 * onda * corre * .5 + Math.sin(T * 26) * .05 * cp, su, s); const c = Math.cos(muso), n = Math.sin(muso), tr = morta ? Math.sin(M * 38 + se * 9) * ss(1.1, .1, M) : 0;
  // muso su o giù attorno alla pancia
  let C = per(Q, [1, 0, 0, 0, 0, c, -n, 0, 0, n, c, 0, 0, alto + .18 - .18 * c, .18 * n, 1]);
  if (fianco) { const a = (se > .5 ? 1 : -1) * 1.45 * fianco + tr * .05, k = Math.cos(a), h = Math.sin(a); C = per(C, [k, h, 0, 0, -h, k, 0, 0, 0, 0, 1, 0, -h * .06, .10 * Math.abs(h) - .06 * fianco, 0, 1]); }
  if (piatta) { const w = 1 + .75 * piatta, h = 1 - .80 * piatta; C = per(Q, [w, 0, 0, 0, .25 * piatta, h, 0, 0, 0, 0, 1 + .22 * piatta, 0, 0, .004, 0, 1]); }
  metti('corpo', 0, da(C));
  // coda: ripiegata sotto, scatta all'indietro nel salto
  const scocca = volo * (.75 + .25 * stringi((b.vy || 0) / 3)) , ac = -(1.05 * scocca) - .10 * onda * corre + .22 * pronta + .18 * agg - .75 * piatta + .30 * fianco + .07 * Math.sin(T * 1.9) * (1 - corre), k = Math.cos(ac), h = Math.sin(ac), CD = per(C, [1, 0, 0, 0, 0, k, -h, 0, 0, h, k, 0, PERNO[0], PERNO[1], PERNO[2], 1]); metti('coda', 0, da(CD));
  const P = (m, x, y, z) => punto(m, x, y, z), sq = piatta ? .6 : 1; let ka = 0, kc = 0;
  for (const d of [1, -1]) {
    const lx = verso(C, d, 0, 0);
    DAV.forEach(([x, y, z, fx, fz, f], i) => {
      const w = F + f * TAU + (d > 0 ? 0 : 2.6), A = P(C, d * x, y, z); let B = P(Q, d * (fx + .05 * agg), Math.max(0, Math.cos(w)) * .06 * corre, fz + Math.sin(w) * .075 * corre); if (volo) B = V.mix(B, P(C, d * (fx * .7), .02 + .02 * i, fz + .10 - .04 * i + .02 * Math.sin(T * 17 + i)), volo); if (fianco) B = V.mix(B, P(C, d * (.07 + .02 * i), -.02 + .05 * tr * (i % 2 ? 1 : -1), z + .02 + .03 * tr), fianco); if (piatta) B = P(Q, d * (.24 + .06 * i), .012, fz * 1.1 + .06 * d * (i - 1)); if (i === 0 && !piatta && !fianco) B = V.mix(B, P(C, d * .035, .035 + .03 * Math.sin(T * 7 + d) + .03 * morde, .36), .75 * (1 - agg));
      metti('asta', ka++, osso(A, B, V.add(lx, su, .5), .017 * s * sq / SOTTILE)); });
    DIE.forEach(([x, y, z, gx, gy, gz, fx, fz, f], i) => {
      const w = F + f * TAU + (d > 0 ? 0 : 2.9), A = P(C, d * x, y, z); let G = P(C, d * (gx + .03 * agg), gy + .03 * pronta + .02 * Math.sin(w) * corre, gz), B = P(Q, d * fx, Math.max(0, Math.cos(w)) * .07 * corre, fz + Math.sin(w) * .10 * corre);
      if (volo) { G = V.mix(G, P(C, d * .10, y - .02 - .04 * i, z - .17), volo * (.5 + .5 * scocca)); B = V.mix(B, P(C, d * .11, .04 - .02 * i + .015 * Math.sin(T * 15 + i), z - .46 - .06 * i), volo * (.5 + .5 * scocca)); } if (fianco) B = V.mix(B, P(C, d * .10, .0 + .06 * tr * (i ? 1 : -1), fz * .55), fianco); if (piatta) { G = P(Q, d * (.22 + .03 * i), .05, gz); B = P(Q, d * (.40 - .05 * i), .012, fz - .10 + .12 * i * d); }
      metti('coscia', kc++, osso(A, G, V.add(verso(C, 0, 0, 1), su, .7), s * .19 * (piatta ? .6 : 1), s * .19)); metti('asta', ka++, osso(G, B, V.add(lx, verso(C, 0, 0, -1), .6), .021 * s * sq / SOTTILE)); });
    // antenne: la lunga in due pezzi, frusta; davanti alla testa
    const f = T * (3.1 + 2 * corre) + d, a0 = P(C, d * .035, .25, .40), a1 = piatta ? P(Q, d * .13, .02, .55) : P(C, d * (.10 + .03 * Math.sin(f)), .33 - .10 * volo - .16 * fianco + .03 * Math.sin(f * 1.3), .55 - .02 * volo), a2 = piatta ? P(Q, d * .30, .012, .70) : P(C, d * (.22 + .07 * Math.sin(f - .8) - .10 * volo), .30 - .10 * volo - .22 * fianco + .07 * Math.sin(f * 1.3 - .8), .76 - .16 * volo * 0); metti('asta', ka++, osso(a0, a1, su, .017 * s / SOTTILE)); metti('asta', ka++, osso(a1, a2, su, .009 * s / SOTTILE));
  }
}
export default { id: 'pulce', parti: { corpo: { forma: tronco, n: 1 }, coda: { forma: coda, n: 1 }, coscia: { forma: coscia, n: 4 }, asta: { forma: asta, n: 14 } }, posa };
