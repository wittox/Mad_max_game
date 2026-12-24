// Fa fare i conti lunghi ad altri processori, così la pagina non si blocca. Se il browser non lo permette li fa qui, uno alla volta.
import { LAVORI } from './lavoro.js';
export class Squadra {
  constructor(testo, quanti = 2) {
    this.n = 0; this.attesa = new Map(); this.w = []; this.url = null;
    if (testo && typeof Worker !== 'undefined') try { this.url = URL.createObjectURL(new Blob([testo], { type: 'text/javascript' })); for (let i = 0; i < quanti; i++) this.assumi(); } catch (e) { console.warn('conti in questa pagina:', e); this.url = null; this.w = []; }
  }
  assumi() { const w = new Worker(this.url); w.carico = 0; w.onmessage = e => this.risposta(w, e.data); w.onerror = e => { if (e.preventDefault) e.preventDefault(); this.guasto(w); }; this.w.push(w); return w; }
  /** Fa un lavoro: promessa del risultato. avanza(0..1) dice a che punto è; peso: quanto è lungo, per dividerselo bene. */
  fai(cosa, dato, avanza, peso = 1) {
    const n = ++this.n; return new Promise((ok, no) => {
      const l = { n, cosa, dato, avanza, ok, no, peso }; let w = null; if (this.url) try { w = this.w.length ? this.w.reduce((a, b) => b.carico < a.carico ? b : a) : this.assumi(); } catch { this.url = null; }
      if (!w) return this.qui(l); l.w = w; w.carico += peso; this.attesa.set(n, l); w.postMessage({ n, cosa, dato });
    });
  }
  qui(l) { this.coda = (this.coda || Promise.resolve()).then(() => new Promise(r => setTimeout(r, 0))).then(() => { try { l.ok(LAVORI[l.cosa](l.dato, l.avanza || (() => {}))); } catch (e) { l.no(e); } }); }
  risposta(w, m) { const l = this.attesa.get(m.n); if (!l) return; if (m.p !== undefined) { if (l.avanza) l.avanza(m.p); return; } this.attesa.delete(m.n); w.carico -= l.peso; if (m.errore) l.no(new Error(m.errore)); else l.ok(m.r); if (this.riposa && !w.carico) this.congeda(); }
  guasto(w) { this.url = null; this.w = this.w.filter(x => x !== w); w.terminate(); for (const [n, l] of this.attesa) if (l.w === w) { this.attesa.delete(n); this.qui(l); } }
  /** Finito l'avvio: chi non ha niente da fare va a casa e libera la memoria; se serve se ne chiama un altro. */
  congeda() { this.riposa = true; this.w = this.w.filter(w => { if (w.carico) return true; w.terminate(); return false; }); }
}
