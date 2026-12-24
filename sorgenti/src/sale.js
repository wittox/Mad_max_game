// La crosta del lago salato: poligoni con i bordi rialzati. Uno strato in più per le texture del terreno, calcolato all'avvio e ripetibile senza giunture.
import { caso, rum } from './rumore.js';
const sfuma = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** -> { col, nor }: RGBA, M x M. col.a = altezza, nor.xy = pendenza, nor.b = cavità (come gli altri strati) */
export function stratoSale(M) {
  const G = 9, r = caso(909), px = new Float32Array(G * G), py = new Float32Array(G * G), pa = new Float32Array(G * G); for (let i = 0; i < G * G; i++) { px[i] = .5 + (r() - .5) * .86; py[i] = .5 + (r() - .5) * .86; pa[i] = r(); }
  const H = new Float32Array(M * M), k = G / M, P = 24, w = new Float32Array((P + 1) * (P + 1)); // piccolo rumore ripetibile, per bordi non troppo dritti
  for (let j = 0; j <= P; j++) for (let i = 0; i <= P; i++) w[j * (P + 1) + i] = rum((i % P) * 1.37 + .3, (j % P) * 1.91 + .7);
  const onda = (u, v) => { u = u * P; v = v * P; const i = u | 0, j = v | 0, a = u - i, b = v - j, A = a * a * (3 - 2 * a), B = b * b * (3 - 2 * b), q = j * (P + 1) + i; return (w[q] * (1 - A) + w[q + 1] * A) * (1 - B) + (w[q + P + 1] * (1 - A) + w[q + P + 2] * A) * B; };
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
    const o1 = onda(x / M, y / M), o2 = onda(((x / M) + .37) % 1, ((y / M) + .61) % 1), u = x * k + o1 * .42, v = y * k + o2 * .42, i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9, q = 0;
    for (let n = -1; n <= 1; n++) for (let m = -1; m <= 1; m++) { const c = (i + m + G) % G, d = (j + n + G) % G, e = d * G + c, dx = i + m + px[e] - u, dy = j + n + py[e] - v, l = dx * dx + dy * dy; if (l < a) { b = a; a = l; q = e; } else if (l < b) b = l; }
    const bordo = Math.sqrt(b) - Math.sqrt(a), cr = bordo < .16 ? 1 - bordo / .16 : 0, fine = o2 * .5 + o1 * .3; H[y * M + x] = .30 + pa[q] * .10 + cr * cr * (3 - 2 * cr) * .42 - .30 * (1 - sfuma(.006, .042, bordo)) + fine * .10; // la crepa si apre piano: di colpo, da vicino diventerebbe una scala di quadratini
  }
  const col = new Uint8Array(M * M * 4), nor = new Uint8Array(M * M * 4), S = M / 1024 * 4.6; const g = caso(77);
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const p = y * M + x, h = H[p], dx = (H[y * M + (x + 1) % M] - H[y * M + (x + M - 1) % M]) * S, dy = (H[((y + 1) % M) * M + x] - H[((y + M - 1) % M) * M + x]) * S, n = g() - .5, i = p * 4, c = 190 + h * 60 + n * 14; col[i] = c; col[i + 1] = c * .97; col[i + 2] = c * .92; col[i + 3] = Math.max(0, Math.min(255, h * 255 + n * 16)); nor[i] = Math.max(0, Math.min(255, 127.5 - dx * 127 + n * 10)); nor[i + 1] = Math.max(0, Math.min(255, 127.5 - dy * 127 + (g() - .5) * 10)); nor[i + 2] = 200 + h * 50; nor[i + 3] = 255; }
  return { col, nor };
}
