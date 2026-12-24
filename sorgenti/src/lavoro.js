// I conti lunghi: mappa, modelli, suoni. Restituiscono solo dati semplici, così possono girare in un altro processo (vedi squadra.js).
import { genera } from './terreno.js';
import { stratoSale } from './sale.js';
import { tuttiISuoni, voceDi } from './suono.js';
import { mezzo } from './mezzi/tutti.js';
import { LUOGHI, OGGETTI } from './luoghi/tutti.js';
import { CORPI } from './pilota/corpi.js';
export const LAVORI = {
  terreno: (_, avanza) => genera(avanza),
  sale: M => stratoSale(M),
  suoni: () => tuttiISuoni(),
  voce: id => voceDi(id),
  mezzo: id => { const d = mezzo(id); return { corpo: d.corpo(), vetri: d.vetri ? d.vetri() : null, ruote: d.ruote.map(f => f()), mozzi: (d.mozzi || []).map(f => f && f()) }; },
  pilota: id => CORPI[id](),
  luoghi: () => ({ luoghi: Object.fromEntries(Object.entries(LUOGHI).map(([k, l]) => [k, l.corpo()])), oggetti: Object.fromEntries(Object.entries(OGGETTI).map(([k, l]) => [k, l.corpo()])) }),
};
