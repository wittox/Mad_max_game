// Dove stanno le bestie: sempre negli stessi posti (numeri a caso con seme). Niente three.js.
import { caso } from '../rumore.js';
/** Le scocche che i paguri portano sul dorso */
export const SCOCCHE = ['utilitaria', 'taxi', 'furgone', 'pattuglia', 'campagna', 'coupe'];
/** Quanto spazio occupa ogni cosa lungo le strade (raggio, metri) */
export const POSTO = { autobus: 6, relitto: 2.8, furgone: 3, utilitaria: 2.5, pattuglia: 2.8, campagna: 2.8, coupe: 2.8, serbatoio: 4.5, container: 4.5, officina: 6, cartellone: 3, guardrail: 2.2, barriera: 2.6, copertoni: 1.6, traliccio: 1.6, totem: .8, cartello: .5, pompa: .8, bibite: .9, falo: .8, lampione: .4, lampione_rotto: 1.2, soccorso: .5, semaforo: .5, rampa: 5.5 };
const RELITTI = new Set(['autobus', 'relitto', 'furgone', 'utilitaria', 'pattuglia', 'campagna', 'coupe']);
export const TANA_MADRE = { x: 1480, z: 1480, r: 330 };
/** Metà carreggiata: distanza() e i punti delle strade misurano dal centro */
const META = 4;

/** Vero dove la sabbia è alta abbastanza per nuotarci sotto: niente asfalto, roccia, sale o strade non di sabbia */
export function profonda(t, x, z, o = [0, 0, 0, 0, 0]) { t.superficie(x, z, o); return o[2] > .72 && t.normale(x, z)[1] > .72; }

/** t: Terreno. -> [{ tipo, x, z, rot, seme, r, scocca? }] */
export function creaTane(t) {
  const r = caso(90210), tane = [], P0 = t.percorso[8], ip = Math.hypot, rampe = t.oggetti.filter(q => q.tipo === 'rampa');
  const corsia = (x, z) => rampe.some(q => { const c = Math.cos(q.rot), s = Math.sin(q.rot), dx = x - q.x, dz = z - q.z, b = dx * s + dz * c; return Math.abs(dx * c - dz * s) < 7.5 && b > -50 && b < 172; });
  const lontano = (x, z, m) => t.posti.every(p => ip(x - p.x, z - p.z) > p.raggio + m), sgombro = (x, z, m) => t.rocce.every(q => ip(x - q.x, z - q.z) > q.g * 1.3 + m) && t.oggetti.every(q => ip(x - q.x, z - q.z) > (POSTO[q.tipo] ?? 2) + m) && t.pali.every(q => ip(x - q.x, z - q.z) > m) && t.archi.every(a => ip(x - a.x, z - a.z) > a.largo * .5 + 6);
  const M = t.meta - 60, buono = (x, z, pende, libero) => Math.abs(x) < M && Math.abs(z) < M && ip(x - P0.x, z - P0.z) > 250 && t.normale(x, z)[1] > pende && !corsia(x, z) && sgombro(x, z, libero), solo = (tipo, x, z, m) => tane.every(q => q.tipo !== tipo || ip(q.x - x, q.z - z) > m), metti = (tipo, x, z, op) => tane.push({ n: tane.length, tipo, x, z, rot: r() * 6.283, seme: r(), r: 0, ...op });
  // paguri: sembrano relitti a bordo strada, uno ogni 450 metri circa
  for (const s of t.strade) { const pt = s.pt, L = pt.length; if (s.nome === 'sosta' || L < 200) continue; const n = Math.max(1, Math.round((pt[L - 1].l || L) / 450));
    for (let k = 0; k < n; k++) for (let v = 0; v < 160; v++) { const i = Math.min(L - 1, Math.max(0, ((k + .5 + (r() - .5) * .55) * L / n) | 0)), p = pt[i], bordo = 6 + r() * 6, l = (r() < .5 ? -1 : 1) * (META + bordo), x = p.x + p.tz * l, z = p.z - p.tx * l, d = t.distanza(x, z) - META;
      if (d < 5.8 || d > 12.4 || !lontano(x, z, 25) || !buono(x, z, .92, 2.6) || !solo('paguro', x, z, 230)) continue;
      metti('paguro', x, z, { rot: Math.atan2(p.tx, p.tz) + (r() < .5 ? Math.PI : 0) + (r() - .5) * 1.1, scocca: SCOCCHE[r() * SCOCCHE.length | 0] }); break; } }
  // pulci: un nido accanto ai relitti isolati, e quattro nella città sepolta
  const nido = (x, z, m, casa) => { for (let v = 0; v < 24; v++) { const a = r() * 6.283, e = m + r() * 5, X = x + Math.sin(a) * e, Z = z + Math.cos(a) * e; if ((casa || t.distanza(X, Z) > META + 5 && lontano(X, Z, 25)) && buono(X, Z, .9, casa ? .6 : 1.6)) { metti('pulci', X, Z, { n0: 5 + (r() * 4 | 0), casa: !!casa }); return true; } } return false; };
  const C = t.posti.find(p => p.id === 'citta'); if (C) for (let k = 0; k < 4; k++) { const a = C.rot + .8 + k * 1.55, d = C.raggio * (k % 2 ? .82 : 1.02); nido(C.x + Math.sin(a) * d, C.z + Math.cos(a) * d, 0, true); }
  for (const q of t.oggetti) if (RELITTI.has(q.tipo) && solo('pulci', q.x, q.z, 620) && solo('paguro', q.x, q.z, 90)) nido(q.x, q.z, 5, false);
  // murene: in mezzo a un campo di sabbia alta largo almeno un centinaio di metri
  const o = [0, 0, 0, 0, 0], campo = (x, z, R) => { let q = 0; for (let k = 0; k < 24; k++) { const a = k * 2.4, d = R * Math.sqrt((k + .5) / 24); if (profonda(t, x + Math.sin(a) * d, z + Math.cos(a) * d, o)) q++; } return q / 24; };
  const S = t.punti.filter(p => profonda(t, p.x, p.z, o)); // prima vicino alle strade di sabbia, dove si passa, poi dappertutto
  for (let k = 0; k < 9000; k++) { let x = (r() - .5) * 2 * M, z = (r() - .5) * 2 * M; if (k < 1500 && S.length) { const p = S[r() * S.length | 0], l = (r() < .5 ? -1 : 1) * (22 + r() * 30); x = p.x + p.tz * l; z = p.z - p.tx * l; } if (!profonda(t, x, z, o) || !solo('murena', x, z, 270) || ip(x - TANA_MADRE.x, z - TANA_MADRE.z) < 300 || !lontano(x, z, 45) || ip(x - P0.x, z - P0.z) < 320 || campo(x, z, 62) < (k < 1500 ? .75 : .9)) continue; metti('murena', x, z, { r: 62 }); }
  metti('madre', TANA_MADRE.x, TANA_MADRE.z, { r: TANA_MADRE.r });
  return tane;
}
/** La mappa a parole: quante per tipo e quanto distano dalla strada */
export function contaTane(t, tane) { const o = {}; for (const q of tane) { const k = o[q.tipo] || (o[q.tipo] = { quante: 0, strada: 0, vicina: 1e9 }); let d = t.distanza(q.x, q.z); if (d >= 99) for (const p of t.punti) d = Math.min(d === 99 ? 1e9 : d, Math.hypot(p.x - q.x, p.z - q.z)); d = Math.max(0, d - META); k.quante++; k.strada += d; k.vicina = Math.min(k.vicina, d); } for (const k in o) o[k].strada /= o[k].quante; return o; }
