// Il nido delle pulci: un grappolo di uova traslucide grosse come palloni, impastate di sabbia. Pulsano, dentro si muovono le ombre; morto si sgonfia.
import { Modello, V } from '../attrezzi.js'; import { caso, rum, fbm } from '../rumore.js';
import { crosta, uovo, TINTE } from './pelle.js'; import { quadro, quadroSu, da, per, ss, misto, stringi, anelli, finito } from './gambe.js';

/** [x, y, z, raggio, schiacciata]: le uova stanno strette, le grosse sotto, qualcuna affondata nella crosta */
const UOVA = [[0, .40, .05, .265, 1.02], [.34, .27, .12, .235, .98], [-.33, .26, .16, .24, 1.0], [.10, .24, .42, .215, .96], [-.12, .27, -.30, .245, 1.02], [.27, .24, -.27, .21, .98], [-.10, .69, -.03, .185, 1.05], [.19, .61, .13, .17, 1.05], [-.47, .15, -.12, .175, .95], [.50, .16, -.06, .165, .95], [.02, .58, .29, .15, 1.0], [-.32, .53, .03, .155, 1.04]];
/** Buccia: una palla di raggio 1 un po' irregolare, più scura dove si attacca (sotto) */
function buccia() { const M = new Modello(); uovo(M, [.33, .19, .10], 2.2); M.griglia((i, j) => { const a = i % 9 / 9 * Math.PI * 2, t = -1.5708 + (j ? j - .25 * (j === 1) : 0) / 4 * 3.14159, k = Math.max(0, Math.cos(t)), y = Math.sin(t); return [Math.cos(a) * k * (1 - .04 * y), y * (y > 0 ? 1.04 : .96), Math.sin(a) * k * (1 - .04 * y)]; }, 9, 4, { chiusa: true, gira: true, colore: (i, j) => V.mix([.13, .062, .034], [.35, .205, .11], ss(0, 2.1, j)) }); return finito(M); }
/** Crosta di sabbia impastata che tiene insieme tutto, con i colletti attorno alle uova e qualche filo di bava secca */
function base() {
  const M = new Modello(), r = caso(5); crosta(M, [.30, .175, .092], 1.6); const colle = (x, z) => { let y = 0; for (const [a, b, c, R] of UOVA) if (b < .45) { const d = Math.hypot(x - a, z - c); y = Math.max(y, (b + R * .16) * Math.exp(-((d / (R * 1.45)) ** 2)) + .02); } return y; };
  M.griglia((i, j) => { const a = i % 16 / 16 * Math.PI * 2, q = j / 5, R = .82 * (1 + .20 * rum(Math.cos(a) * 1.7 + 3, Math.sin(a) * 1.7 + 8)), x = Math.cos(a) * R * q, z = Math.sin(a) * R * q, k = 1 - ss(.55, 1, q); return [x, colle(x, z) * (.35 + .65 * k) + .10 * rum(x * 4.5 + 2, z * 4.5) * (.3 + .7 * k) + .03 * k - .07 * ss(.82, 1, q), z]; }, 16, 5, { chiusa: true, gira: true, colore: (i, j) => V.mix([.17, .085, .050], [.36, .215, .115], j / 5 + .5 * rum(i * 1.3, j * 1.7)) });
  return finito(M);
}
export default {
  id: 'nido', parti: { uovo: { forma: buccia, n: UOVA.length }, base: { forma: base, n: 1 } },
  posa(b, t, terra, metti) {
    const T = t + b.seme * 30, M = b.stato === 'muore' ? t : 0, giu = ss(0, 1.3, M), via = M > 1.7 ? ss(1.7, 2.5, M) * .55 : 0, y = b.y ?? terra(b.x, b.z), d = .7, pG = Math.atan2(terra(b.x + Math.sin(b.rotta) * d, b.z + Math.cos(b.rotta) * d) - terra(b.x - Math.sin(b.rotta) * d, b.z - Math.cos(b.rotta) * d), 2 * d), rG = Math.atan2(terra(b.x + Math.cos(b.rotta) * d, b.z - Math.sin(b.rotta) * d) - terra(b.x - Math.cos(b.rotta) * d, b.z + Math.sin(b.rotta) * d), 2 * d), s = .96 + .10 * b.seme, Q = quadro(b.x, y - .02 - via, b.z, b.rotta, pG, rG, s), cp = b.colpo || 0;
    const B = quadro(0, 0, 0, 0); B[5] = 1 - .45 * giu; metti('base', 0, da(per(Q, B)));
    UOVA.forEach(([x, h, z, R, k0], i) => {
      // respiro lento con un colpetto doppio, come un cuore; ogni uovo è un po' in ritardo. Morto: si affloscia e si allarga, uno dopo l'altro
      const f = T * 1.25 - i * .13 + h, bat = Math.max(0, Math.sin(f * 3.14)) ** 6 + .5 * Math.max(0, Math.sin(f * 3.14 - 1.1)) ** 8, g = ss(h > .5 ? .05 : .03 * i, h > .5 ? .5 : .75 + .05 * i, M), r = R * (1 + .035 * bat + .02 * Math.sin(T * .9 + i) - .10 * cp * Math.sin(T * 40 + i)), sc = misto(1, .17, g), la = misto(1, 1.05, g), su = h > .5, A = quadroSu(x * (1 + (su ? .75 : .05) * g), misto(h, su ? .16 : h * .36 + .02, g) + .006 * bat, z * (1 + (su ? .75 : .05) * g) + (su ? .10 * g : 0), i * 1.7, [x * 1.5 * g + Math.sin(T * .5 + i * 2) * .05, 1, z * 1.5 * g]), m = A.map((q, k) => k > 11 ? q : k > 7 || k < 4 ? q * r * la : q * r * k0 * sc * (1 + .03 * bat)); metti('uovo', i, da(per(Q, m)));
    });
  },
};
