// Curve, sbandate e recupero: node prove/prova_curve.mjs
import initJolt from 'jolt-physics';
import { creaFisica, pianoDiProva } from '../src/fisica.js';
import { Veicolo } from '../src/veicolo.js';
import { AUTO, SUPERFICI, PASSO } from '../src/parametri.js';
export async function curva(sup, kmh, seq, aiuto, log) {
  const m = await creaFisica(initJolt, pianoDiProva(sup)), v = new Veicolo(m, AUTO, 0, 0, 0); v.aiuto = aiuto;
  const J = m.J; v.corpo.SetLinearVelocity(new J.Vec3(0, 0, kmh / 3.6)); for (const o of v.ruote) o.omega = kmh / 3.6 / .345; v.marcia = kmh > 75 ? 2 : 1; v.giriRad = kmh / 3.6 / .345 * AUTO.cambio.rapporti[v.marcia - 1] * AUTO.cambio.finale;
  let bMax = 0, rollio = 0, latMax = 0, su = 1, t = 0, imb = 0;
  for (const [dur, com] of seq) for (let i = 0; i < dur / PASSO; i++) {
    const v0 = [...v.vel]; v.passo(PASSO, com); m.avanza(PASSO); t += PASSO;
    const lat = v.vel[0] * v.R[0] + v.vel[2] * v.R[2], b = Math.atan2(lat, v.velocita) * 57.3; bMax = Math.max(bMax, Math.abs(b));
    rollio = Math.max(rollio, Math.abs(Math.asin(v.R[1]) * 57.3)); su = Math.min(su, v.R[4]);
    imb = v.ang[1]; v.leggi(); const ay = Math.abs((v.vel[0] - v0[0]) * v.R[0] + (v.vel[2] - v0[2]) * v.R[2]) / PASSO / 9.81; if (t > .8) latMax = Math.max(latMax, ay);
    if (log && Math.round(t / PASSO) % 30 === 0) console.log(t.toFixed(2), 'km/h', (Math.hypot(...v.vel) * 3.6).toFixed(0), 'beta', b.toFixed(1), 'imb', (imb * 57.3).toFixed(0), 'ster', (v.sterzoReale * 57.3).toFixed(1), 'slip', v.ruote.map(o => o.slip.toFixed(2)).join(' '), 'rol', (Math.asin(v.R[1]) * 57.3).toFixed(1));
  }
  const bf = Math.atan2(v.vel[0] * v.R[0] + v.vel[2] * v.R[2], v.velocita) * 57.3;
  return { bMax, rollio, latMax, su, bf, imb: imb * 57.3, kmh: v.kmh };
}
const D = { sterzo: 1, gas: .35, freno: 0 }, N = { sterzo: 0, gas: .3, freno: 0 }, S = { sterzo: -1, gas: .35, freno: 0 }, G = { sterzo: 1, gas: 1, freno: 0 };
const log = process.argv.includes('--log');
if (process.argv[1].endsWith('prova_curve.mjs')) {
  let err = 0;
  for (let s = 0; s < 4; s++) for (const [nome, k, q, aiuto] of [['curva 60', 60, [[2.5, D], [2, N]], true], ['curva 110', 110, [[2.5, D], [2.5, N]], true], ['slalom 90', 90, [[.8, D], [.8, S], [.8, D], [.8, S], [2.5, N]], true], ['derapata 50', 50, [[3, G], [2.5, N]], true], ['derapata 50 controsterzo, senza aiuto', 50, [[.7, G], [.7, { sterzo: -1, gas: .3, freno: 0 }], [2.5, N]], false], ['gas 50 senza aiuto', 50, [[1.6, G], [.7, { sterzo: 0, gas: 1, freno: 0 }], [2.5, { sterzo: 0, gas: 0, freno: 0 }]], false], ['slalom 90 senza aiuto', 90, [[.8, D], [.8, S], [.8, D], [.8, S], [2.5, N]], false]]) {
    const r = await curva(s, k, q, aiuto, log && s === 0); const bene = Math.abs(r.bf) < 6 && Math.abs(r.imb) < 12 && r.su > .8; if (!bene) err++;
    console.log(SUPERFICI[s].nome.padEnd(8), nome.padEnd(38), `beta max ${r.bMax.toFixed(0)}° | rollio ${r.rollio.toFixed(1)}° | laterale ${r.latMax.toFixed(2)} g | alla fine: beta ${r.bf.toFixed(1)}° imb ${r.imb.toFixed(0)}°/s ${r.kmh.toFixed(0)} km/h ${bene ? '' : '<-- NON RECUPERA'}`);
  }
  process.exit(0);
}
