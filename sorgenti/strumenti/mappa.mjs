import { Terreno } from '../src/terreno.js'; import { writeFileSync } from 'fs';
const t0 = performance.now(), t = new Terreno(); console.log('ms', (performance.now() - t0) | 0, 'lunghezza', t.lunghezza | 0, 'rocce', t.rocce.length, 'cesp', t.cespugli.length, 'bidoni', t.bidoni.length, 'pali', t.pali.length);
let a = 1e9, b = -1e9; for (const h of t.liscio) { a = Math.min(a, h); b = Math.max(b, h); } console.log('quote', a.toFixed(1), b.toFixed(1));
let pm = 0; const np = t.percorso.length; for (let i = 0; i < np; i++) { const p = t.percorso[i], q = t.percorso[(i + 4) % np]; pm = Math.max(pm, Math.abs(q.y - p.y) / 4); } console.log('pendenza max strada', pm.toFixed(2));
writeFileSync(process.argv[2] + '/h.f32', Buffer.from(t.liscio.buffer)); writeFileSync(process.argv[2] + '/s.u8', Buffer.from(t.sup.buffer)); writeFileSync(process.argv[2] + '/o.f32', Buffer.from(t.ombra.buffer));
