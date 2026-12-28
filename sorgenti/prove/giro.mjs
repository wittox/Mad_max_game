// Un pilota automatico guida nel mondo intero, senza grafica: node prove/giro.mjs [--mezzo ruggine] [giro] [posti] [strade]
// giro: un giro della pista. posti: parte dal bivio e arriva fino a toccare ogni mezzo da trovare. strade: tutte le altre strade da un capo all'altro.
import { mondo, crea, pilota, riga, opzioni } from './mondo.mjs';
const o = opzioni({ mezzo: 'ruggine' }), cosa = o._.length ? o._ : ['giro', 'posti', 'strade'], { t, m, posti } = await mondo(), P = t.percorso, v = crea(m, o.mezzo, P[8].x, P[8].z, Math.atan2(P[8].tx, P[8].tz)); let ko = 0;
const ok = (n, x, s) => { if (!x) ko++; console.log(x ? 'ok ' : 'KO ', `${o.mezzo}: ${n}`, s); }, parte = q => { v.reset(q.x, q.z, Math.atan2(q.tx, q.tz)); v.buoni = []; };
if (cosa.includes('giro')) { const t0 = performance.now(), r = pilota(m, v, P, { chiuso: true, da: 8 }); ok('giro completo', r.ok && !r.sotto && r.riprese < 2, `${riga(r)} | 0-100 su strada ${r.t100 ? r.t100.toFixed(1) + ' s' : 'mai'} | media per superficie ${r.per.slice(0, 4).map(a => a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(0) : '-').join('/')} | fisica ${((performance.now() - t0) / r.passi).toFixed(3)} ms/passo`); }
const VIA = { vetta: 'monte', cava: 'cava', nave: 'dune', aereo: 'sale', portale: 'gola', distributore: 'anello', viadotto: 'viadotto' };
if (cosa.includes('posti')) for (const p of posti.lista) {
  if (p.mezzo === o.mezzo) continue; let S = t.strade.find(s => s.nome === VIA[p.id]).pt; if (p.id === 'distributore') { const i = S.reduce((a, q, k) => Math.hypot(q.x - p.x, q.z - p.z) < Math.hypot(S[a].x - p.x, S[a].z - p.z) ? k : a, 0); S = S.slice(Math.max(0, i - 160), i - 12); }
  // finita la strada: prima davanti al posto, poi dritto fino al mezzo
  const tr = [Math.sin(p.rot), Math.cos(p.rot)], u = S.at(-1), A = [p.x + tr[0] * (p.raggio + 6), p.z + tr[1] * (p.raggio + 6)], giu = [...S], tratto = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let k = 1; k <= d; k++) giu.push({ x: a[0] + (b[0] - a[0]) * k / d, z: a[1] + (b[1] - a[1]) * k / d, tx: (b[0] - a[0]) / d, tz: (b[1] - a[1]) / d, w: [0, .5, .5, 0] }); };
  if (Math.hypot(u.x - p.x, u.z - p.z) > p.raggio + 12) { tratto([u.x, u.z], A); tratto(A, [p.x, p.z]); } else tratto([u.x, u.z], [p.x, p.z]);
  parte(S[0]); const r = pilota(m, v, giu, { tempo: 200, arrivato: () => Math.hypot(v.pos[0] - p.x, v.pos[2] - p.z) < p.raggioPresa }); ok(`arriva a ${p.id} (${p.mezzo})`, r.ok && !r.sotto && r.riprese < 2, riga(r));
  // e poi ne esce, con il mezzo appena trovato
  const w = crea(m, p.mezzo, p.x, p.z, p.rot), ind = giu.slice().reverse(), fuori = ind.findIndex(q => Math.hypot(q.x - p.x, q.z - p.z) > p.raggio + 60), via = ind.slice(0, fuori < 0 ? ind.length : fuori).map(q => ({ ...q, tx: -q.tx, tz: -q.tz })); // solo il primo tratto: sul monte la strada ripassa vicino più in basso
  v.reset(P[8].x, P[8].z, 0); const f = pilota(m, w, via, { tempo: 60 }); ok(`esce da ${p.id} con ${p.mezzo}`, f.ok && !f.sotto && f.riprese < 1, riga(f)); w.elimina();
}
if (cosa.includes('strade')) for (const s of t.strade.slice(1)) { if (s.nome === 'sosta') continue; parte(s.pt[0]); const r = pilota(m, v, s.pt, s.nome === 'grande' ? { chiuso: true, tempo: 1000 } : { tempo: 300 }); ok(`strada ${s.nome}`, r.ok && !r.sotto && r.riprese < (s.nome === 'grande' ? 3 : 2), riga(r)); } // la grande è lunga quasi 11 km: due uscite di strada di un pilota frettoloso ci stanno
console.log(ko ? `${ko} PROBLEMI` : 'tutto bene'); process.exit(ko ? 1 : 0);
