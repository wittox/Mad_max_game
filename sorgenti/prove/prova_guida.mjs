// Misura 0-100 e 100-0 su tutte le superfici, senza grafica: npm test
import initJolt from 'jolt-physics';
import { creaFisica, pianoDiProva } from '../src/fisica.js';
import { Veicolo } from '../src/veicolo.js';
import { AUTO, SUPERFICI, PASSO } from '../src/parametri.js';

export async function prova(sup, aiuto = true, log = false) {
  const m = await creaFisica(initJolt, pianoDiProva(sup)), v = new Veicolo(m, AUTO, 0, 0, 0); v.aiuto = aiuto;
  const fai = (t, com, f) => { for (let i = 0; i < t / PASSO; i++) { v.passo(PASSO, com); m.avanza(PASSO); if (f && f(i * PASSO) === true) return i * PASSO; } return null; };
  fai(2, { sterzo: 0, gas: 0, freno: 0 });
  const riposo = v.pos[1], deriva = Math.hypot(v.pos[0], v.pos[2]);
  const r = { sup: SUPERFICI[sup].nome, riposo, deriva };
  const becc = () => Math.asin(v.R[7]) * 57.3;
  let pMax = 0, vMax = 0; let ult = -1;
  r.t60 = null;
  r.t100 = fai(40, { sterzo: 0, gas: 1, freno: 0 }, t => {
    pMax = Math.max(pMax, becc()); vMax = Math.max(vMax, v.kmh); if (r.t60 === null && v.kmh >= 60) r.t60 = t;
    if (log && Math.floor(t * 2) !== ult) { ult = Math.floor(t * 2); console.log(t.toFixed(1), v.kmh.toFixed(1), 'giri', v.giri.toFixed(0), 'm', v.marcia, 'slip', v.ruote[2].slipLong.toFixed(3), 'carico', v.ruote.map(o => o.carico.toFixed(0)).join(' ')); }
    return v.kmh >= 100;
  });
  r.impennata = pMax; r.kmhMax40s = vMax;
  if (r.t100 !== null) {
    const x0 = [...v.pos]; let giu = 0, blocc = 0, n = 0;
    r.tFrena = fai(20, { sterzo: 0, gas: 0, freno: 1 }, () => { giu = Math.min(giu, becc()); n++; if (v.ruote[0].bloccata) blocc++; return v.velocita < 0.3; });
    r.dFrena = Math.hypot(v.pos[0] - x0[0], v.pos[2] - x0[2]); r.affondo = giu; r.bloccate = blocc / n; r.lato = v.pos[0];
  }
  return r;
}

if (process.argv[1].endsWith('prova_guida.mjs')) {
  const log = process.argv.includes('--log'); let err = 0;
  const f = (x, n = 1) => x === null || x === undefined ? '—' : x.toFixed(n);
  for (let s = 0; s < 4; s++) {
    const r = await prova(s, true, log && s === 0);
    console.log(`${r.sup.padEnd(8)} 0-60 ${f(r.t60)} s | 0-100 ${f(r.t100)} s | 100-0 ${f(r.dFrena)} m | muso su ${f(r.impennata)}° giù ${f(r.affondo)}° | ruote bloccate ${f((r.bloccate || 0) * 100, 0)}% | max ${f(r.kmhMax40s, 0)} km/h | deriva da fermo ${f(r.deriva, 3)} m`);
    if (s === 0) { if (!(r.t100 > 6.3 && r.t100 < 7.7)) { err++; console.log('  FUORI: 0-100 deve stare intorno a 7 s'); } if (!(r.dFrena > 44 && r.dFrena < 51)) { err++; console.log('  FUORI: 100-0 deve stare fra 45 e 50 m'); } }
  }
  const senza = await prova(0, false); console.log(`asfalto senza aiuto: 0-100 ${f(senza.t100)} s`);
  process.exit(err ? 1 : 0);
}
