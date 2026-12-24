// Ogni mezzo salta da ogni rampa, a più velocità: deve volare, ricadere sulle ruote e andare avanti. node prove/salti.mjs [--mezzo toro] [kmh ...]
import { mondo, crea, va, opzioni, PASSO, lancia } from './mondo.mjs';
const o = opzioni({ mezzo: '' }), { t, m } = await mondo(), rampe = t.oggetti.filter(q => q.tipo === 'rampa'), kmh = o._.length ? o._.map(Number) : [40, 70, 110]; let ko = 0;
rampe.forEach((q, k) => { const c = Math.cos(q.rot), n = Math.sin(q.rot); for (const p of t.oggetti) { const dx = p.x - q.x, dz = p.z - q.z, b = dx * n + dz * c, a = Math.abs(dx * c - dz * n); if (p !== q && a < 5 && b > -40 && b < 160) { ko++; console.log(`KO  rampa ${k}: davanti c'è ${p.tipo}, a ${b.toFixed(0)} m`); } } });
for (const id of o.mezzo ? [o.mezzo] : ['ruggine', 'toro', 'ariete', 'stambecco', 'scorpione', 'mammut', 'cerasta', 'moto']) {
  const v = crea(m, id, 0, 0, 0), L = [], dritto = v.P.moto ? .7 : .85; // la moto in curva si piega: è il suo mestiere
  rampe.forEach((q, k) => { const d = [Math.sin(q.rot), Math.cos(q.rot)]; for (const k0 of kmh) {
    const V = id === 'mammut' ? Math.min(k0, 90) : k0; v.reset(q.x - d[0] * 34, q.z - d[1] * 34, q.rot); v.buoni = []; for (let i = 0; i < 60; i++) va(m, v, { sterzo: 0, gas: 0, freno: 0 }); lancia(m, v, V);
    let su = 1, aria = 0, alto = 0, T = 0, giu = 0, avanti = -34, oltre = 0; const r0 = v.nRiprese;
    while (oltre < 8 && T < 16 && giu < 1) {
      const dx = v.pos[0] - q.x, dz = v.pos[2] - q.z, lato = dx * d[1] - dz * d[0], a = Math.atan2(v.R[6] * d[1] - v.R[8] * d[0], v.R[6] * d[0] + v.R[8] * d[1]), e = lato * .06 + a, vola = v.ruote.every(w => !w.aTerra); avanti = dx * d[0] + dz * d[1];
      va(m, v, { sterzo: vola || Math.abs(e) < .02 ? 0 : e > 0 ? 1 : -1, gas: v.kmh < V ? 1 : 0, freno: 0 }); T += PASSO; su = Math.min(su, v.R[4]); if (avanti < 5) continue;
      oltre += PASSO; if (vola) { aria += PASSO; alto = Math.max(alto, v.pos[1] - t.altezza(v.pos[0], v.pos[2])); } giu = v.ruote.every(w => w.aTerra) && v.R[4] > dritto && v.kmh > 15 ? giu + PASSO : 0; // un secondo intero sulle ruote, in marcia
    }
    const bene = giu >= 1 && su > 0 && v.nRiprese === r0; if (!bene) ko++;
    L.push(`${bene ? 'ok ' : 'KO '} rampa ${k} (${q.x.toFixed(0)}, ${q.z.toFixed(0)}) a ${V}: in volo ${aria.toFixed(1)} s, alto ${alto.toFixed(1)} m, inclinazione ${(Math.acos(Math.min(1, su)) * 57.3).toFixed(0)}°, dopo ${avanti.toFixed(0)} m va a ${v.kmh.toFixed(0)}`); } });
  const male = L.filter(x => x.startsWith('KO')); console.log(`${id}: ${L.length - male.length}/${L.length} salti buoni`); (o.mezzo ? L : male.slice(0, 8)).forEach(x => console.log('   ' + x)); v.elimina?.();
}
console.log(ko ? `${ko} salti andati male` : 'tutto bene'); process.exit(ko ? 1 : 0);
