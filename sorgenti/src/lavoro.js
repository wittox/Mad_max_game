// I conti lunghi: mappa, modelli, suoni. Restituiscono solo dati semplici, così possono girare in un altro processo (vedi squadra.js).
import { genera } from './terreno.js';
import { stratoSale } from './sale.js';
import { tuttiISuoni, voceDi, strumenti } from './suono.js'; import { suoniArmi } from './suoni_armi.js'; import { suoniBestie } from './suoni_bestie.js';
import { mezzo } from './mezzi/tutti.js';
import { LUOGHI, OGGETTI } from './luoghi/tutti.js';
import { CORPI } from './pilota/corpi.js';
import { alleggerisci } from './leggero.js';
import { BESTIE } from './mostri/tutti.js';
import { FORME, INMANO, COLPI, cassa } from './armi/forme.js';
const M = g => g && alleggerisci(g, 'mezzo');
export const LAVORI = {
  terreno: (_, avanza) => genera(avanza),
  sale: M => stratoSale(M),
  suoni: () => tuttiISuoni(),
  voce: id => voceDi(id),
  suoniNuovi: () => ({ ...suoniArmi(), ...suoniBestie() }), // armi e bestie: dopo l'avvio
  strumenti: () => strumenti(), // gli arnesi della musica: solo quando la si chiede
  mezzo: id => { const d = mezzo(id); return { corpo: M(d.corpo()), vetri: d.vetri ? d.vetri() : null, ruote: d.ruote.map(f => M(f())), mozzi: (d.mozzi || []).map(f => f && M(f())), ...(d.manubrio && { manubrio: M(d.manubrio.corpo()) }), ...(d.cavalletto && { cavalletto: d.cavalletto.corpo() }) }; },
  pilota: id => CORPI[id](),
  luoghi: () => ({ luoghi: Object.fromEntries(Object.entries(LUOGHI).map(([k, l]) => [k, alleggerisci(l.corpo(), 'luogo')])), oggetti: Object.fromEntries(Object.entries(OGGETTI).map(([k, l]) => [k, alleggerisci(l.corpo(), 'oggetto')])) }),
  /** Bestie e armi: si chiedono DOPO l'avvio del gioco, quando la squadra non ha altro da fare. { tipo: { parte: forma | { donatore: forma } } } */
  bestie: () => Object.fromEntries(Object.entries(BESTIE).map(([k, b]) => [k, Object.fromEntries(Object.entries(b.parti).map(([n, p]) => [n, p.forme ? Object.fromEntries(Object.entries(p.forme).map(([d, f]) => [d, M(f())])) : M(p.forma())]))])),
  /** { montate: { arma: { base, forca, torre, mobile: { nome } } }, aMano: { arma }, schiena: { arma }, colpi: { nome }, cassa } */
  armi: () => ({ montate: Object.fromEntries(Object.entries(FORME).map(([k, f]) => [k, { base: f.base ? M(f.base()) : null, forca: f.forca ? M(f.forca()) : null, torre: f.torre ? M(f.torre()) : null, mobile: Object.fromEntries(Object.entries(f.mobile || {}).map(([n, m]) => [n, M(m.forma())])) }])), aMano: Object.fromEntries(Object.entries(INMANO).map(([k, f]) => [k, M(f.forma())])), schiena: Object.fromEntries(Object.entries(INMANO).filter(([, f]) => f.schiena).map(([k, f]) => [k, M(f.schiena())])), colpi: Object.fromEntries(Object.entries(COLPI).map(([k, f]) => [k, M(f())])), cassa: cassa ? M(cassa()) : null }),
};
