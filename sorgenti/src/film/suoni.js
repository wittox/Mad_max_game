// I suoni che servono solo al filmato: la risacca e il vento largo del deserto. Si aggiungono all'elenco del gioco quando il film si prepara.
import { SCHEDA } from '../suono.js';
SCHEDA.onde ||= { v: .55, r: 40, meta: true }; SCHEDA.aria ||= { v: .42, r: 40, meta: true };
const FS = 16000;
/** Rumore filtrato che si richiude su sé stesso: L secondi, f(t) = [volume, taglio 0..1] */
function giro(L, seme, f, basso) {
  const n = L * FS | 0, c = .9 * FS | 0, o = new Float32Array(n + c); let s = seme, a = 0, b = 0, g = 0; for (let i = 0; i < n + c; i++) { s = s * 16807 % 2147483647; const w = s / 1073741823.5 - 1, [v, k] = f((i % n) / FS); a += (w - a) * k; b += (a - b) * k; g += (b - g) * basso; o[i] = (b - g) * v; }
  const u = o.slice(0, n); for (let i = 0; i < c; i++) { const q = i / c; u[i] = o[i] * Math.sqrt(q) + o[n + i] * Math.sqrt(1 - q); } let m = 0; for (const x of u) m = Math.max(m, Math.abs(x)); for (let i = 0; i < n; i++) u[i] *= .8 / m; return u;
}
const TAU = 6.28318;
export const suoniFilm = () => ({
  // tre onde diverse in dodici secondi: monta, si rompe (più chiara), si ritira frusciando
  onde: giro(12, 77, t => { let v = .16, k = .10; for (const [t0, f, d] of [[.6, 1, 3.6], [4.9, .72, 3.2], [8.4, .9, 3.4]]) { const u = (t - t0) / d; if (u < 0 || u > 1) continue; const e = u < .22 ? (u / .22) ** 2 : (1 - (u - .22) / .78) ** 1.7; v += f * e; k += .30 * e * f * (u > .22 ? 1 : .5); } return [v, k]; }, .012),
  aria: giro(9, 4242, t => { const r = .5 + .30 * Math.sin(TAU * t / 9 + 1) + .20 * Math.sin(TAU * t / 3 + 2.2); return [.35 + .65 * r, .035 + .06 * r]; }, .004),
});
