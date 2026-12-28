// Il fabbro: tutte le armi che si vedono. Che cos'è ogni arma e come sta su è scritto accanto alla sua forma (forma_mezzi.js, forma_mano.js, forma_colpi.js).
// Come si monta un'arma sul mezzo (vedi posaArma, che dà già tutte le matrici):
//   base    ferma sul mezzo, origine nel punto di MONTAGGIO
//   forca   (può mancare) origine nel perno: gira con la mira ma non si alza
//   torre   origine nel perno: gira e si alza
//   mobile  { nome: { forma, da, a, su, colpo } }: pezzi attaccati alla torre (o a 'base' / 'forca' se c'è su). da = pronta, a = appena sparato; { p: [x, y, z], r: [x, y, z] radianti come ruota(), s: [x, y, z] }.
//           colpo: true = è il colpo in canna: si vede solo quando l'arma è pronta (k < .3)
//   bocca   punto da cui esce il colpo, rispetto al perno, con la torre a zero. bocche: se sono più d'una (fiamme)
//   giro > 0 = verso sinistra (+X), alza > 0 = in su; radianti
import { V, ruota } from '../attrezzi.js'; import { fai } from './forma_base.js';
import { balestrone, chiodi, maglio, specchio, arpioneArma, bidoni, fiamme, doppietta } from './forma_mezzi.js';
import { INMANO, schiena, cassa, CASSA } from './forma_mano.js';
import { tondino, chiodo, freccia, arpione, bidone, bottiglia } from './forma_colpi.js';
export const FORME = { balestrone, chiodi, maglio, specchio, arpione: arpioneArma, bidoni, fiamme, doppietta };
/** Dove sta su ogni mezzo: p nelle coordinate del mezzo, rot attorno a Y, s grandezza. su: 'manubrio' = va attaccata al gruppo del manubrio (MezzoGrafica.manubrio): togliere a p il perno di def.manubrio.perno */
export const MONTAGGIO = {
  ruggine: { p: [0, 1.325, -.93], rot: 0, s: 1 }, toro: { p: [0, 2.74, .02], rot: 0, s: 1 }, ariete: { p: [0, 0, 0], rot: 0, s: 1 }, stambecco: { p: [-.60, 2.81, -.42], rot: 0, s: 1 },
  scorpione: { p: [-.665, .70, -.14], rot: 0, s: 1 }, mammut: { p: [-1.16, 4.41, .74], rot: 0, s: 1 }, cerasta: { p: [0, .695, 2.30], rot: 0, s: 1 }, moto: { p: [-.225, 1.10, .40], rot: 0, s: 1, su: 'manubrio' },
};
/** Colpi in volo: centro nell'origine, punta verso +Z (la bottiglia sta in piedi lungo +Y e gira) */
export const COLPI = { tondino: fai(tondino), chiodo: fai(chiodo), freccia: fai(freccia), arpione: fai(arpione), bidone: fai(M => bidone(M)), bottiglia: fai(bottiglia) };
export { INMANO, schiena, cassa, CASSA };

// ---- matrici (Float32Array 16, colonne come THREE.Matrix4), senza three.js
const mat = (p = [0, 0, 0], r = null, s = [1, 1, 1]) => { const R = r ? ruota(...r) : q => q, a = R([s[0], 0, 0]), b = R([0, s[1], 0]), c = R([0, 0, s[2]]); return new Float32Array([...a, 0, ...b, 0, ...c, 0, ...p, 1]); };
export const per = (A, B) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += A[k * 4 + r] * B[c * 4 + k]; o[c * 4 + r] = s; } return o; };
export const punto = (A, p) => [0, 1, 2].map(r => A[r] * p[0] + A[4 + r] * p[1] + A[8 + r] * p[2] + A[12 + r]);
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), fra = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t), O = [0, 0, 0], U = [1, 1, 1];
/** Un pezzo mobile a metà strada: k = 0 pronta, 1 appena sparato */
export const mobileA = (d, k) => mat(fra(d.da.p || O, d.a.p || O, k), fra(d.da.r || O, d.a.r || O, k), fra(d.da.s || U, d.a.s || U, k));
/** Tutte le matrici di un'arma montata, nelle coordinate del mezzo. F = FORME[arma], g = MONTAGGIO[mezzo]; giro e alza sono già fermati ai limiti; k = 1 appena sparato, 0 pronta.
 *  -> { base, forca, torre, mobili: { nome: matrice | null se non si vede }, bocca: [x, y, z], bocche, dir: [x, y, z] } */
export function posaArma(F, g, { giro = 0, alza = 0, k = 0 } = {}) {
  const base = mat(g.p, [0, g.rot || 0, 0], [g.s || 1, g.s || 1, g.s || 1]), y = lim(giro, ...F.gira), e = lim(alza, ...F.alza), forca = per(base, mat(F.perno, [0, y, 0])), torre = per(forca, mat(O, [-e, 0, 0])), mobili = {};
  for (const [n, d] of Object.entries(F.mobile || {})) mobili[n] = d.colpo && k > .3 ? null : per(d.su === 'base' ? base : d.su === 'forca' ? forca : torre, mobileA(d, k));
  return { base, forca, torre, mobili, bocca: punto(torre, F.bocca), bocche: (F.bocche || [F.bocca]).map(b => punto(torre, b)), dir: V.n([torre[8], torre[9], torre[10]]) };
}
