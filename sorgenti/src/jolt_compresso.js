// Il motore fisico come viaggia nella pagina: il programma WebAssembly compresso (lo prepara build.mjs), un terzo dello spazio. Le prove senza browser usano quello normale.
import carica from 'jolt-physics/wasm'; import dati from 'jolt-compresso';

/** Chi non ha DecompressionStream (Safari prima del 16.4) apre i dati qui: formato deflate, codici di Huffman letti un bit alla volta */
export function gonfia(d) {
  let i = 2, bit = 0, nb = 0, n = 0, o = new Uint8Array(d.length * 3); // i primi due byte sono l'intestazione
  const leggi = k => { while (nb < k) { bit |= d[i++] << nb; nb += 8; } const v = bit & (1 << k) - 1; bit >>>= k; nb -= k; return v; }, posto = k => { if (n + k > o.length) { const p = new Uint8Array(Math.max(o.length * 2, n + k)); p.set(o.subarray(0, n)); o = p; } };
  const tavola = L => { const q = new Uint16Array(16), da = new Uint16Array(16), s = new Uint16Array(L.length); for (const l of L) q[l]++; q[0] = 0; for (let k = 1; k < 16; k++) da[k] = da[k - 1] + q[k - 1]; L.forEach((l, k) => { if (l) s[da[l]++] = k; }); return { q, s }; };
  const segno = t => { let c = 0, primo = 0, k = 0; for (let l = 1; l < 16; l++) { if (!nb) { bit = d[i++]; nb = 8; } c |= bit & 1; bit >>>= 1; nb--; const q = t.q[l]; if (c - primo < q) return t.s[k + c - primo]; k += q; primo = primo + q << 1; c <<= 1; } throw new Error('dati rovinati'); };
  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], DB = [], DX = []; for (let k = 0, b = 1; k < 30; k++) { DX[k] = k < 4 ? 0 : (k >> 1) - 1; DB[k] = b; b += 1 << DX[k]; }
  for (let fine = 0; !fine;) {
    fine = leggi(1); const tipo = leggi(2); let A, B;
    if (!tipo) { bit = nb = 0; const l = d[i] | d[i + 1] << 8; i += 4; posto(l); o.set(d.subarray(i, i + l), n); i += l; n += l; continue; }
    if (tipo === 1) { A = tavola(Array.from({ length: 288 }, (_, k) => k < 144 ? 8 : k < 256 ? 9 : k < 280 ? 7 : 8)); B = tavola(Array(30).fill(5)); }
    else {
      const a = leggi(5) + 257, b = leggi(5) + 1, c = leggi(4) + 4, L = Array(19).fill(0); for (let k = 0; k < c; k++) L[[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15][k]] = leggi(3);
      const T = tavola(L), Q = []; while (Q.length < a + b) { const s = segno(T); if (s < 16) Q.push(s); else { const v = s === 16 ? Q[Q.length - 1] : 0; for (let k = s === 16 ? 3 + leggi(2) : s === 17 ? 3 + leggi(3) : 11 + leggi(7); k > 0; k--) Q.push(v); } }
      A = tavola(Q.slice(0, a)); B = tavola(Q.slice(a));
    }
    for (let s; (s = segno(A)) !== 256;) { posto(258); if (s < 256) { o[n++] = s; continue; } const l = LB[s - 257] + leggi(LX[s - 257]), q = segno(B), z = DB[q] + leggi(DX[q]); for (let k = 0; k < l; k++, n++) o[n] = o[n - z]; }
  }
  return o.slice(0, n);
}
async function apri() { try { return new Uint8Array(await new Response(new Blob([dati]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()); } catch { return gonfia(dati); } }
// Se il programma non parte l'errore deve uscire da qui, altrimenti l'avvio resterebbe in attesa per sempre
export default async () => { const p = await apri(); return new Promise((ok, no) => { carica({ instantiateWasm: (cose, fatto) => { WebAssembly.instantiate(p, cose).then(r => fatto(r.instance), no); return {}; } }).then(ok, no); }); };
