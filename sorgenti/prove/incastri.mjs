// L'auto non deve mai restare bloccata: la si lancia contro pareti, massi e bordo della mappa e un giocatore qualunque prova a uscirne.
// Poi: da ferma resta ferma, e i testacoda voluti non vengono scambiati per un incastro. node prove/incastri.mjs [quante] [seme]
import initJolt from 'jolt-physics'; import * as T from 'three'; import { Terreno } from '../src/terreno.js'; import { creaFisica, pianoDiProva } from '../src/fisica.js'; import { Veicolo } from '../src/veicolo.js'; import { Arredo } from '../src/suolo_grafica.js'; import { AUTO, PASSO } from '../src/parametri.js'; import { caso } from '../src/rumore.js';
const quante = +process.argv[2] || 60, seme = +process.argv[3] || 1, t = new Terreno(), m = await creaFisica(initJolt, t); new Arredo(t, { col: { value: null }, nor: { value: null } }, { cespugli: null, lamiera: null }, new T.Scene(), m); m.sis.OptimizeBroadPhase();
const P = t.percorso, J = m.J, r = caso(seme * 104729), v = new Veicolo(m, AUTO, P[8].x, P[8].z, Math.atan2(P[8].tx, P[8].tz)), N0 = { sterzo: 0, gas: 0, freno: 0 }; let ko = 0;
const ok = (n, x, s = '') => { if (!x) ko++; console.log(x ? 'ok ' : 'KO ', n, s); }, va = (c, a = v, w = m) => { w.urti.length = 0; a.passo(PASSO, c); w.avanza(PASSO); }, f = (x, n = 1) => x.toFixed(n);
const lancia = (x, z, rotta, kmh) => { v.reset(x, z, rotta); const k = kmh / 3.6; v.corpo.SetLinearVelocity(new J.Vec3(v.R[6] * k, v.R[7] * k, v.R[8] * k)); for (const o of v.ruote) o.omega = k / AUTO.ruota.raggio; v.marcia = kmh > 75 ? 2 : 1; };
const med = a => a.sort((x, y) => x - y)[a.length >> 1] || 0;

// 1. contro le pareti del canyon, i massi grossi e il bordo; si insiste col gas, poi si prova avanti e indietro sterzando a caso
const roccia = P.filter(p => p.w[3] > .8), massi = t.rocce.filter(q => q.g > 1.1);
for (const [dove, scegli] of [['bordo', () => { const l = r() * 4 | 0, q = (r() - .5) * 800, d = 380 + r() * 40; return [[d, -d, q, q][l], [q, q, d, -d][l], Math.atan2([1, -1, 0, 0][l], [0, 0, 1, -1][l]) + (r() - .5) * 1.2]; }],
  ['canyon', () => { const p = roccia[r() * roccia.length | 0]; return [p.x, p.z, Math.atan2(p.tx, p.tz) + (r() < .5 ? -1 : 1) * (.3 + r() * 1.2)]; }], ['massi', () => { const q = massi[r() * massi.length | 0], a = r() * 6.28; return [q.x - Math.sin(a) * 14, q.z - Math.cos(a) * 14, a + (r() - .5) * .25]; }]]) {
  let bloccate = 0, persi = [], n = 0; const tempi = [], r0 = v.nRiprese;
  for (let g = 0; g < quante * 5 && n < quante; g++) {
    const [x, z, a] = scegli(); if (t.normale(x, z)[1] < .96) continue; n++; lancia(x, z, a, 30 + r() * 80); let lento = 0;
    for (let i = 0; i < 14 / PASSO && lento < 1.5; i++) { va({ sterzo: 0, gas: 1, freno: 0 }); lento = Math.hypot(...v.vel) < .8 ? lento + PASSO : 0; } if (lento < 1.5) continue; bloccate++;
    const p0 = [...v.pos]; let s = 0; while (s < 45 && Math.hypot(v.pos[0] - p0[0], v.pos[2] - p0[2]) < 8) { const av = r() < .5, st = [-1, 0, 1][r() * 3 | 0]; for (let k = (1.5 + r() * 2.5) / PASSO; k > 0; k--) { va({ sterzo: st, gas: av ? 1 : 0, freno: av ? 0 : 1 }); s += PASSO; } } if (s >= 45) persi.push(p0.map(x => f(x)).join()); else tempi.push(s);
  }
  ok(`${dove}: ne esce sempre`, !persi.length, `${n} prove, ${bloccate} volte ferma contro qualcosa; fuori in ${f(med(tempi))} s di solito, ${f(Math.max(0, ...tempi))} al massimo; rimessa in strada ${v.nRiprese - r0} volte ${persi.join(' ')}`);
}

