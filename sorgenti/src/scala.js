// Risoluzione automatica: se i fotogrammi sono lenti si disegna meno fitto, se c'è margine si risale.
// Prima due passi piccoli; se non cambia niente si assaggia il minimo. Se nemmeno quello aiuta (telefono bloccato
// a 30 fps dal risparmio energetico, o lento per altri motivi) la nitidezza torna com'era e per un po' non si riprova.
export const MINIMA = .55;
const LENTO = 19.5, SVELTO = 17.2, SERVE = .9;
export class ScalaAuto {
  constructor() { this.azzera(); }
  azzera() { Object.assign(this, { scala: 1, media: 16.7, t: 0, da: 1.2, q: [], base: null, n: 0, assaggio: false, buona: 0, tetto: 1, tettoFino: 0, ferma: 0, pausa: 60 }); }
  riposo() { const p = this.pausa; this.pausa = Math.min(240, p * 2); return this.t + p; }
  /** ms: durata dell'ultimo fotogramma. Restituisce true se la scala è cambiata. */
  passo(ms) {
    this.t += ms / 1000; if (this.t < this.da) return false; this.q.push(ms); if (this.t < this.da + 1.2 || this.q.length < 12) return false;
    // contano quanti fotogrammi sono lenti, non la media: uno scatto isolato non deve sfocare tutto
    const q = this.q.sort((a, b) => a - b), N = q.length, lento = q[Math.floor(N * .7)] > LENTO, svelto = q[Math.floor(N * .9)] < SVELTO, k = Math.ceil(N * .9); let m = 0; for (let i = 0; i < k; i++) m += q[i] / k;
    const prima = this.scala; this.media = m; this.q = []; if (this.t > this.tettoFino) this.tetto = 1;
    if (this.assaggio) {
      this.assaggio = false; if (m < this.base.m * SERVE) this.buona = this.scala; else { this.scala = this.base.scala; this.ferma = this.riposo(); }
      this.base = null; this.n = 0;
    } else if (lento) {
      if (this.buona && this.scala > this.buona) { this.scala = this.tetto = this.buona; this.tettoFino = this.riposo(); } // l'ultima salita era di troppo
      else if (this.t > this.ferma && this.scala > MINIMA) {
        if (!this.base || m < this.base.m * SERVE) { this.base = { m, scala: this.scala }; this.n = 0; }
        if (this.n++ < 2) this.scala = Math.max(MINIMA, this.scala * .88); else { this.scala = MINIMA; this.assaggio = true; }
      }
    } else if (svelto) { this.base = null; this.n = 0; this.buona = this.scala; if (this.scala < this.tetto) this.scala = Math.min(this.tetto, this.scala * 1.08); }
    this.da = this.t + (this.scala !== prima ? .5 : 0); return this.scala !== prima;
  }
}
