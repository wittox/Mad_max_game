// Il salto del viadotto spezzato, nel mondo vero: nei due versi, a più velocità, con freccia sì/no come una persona. La moto deve passare il vuoto, atterrare sulle ruote e restare in piedi.
// node prove/viadotto.mjs [--mezzo moto] [--corsia -13.5] [kmh ...]
import { mondo, crea, va, lancia, opzioni, PASSO } from './mondo.mjs'; import { POSTI } from '../src/terreno.js';
const o = opzioni({ mezzo: 'moto', corsia: -13.5 }), { t, m } = await mondo(), LV = o._.length ? o._.map(Number) : [85, 95, 110], Zc = +o.corsia, L = POSTI.find(l => l.id === 'viadotto'), c = Math.cos(L.rot), n = Math.sin(L.rot); let ko = 0;
const fuori = (x, z) => [L.x + x * c + z * n, L.z - x * n + z * c], dentro = (x, z) => [(x - L.x) * c - (z - L.z) * n, (x - L.x) * n + (z - L.z) * c];
for (const s of [1, -1]) for (const V of LV) {
  const [x0, z0] = fuori(s * (+o.da || 100), Zc), v = crea(m, o.mezzo, x0, z0, L.rot - s * Math.PI / 2); for (let i = 0; i < 60; i++) va(m, v, { sterzo: 0, gas: 0, freno: 0 }); lancia(m, v, V);
  let T = 0, su = 1, stacco = null, posa = null, volo = 0, alto = -99, urto = 0, orlo = 0, giu = 0, a = 99, st = 0, tasto = 0; const r0 = v.nRiprese, y0 = v.pos[1];
  while (T < 16 && a > -95) {
    const [x, z] = dentro(v.pos[0], v.pos[2]), fx = v.R[6] * c - v.R[8] * n, fz = v.R[6] * n + v.R[8] * c, e = (z - Zc) * .05 + Math.atan2(fz, -s * fx), vola = v.ruote.every(w => !w.aTerra); a = s * x;
    if ((tasto -= PASSO) < 0) { tasto = .1; st = vola || Math.abs(e) < .03 ? 0 : e > 0 ? s : -s; }
    va(m, v, { sterzo: st, gas: v.kmh < V ? 1 : 0, freno: 0 }); T += PASSO; su = Math.min(su, v.R[4]); for (const u of m.urti) if (u.nuovo) urto = Math.max(urto, u.vn); if (a < 12 && !orlo) orlo = v.kmh;
    if (vola && a < 12) { if (stacco === null) stacco = a; if (posa === null) { volo += PASSO; alto = Math.max(alto, v.pos[1] - y0); } } else if (stacco !== null && posa === null && !vola) posa = a; if (v.caduta) giu = v.motivo; if (v.kmh < 2 && T > 3) break;
  }
  const bene = a <= -95 && !giu && v.nRiprese === r0 && posa !== null && posa < 0; if (!bene) ko++;
  console.log(`${bene ? 'ok ' : 'KO '} ${o.mezzo} ${s > 0 ? 'da sinistra' : 'da destra  '} a ${V}: all'orlo ${orlo.toFixed(0)} km/h, stacca a ${stacco?.toFixed(1)}, vola ${volo.toFixed(1)} s, alto ${alto.toFixed(1)}, posa a ${posa?.toFixed(1)}; inclinazione ${(Math.acos(Math.min(1, su)) * 57.3).toFixed(0)}°, urto ${urto.toFixed(1)}${giu ? ', caduta: ' + giu : ''}, fine a ${a.toFixed(0)} m, ${v.kmh.toFixed(0)} km/h`); v.elimina?.();
}
console.log(ko ? `${ko} salti andati male` : 'tutto bene'); process.exit(ko ? 1 : 0);
