// Il cambio automatico non deve andare avanti e indietro fra due marce: salite costanti a gas costante, su asfalto e terra. node prove/prova_cambio.mjs [0 asfalto | 1 terra]
import initJolt from 'jolt-physics'; import { creaFisica, pianoDiProva } from '../src/fisica.js'; import { Veicolo } from '../src/veicolo.js'; import { AUTO, PASSO } from '../src/parametri.js';
let ko = 0, n = 0, peggio = { m: 0 }; const righe = [];
for (const sup of process.argv[2] ? [+process.argv[2]] : [0, 1]) for (const pend of [0, .03, .06, .09, .12, .16]) for (const gas of [.3, .5, .7, 1]) {
  const m = await creaFisica(initJolt, pianoDiProva(sup)), h = Math.hypot(1, pend); m.sis.SetGravity(new m.J.Vec3(0, -9.81 / h, -9.81 * pend / h)); // salita = gravità inclinata
  const v = new Veicolo(m, AUTO, 0, 0, 0), com = { sterzo: 0, gas, freno: 0 }; let cambi = 0, prima = 0, marce = new Set();
  for (let i = 0; i < 60 / PASSO; i++) { v.passo(PASSO, com); m.avanza(PASSO); if (i < 20 / PASSO) { prima = v.marcia; continue; } if (v.marcia !== prima) { cambi++; prima = v.marcia; } marce.add(v.marcia); }
  const alMinuto = cambi / 40 * 60; n++; if (alMinuto > peggio.m) peggio = { m: alMinuto, sup, pend, gas }; if (alMinuto > 6) { ko++; righe.push(`${['asfalto', 'terra'][sup]} salita ${(pend * 100).toFixed(0)}% gas ${gas}: ${alMinuto.toFixed(0)} cambi al minuto, marce ${[...marce].join('-')}, ${v.kmh.toFixed(0)} km/h`); }
}
console.log(`${n} combinazioni, ${ko} con troppi cambi; la peggiore ${peggio.m.toFixed(0)} al minuto`, peggio.m ? JSON.stringify(peggio) : ''); for (const r of righe) console.log('  ', r);
console.log(ko ? `${ko} PROBLEMI` : 'tutto bene'); process.exit(ko ? 1 : 0);
