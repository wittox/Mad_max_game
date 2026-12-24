// Controlla tutte le forme del gioco senza disegnarle: triangoli, numeri validi, aloni, blocchi solidi, tempo per costruirle. E che nessuno abbia rimesso le corna.
// node prove/forme.mjs
import { readFileSync, readdirSync, statSync } from 'fs'; import { fileURLToPath } from 'url'; import { join } from 'path';
import { MEZZI } from '../src/mezzi/tutti.js'; import { LUOGHI, OGGETTI } from '../src/luoghi/tutti.js'; import { CORPI } from '../src/pilota/corpi.js'; import { assiDi } from '../src/parametri.js'; import { ELETTRONICA } from '../src/attrezzi.js';
let ko = 0; const ok = (n, v, s = '') => { if (!v) ko++; console.log(v ? 'ok ' : 'KO ', n, s); }, tri = g => g.i.length / 3;
const sano = g => { for (const k of ['p', 'n', 'c', 'm']) for (const x of g[k]) if (!Number.isFinite(x)) return false; const n = g.p.length / 3; for (const i of g.i) if (i >= n) return false; return true; };
const solidi = G => { for (const q of G) { if (q.length < 4 || q.length > 16 || q.some(p => p.length !== 3 || !p.every(Number.isFinite))) return false; const e = [0, 1, 2].map(k => Math.max(...q.map(p => p[k])) - Math.min(...q.map(p => p[k]))); if (Math.min(...e) < .01) return false; } return true; };
const prova = (nome, f, max, aloni) => { const t = performance.now(), g = f(), ms = performance.now() - t, L = g.luci || []; ok(`${nome}: forma`, sano(g) && tri(g) <= max && L.length <= aloni && L.every(l => [...l.a, ...l.b, l.r, ...l.col].every(Number.isFinite)), `${tri(g)} triangoli su ${max}, ${L.length} aloni su ${aloni}, ${ms.toFixed(0)} ms`); return g; };
for (const d of MEZZI) {
  prova(d.id, d.corpo, 45000, 46); const R = d.ruote.map(f => f()), sei = assiDi(d.P).length > 2; ok(`${d.id}: ruote e vetri`, R.every(g => sano(g) && tri(g) <= (sei ? 5000 : 6300)) && (!d.vetri || sano(d.vetri())), R.map(tri).join(' + '));
  if (d.P.gusci) ok(`${d.id}: blocchi solidi`, d.P.gusci.length <= 8 && solidi(d.P.gusci), `${d.P.gusci.length}`);
}
for (const id in LUOGHI) { prova(id, LUOGHI[id].corpo, 34500, 46); ok(`${id}: blocchi solidi`, LUOGHI[id].gusci.length <= 60 && solidi(LUOGHI[id].gusci), `${LUOGHI[id].gusci.length}`); }
for (const id in OGGETTI) { prova(id, OGGETTI[id].corpo, id === 'autobus' ? 5300 : id === 'cartellone' ? 3600 : 3100, id === 'cartellone' ? 6 : 4); ok(`${id}: blocchi solidi`, OGGETTI[id].gusci.length > 0 && OGGETTI[id].gusci.length <= 8 && solidi(OGGETTI[id].gusci), `${OGGETTI[id].gusci.length}`); }
for (const id in CORPI) { const g = CORPI[id](); ok(`${id}: forma`, sano({ ...g, c: g.c || [], m: g.m || [] }) && tri(g) <= 15500, `${tri(g)} triangoli su 15500`); }
// le regole di MONDO.md: niente corna, teschi, zanne, ossa; elettronica morta
const src = fileURLToPath(new URL('../src', import.meta.url)), file = d => readdirSync(d).flatMap(n => { const p = join(d, n); return n === 'bozze' ? [] : statSync(p).isDirectory() ? file(p) : /\.(js|html)$/.test(n) ? [p] : []; });
const male = file(src).filter(p => /\.corno\(|\bcorno\w*\(|\bteschio\(|\bcranio\(|\bzann[ae]\w*\(/i.test(readFileSync(p, 'utf8'))); ok('niente corna, teschi o zanne nel codice', !male.length, male.map(p => p.slice(src.length + 1)).join(' ')); ok('niente LED, neon o schermi accesi', !ELETTRONICA);
console.log(ko ? `${ko} PROBLEMI` : 'tutto bene'); process.exit(ko ? 1 : 0);
