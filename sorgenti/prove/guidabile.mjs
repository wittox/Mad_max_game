// Si guida bene? Freno e freccia insieme devono far curvare, tutti i mezzi devono salire sul monte e sulle dune partendo da fermi,
// il cambio non deve ballare fra due marce con il gas fermo, e in rettilineo le piccole correzioni non devono far scodare.
// node prove/guidabile.mjs [--mezzo ruggine]
import { mondo, crea, va, lancia, pilota, initJolt, opzioni, PASSO } from './mondo.mjs'; import { creaFisica, pianoDiProva } from '../src/fisica.js'; import { SUPERFICI } from '../src/parametri.js';
const o = opzioni({ mezzo: 'ruggine' }), f = (x, n = 1) => x.toFixed(n); let ko = 0; const ok = (n, v, s = '') => { if (!v) ko++; console.log(v ? 'ok ' : 'KO ', n, s); }, pesante = o.mezzo === 'mammut';

// 1. freno a fondo e freccia, da 80 km/h: deve curvare almeno un terzo di quanto curva senza freno
for (const s of [0, 1, 2]) {
  const L = []; for (const freno of [0, 1]) { const m = await creaFisica(initJolt, pianoDiProva(s)), v = crea(m, o.mezzo, 0, 0, 0); for (let i = 0; i < 60; i++) va(m, v, { sterzo: 0, gas: 0, freno: 0 }); lancia(m, v, 80); v.leggi(); for (let i = 0; i < 1.5 / PASSO; i++) va(m, v, { sterzo: 1, gas: 0, freno }); L.push(Math.abs(v.pos[0])); }
  ok(`frena e sterza su ${SUPERFICI[s].nome}`, L[1] > L[0] * .30 && L[1] > .7, `di lato ${f(L[1])} m in 1,5 s (${f(L[0])} senza freno)`);
}

// 2. e 3. sulle strade vere
const { t, m } = await mondo(), S = Object.fromEntries(t.strade.map(s => [s.nome, s.pt])), P = S.anello, v = crea(m, o.mezzo, P[8].x, P[8].z, 0);
for (const [nome, a, b, max] of [['monte', 470, 720, 34], ['dune', 330, 440, 38]]) {
  const Q = S[nome].slice(a, b + 8), p = Q[0]; v.reset(p.x, p.z, Math.atan2(p.tx, p.tz)); for (let i = 0; i < 60; i++) va(m, v, { sterzo: 0, gas: 0, freno: 1 }); const r = pilota(m, v, Q, { tempo: 90, arrivato: () => Math.hypot(v.pos[0] - S[nome][b].x, v.pos[2] - S[nome][b].z) < 8 });
  ok(`sale da fermo: ${nome} dal metro ${a} al ${b}`, r.ok && r.T < max && !r.riprese, `${f(r.T, 0)} s, rimessa in strada ${r.riprese}`);
}
{ let su = 0, T = 0; for (const nome of ['gola', 'est', 'sud']) { const Q = S[nome], p = Q[4]; v.reset(p.x, p.z, Math.atan2(p.tx, p.tz)); let j = 4, prima = v.marcia, salita = -9, s = 0; const fine = Math.min(Q.length - 30, 700);
    while (s < 60 && j < fine) { let md = 1e9; for (let k = -5; k < 40; k++) { const q = Q[Math.max(0, Math.min(Q.length - 1, j + k))], d = (q.x - v.pos[0]) ** 2 + (q.z - v.pos[2]) ** 2; if (d < md) { md = d; j = Math.max(0, Math.min(Q.length - 1, j + k)); } } const w = Q[Math.min(Q.length - 1, j + 6 + Math.round(v.velocita * .6))], dx = w.x - v.pos[0], dz = w.z - v.pos[2], a = Math.atan2(dx * v.R[0] + dz * v.R[2], dx * v.R[6] + dz * v.R[8]);
      va(m, v, { sterzo: a > .06 ? -1 : a < -.06 ? 1 : 0, gas: 1, freno: 0 }); s += PASSO; if (v.marcia !== prima) { if (v.marcia > prima) salita = s; else if (s - salita < 2.2 && v.marcia > 0) su++; prima = v.marcia; } } T += s; }
  ok('il cambio non balla con il gas a fondo', su / T * 60 < 1.6, `${su} volte in ${f(T, 0)} s`); }

// 4. rettilineo d'asfalto a tavoletta, freccia sì/no con un quarto di secondo di ritardo
{ let peggio = 0, fuori = 0; const B = []; for (let g = 0; g < 8; g++) { const m2 = await creaFisica(initJolt, pianoDiProva(0)), a = crea(m2, o.mezzo, 0, 0, 0); for (let i = 0; i < 60; i++) va(m2, a, { sterzo: 0, gas: 0, freno: 0 }); lancia(m2, a, pesante ? 50 : 90 + g * 8); a.leggi(); const coda = []; let max = 0, st = 0, resta = 0; a.corpo.SetAngularVelocity(new m2.J.Vec3(0, (g % 2 ? 1 : -1) * .10, 0));
    for (let i = 0; i < 9 / PASSO; i++) { const beta = Math.atan2(a.vel[0] * a.R[0] + a.vel[2] * a.R[2], Math.max(3, a.velocita)); max = Math.max(max, Math.abs(beta)); coda.push(Math.atan2(a.R[6], a.R[8]) + a.pos[0] / 45); const e = coda.length > 30 ? coda[coda.length - 31] : 0; if ((resta -= PASSO) < 0) { st = e > .035 ? 1 : e < -.035 ? -1 : 0; resta = .16; } va(m2, a, { sterzo: st, gas: 1, freno: 0 }); if (Math.abs(a.pos[0]) > 9) { fuori++; break; } } B.push(max * 57.3); }
  B.sort((x, y) => x - y); peggio = B[B.length - 1]; ok('rettilineo a tavoletta con piccole correzioni', fuori <= 1 && B[4] < 20, `sbandata di solito ${f(B[4], 0)}°, al massimo ${f(peggio, 0)}°, fuori ${fuori} volte su 8`); }
console.log(ko ? `${ko} PROBLEMI` : 'tutto bene'); process.exit(ko ? 1 : 0);
