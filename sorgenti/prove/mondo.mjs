// Il mondo intero senza grafica, per le prove: terreno, massi, bidoni, relitti e luoghi. E un pilota automatico.
import initJolt from 'jolt-physics'; import * as T from 'three';
import { Terreno } from '../src/terreno.js'; import { creaFisica } from '../src/fisica.js'; import { Veicolo } from '../src/veicolo.js'; import { Arredo } from '../src/suolo_grafica.js'; import { Posti } from '../src/posti.js'; import { LAVORI } from '../src/lavoro.js'; import { PASSO } from '../src/parametri.js'; import { mezzo } from '../src/mezzi/tutti.js';
export { initJolt, PASSO };
/** --chiave valore fra gli argomenti, il resto in _ */
export const opzioni = base => { const o = { ...base, _: [] }, a = process.argv.slice(2); while (a.length) { const x = a.shift(); if (x.startsWith('--')) o[x.slice(2)] = a.shift(); else o._.push(x); } return o; };
export async function mondo() {
  const t = new Terreno(), m = await creaFisica(initJolt, t), scena = new T.Scene(), tex = { cespugli: null, lamiera: null, sbuffi: null };
  new Arredo(t, { col: { value: null }, nor: { value: null } }, tex, scena, m); const posti = new Posti({ terreno: t, scena, fisica: m, tex, squadra: null, G: LAVORI.luoghi(), ao: {}, trovati: new Set() }); m.sis.OptimizeBroadPhase();
  return { t, m, posti, J: m.J };
}
export const crea = (m, id, x, z, rot, y) => new Veicolo(m, mezzo(id).P, x, z, rot, y);
/** Dà al mezzo una velocità in avanti, con le ruote che già girano */
export const lancia = (m, v, kmh) => { const k = kmh / 3.6; v.corpo.SetLinearVelocity(new m.J.Vec3(v.R[6] * k, v.R[7] * k, v.R[8] * k)); for (const o of v.ruote) o.omega = k / o.r; v.marcia = kmh > 75 ? 2 : 1; if (v.P.moto) v.giriRad = k / v.rm * v.P.cambio.rapporti[v.marcia - 1] * v.P.cambio.finale; }; // la moto ha un motore leggero: con i giri al minimo la ruota dietro si bloccherebbe
export const va = (m, v, c) => { m.urti.length = 0; v.passo(PASSO, c); m.avanza(PASSO); };

/** Segue una fila di punti { x, z, tx, tz, w } come farebbe chi gioca: freccia sì/no, gas e freno. arrivato(): quando smettere.
 *  -> { ok, T, vmax, colpi, aria, su, riprese, medie } */
export function pilota(m, v, P, { chiuso = false, da = 0, ritmo = 1, tempo = 420, arrivato } = {}) {
  const n = P.length, id = i => chiuso ? (i + n) % n : Math.max(0, Math.min(n - 1, i)), o = { ok: false, T: 0, vmax: 0, colpi: 0, aria: 0, su: 1, riprese: 0, per: [[], [], [], [], []], t100: null, passi: 0 }, r0 = v.nRiprese; let j = da, fermo = 0, giro = false, giu = 0;
  while (o.T < tempo) {
    let md = 1e9, jj = j; for (let k = -10; k < 60; k++) { const q = P[id(j + k)], d = (q.x - v.pos[0]) ** 2 + (q.z - v.pos[2]) ** 2; if (d < md) { md = d; jj = id(j + k); } } if (chiuso && jj < 50 && j > n - 200) giro = true; j = jj;
    if (chiuso ? giro : arrivato ? arrivato() : j >= n - 6) { o.ok = true; break; }
    const vv = Math.max(4, v.velocita), w = P[id(j + 5 + Math.round(vv * .55))], dx = w.x - v.pos[0], dz = w.z - v.pos[2], a = Math.atan2(dx * v.R[0] + dz * v.R[2], dx * v.R[6] + dz * v.R[8]);
    let cur = 0; for (let k = 5; k < 70; k += 5) { const p = P[id(j + k)], q = P[id(j + k + 12)]; cur = Math.max(cur, Math.abs(p.tx * q.tz - p.tz * q.tx) / 12 * Math.max(.3, 1 - k / 160)); }
    const s = P[j].w || [0, 1, 0, 0], mu = s[0] * .98 + s[1] * .7 + s[2] * .5 + s[3] * .8, fine = chiuso ? 99 : Math.sqrt(2 * 3 * Math.max(4, n - j)), vt = Math.min(48, Math.sqrt(mu * 9.81 * .72 / Math.max(cur, .0012)), fine) * ritmo;
    // se si ferma contro qualcosa prova come una persona: un po' indietro, poi riparte
    fermo = v.kmh < 3 && o.T > 3 ? fermo + PASSO : v.kmh > 8 ? 0 : fermo; const indietro = fermo > 2.5; if (fermo > 5) fermo = 0;
    va(m, v, indietro ? { sterzo: a > 0 ? 1 : -1, gas: 0, freno: 1 } : { sterzo: a > .05 ? -1 : a < -.05 ? 1 : 0, gas: v.velocita < vt ? 1 : 0, freno: v.velocita > vt * 1.12 ? .6 : 0 });
    m.urti.forEach(u => { if (u.nuovo && u.vn > 1.5) o.colpi++; }); o.T += PASSO; o.passi++; if (o.t100 === null && v.kmh >= 100) o.t100 = o.T; o.vmax = Math.max(o.vmax, v.kmh); if (v.ruote.every(q => !q.aTerra)) o.aria += PASSO; o.su = Math.min(o.su, v.R[4]); o.per[s.indexOf(Math.max(...s))].push(v.kmh);
    const cm = v.corpo.GetCenterOfMassPosition(), cx = cm.GetX(), cz = cm.GetZ(); if (!isFinite(cx) || (giu = cm.GetY() < m.t.altezza(cx, cz) - .4 ? giu + PASSO : 0) > .5) { o.sotto = true; break; } // il baricentro: l'origine è sotto la pancia, e con il mezzo su un fianco può finire nel terreno. Contro una parete ripida può entrarci per un attimo: conta solo se ci resta
  }
  o.riprese = v.nRiprese - r0; o.pos = v.pos.map(x => +x.toFixed(0)); return o;
}
export const riga = o => `${o.T.toFixed(0)} s, max ${o.vmax.toFixed(0)} km/h, in volo ${o.aria.toFixed(1)} s, inclinazione max ${(Math.acos(Math.min(1, o.su)) * 57.3).toFixed(0)}°, colpi ${o.colpi}, rimessa in strada ${o.riprese}${o.sotto ? ', SOTTO TERRA' : ''}, fine a ${o.pos}`;