// 2. appoggiata sopra un masso: prima non si tocca niente, poi si preme il gas; capovolta; fuori dalla mappa
{ let peggio = 0, n = 0, alto = 0; for (const q of massi.slice(0, 40)) { v.reset(q.x, q.z, r() * 6.28); v._p.Set(q.x, q.y + q.g * q.schiaccia + .15, q.z); v._q.Set(0, 0, 0, 1); m.bi.SetPositionAndRotation(v.corpo.GetID(), v._p, v._q, J.EActivation_Activate); let s = 0; const r0 = v.nRiprese; for (let i = 0; i < 3 / PASSO; i++) va(N0); const p0 = [...v.pos]; while (s < 30 && v.nRiprese === r0 && Math.hypot(v.pos[0] - p0[0], v.pos[2] - p0[2]) < 5) { va({ sterzo: 0, gas: 1, freno: 0 }); s += PASSO; } if (v.nRiprese > r0) alto++; n++; peggio = Math.max(peggio, s); } ok('sopra un masso: col gas se ne va', peggio < 20, `${n} massi, ${alto} volte rimessa in strada, al massimo ${f(peggio)} s`); }
{ lancia(P[60].x, P[60].z, 0, 0); v._q.Set(0, 0, 1, 0); v._p.Set(P[60].x, t.altezza(P[60].x, P[60].z) + 1.6, P[60].z); m.bi.SetPositionAndRotation(v.corpo.GetID(), v._p, v._q, J.EActivation_Activate); let s = 0; while (s < 20 && (v.R[4] < .9 || s < 1)) { va(N0); s += PASSO; } ok('capovolta: si rimette in piedi', s < 6, f(s) + ' s'); }
for (const [n, x, z, a] of [['varco sul bordo', 498, -152, Math.PI / 2], ['angolo della mappa', 505, 505, Math.PI / 4]]) { lancia(x, z, a, 40); let s = 0; const r0 = v.nRiprese; while (s < 25 && v.nRiprese === r0) { va({ sterzo: 0, gas: 1, freno: 0 }); s += PASSO; } for (let i = 0; i < 240; i++) va(N0); ok(`${n}: torna in strada`, v.nRiprese > r0 && v.R[4] > .9 && Math.abs(v.pos[1] - t.altezza(v.pos[0], v.pos[2])) < 1, `dopo ${f(s)} s, ora in ${f(v.pos[0], 0)}, ${f(v.pos[2], 0)}`); }

// 3. ci si ferma dappertutto, anche in salita: lasciati i pedali l'auto resta lì
{ let peggio = 0, dove = 0; for (let j = 20; j < P.length; j += 60) for (const tieni of [0, .6]) { lancia(P[j].x, P[j].z, Math.atan2(P[j].tx, P[j].tz), 45); let s = 0; do { va({ sterzo: 0, gas: 0, freno: 1 }); s += PASSO; } while (s < 12 && v.velocita > .3); for (let i = 0; i < tieni / PASSO; i++) va({ sterzo: 0, gas: 0, freno: 1 }); const a = [...v.pos]; for (let i = 0; i < 10 / PASSO; i++) va(N0); const d = Math.hypot(v.pos[0] - a[0], v.pos[2] - a[2]); if (d > peggio) { peggio = d; dove = j; } } ok('dopo la frenata resta ferma', peggio < 2.5, `al massimo ${f(peggio)} m in 10 s (punto ${dove})`); }

// 4. testacoda e burnout voluti: non sono incastri
for (const [k, n] of [[0, 'asfalto'], [2, 'sabbia']]) { const w = await creaFisica(initJolt, pianoDiProva(k)), a = new Veicolo(w, AUTO, 0, 0, 0); a.aiuto = false; for (let i = 0; i < 25 / PASSO; i++) va({ sterzo: 1, gas: 1, freno: 0 }, a, w); const g = a.nRiprese; for (let i = 0; i < 4 / PASSO; i++) va({ sterzo: 0, gas: 0, freno: 1 }, a, w); a.reset(0, 0, 0); for (let i = 0; i < 15 / PASSO; i++) va({ sterzo: 0, gas: 1, freno: 1 }, a, w); ok(`${n}: ciambelle e burnout senza interruzioni`, g === 0 && a.nRiprese === 0); }
console.log(ko ? `${ko} PROBLEMI` : 'tutto bene'); process.exit(ko ? 1 : 0);
