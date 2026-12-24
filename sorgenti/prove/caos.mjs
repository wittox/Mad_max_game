// Un giocatore a caso: parte in punti qualunque della mappa e schiaccia freccia, gas e freno senza guardare. Il mezzo non deve mai finire
// sotto terra o fuori dalla mappa, prendere velocità dal nulla o restare fermo per più di mezzo minuto.
// node prove/caos.mjs [partenze] [secondi per partenza] [seme] [--mezzo ruggine]
import { mondo, crea, va, opzioni, PASSO } from './mondo.mjs'; import { caso } from '../src/rumore.js';
const o = opzioni({ mezzo: 'ruggine' }), quante = +o._[0] || 10, durata = +o._[1] || 60, r = caso((+o._[2] || 1) * 7919), { t, m } = await mondo(), M = t.meta, v = crea(m, o.mezzo, t.percorso[8].x, t.percorso[8].z, 0), guai = [];
let km = 0, spinta = 0, giro = 0, fermo = 0, riprese = 0, sopra = 0;
for (let n = 0; n < quante;) {
  const x = (r() - .5) * 1900, z = (r() - .5) * 1900; if (t.normale(x, z)[1] < .93) continue; n++; v.reset(x, z, r() * 6.28);
  let c = { sterzo: 0, gas: 1, freno: 0 }, resta = 0, qui = [...v.pos], s = 0, vp = 0, giu = 0, rp = v.nRiprese, via = `partenza ${x | 0},${z | 0}`; const r0 = rp;
  const guaio = (che, val) => guai.push(`${che} ${val} (${via}, dopo ${s.toFixed(1)} s in ${v.pos.map(q => q.toFixed(0))})`);
  for (; s < durata; s += PASSO) {
    if ((resta -= PASSO) < 0) { resta = .3 + r() * 3.2; const k = r(); c = { sterzo: [-1, 0, 0, 1][r() * 4 | 0], gas: k < .74 ? .4 + r() * .6 : 0, freno: k > .86 ? .3 + r() * .7 : 0 }; if (k > .97) c.gas = c.freno = 1; }
    va(m, v, c); const w = Math.hypot(...v.vel), cm = v.corpo.GetCenterOfMassPosition(), X = cm.GetX(), Y = cm.GetY(), Z = cm.GetZ(), av = v.corpo.GetAngularVelocity(), om = Math.hypot(av.GetX(), av.GetY(), av.GetZ());
    if (![w, X, Y, Z, om].every(isFinite)) { guaio('NUMERI ROTTI', ''); break; }
    const ripresa = v.nRiprese !== rp; rp = v.nRiprese; if (!ripresa && s > .1) { const d = w - vp; if (d > spinta) spinta = d; if (d > 2.5) guaio('spinta dal nulla', d.toFixed(1) + ' m/s'); if (om > giro) giro = om; } vp = w; km += w * PASSO / 1000;
    sopra = Math.max(sopra, Y - t.altezza(X, Z)); giu = Y < t.altezza(X, Z) - .4 ? giu + PASSO : 0; if (giu > .5) { guaio('SOTTO TERRA', (t.altezza(X, Z) - Y).toFixed(1) + ' m'); break; }
    if (Math.max(Math.abs(X), Math.abs(Z)) > M) { guaio('FUORI DALLA MAPPA', ''); break; }
    if (Math.hypot(X - qui[0], Z - qui[2]) > 4) qui = [X, Y, Z, s]; else { const q = s - (qui[3] || 0); if (q > fermo) fermo = q; if (q > 30) { guaio('fermo da 30 s', ''); break; } }
  }
  riprese += v.nRiprese - r0;
}
guai.slice(0, 12).forEach(g => console.log('KO ', g)); if (guai.length > 12) console.log(`... e altri ${guai.length - 12}`);
console.log(guai.length ? 'KO ' : 'ok ', `${o.mezzo}: ${quante} partenze a caso, ${km.toFixed(1)} km, rimesso in strada ${riprese} volte, fermo al massimo ${fermo.toFixed(0)} s, colpo più forte in avanti ${spinta.toFixed(1)} m/s, rotazione massima ${giro.toFixed(1)} rad/s, altezza massima ${sopra.toFixed(0)} m`);
process.exit(guai.length ? 1 : 0);
