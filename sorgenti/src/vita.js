// La vita di chi gioca: quella a piedi e la salute del mezzo, tutte e due da 0 a 1. Morire non esiste: a zero chi collega fa buio, riporta al fuoco più vicino e chiama piena().
export const QUIETE = 6, RISALE = .03, RISALE_FUOCO = .15, MASSA_MEDIA = 1700;
const num = (x, d) => Number.isFinite(x) ? x : d;
export class Vita {
  constructor() { this.piena(); }
  /** Tutto a posto: dopo il buio, o quando comincia un livello */
  piena() { this.piede = this.mezzo = 1; this.quieto = 99; this.finita = null; }
  /** Un colpo. chi: 'piedi' o 'mezzo'; massa del mezzo in kg: i pesanti sentono poco, la moto molto. -> finita */
  colpo(chi, danno, massa) {
    danno = num(danno, 0); if (this.finita || danno <= 0) return this.finita; const k = chi === 'piedi' ? 'piede' : 'mezzo'; if (k === 'mezzo') danno /= Math.sqrt(Math.max(50, num(massa, MASSA_MEDIA)) / MASSA_MEDIA);
    this[k] = Math.max(0, this[k] - danno); this.quieto = 0; if (this[k] < 1e-6) { this[k] = 0; this.finita = chi === 'piedi' ? 'piedi' : 'mezzo'; } return this.finita;
  }
  /** Dopo sei secondi senza colpi si risale piano; vicino a un fuoco subito e in fretta. A zero si aspetta piena() */
  passo(dt, vicinoFuoco) {
    this.quieto += dt; if (this.finita) return; const k = (vicinoFuoco ? RISALE_FUOCO : this.quieto > QUIETE ? RISALE : 0) * dt;
    if (k) { if (this.piede < 1) this.piede = Math.min(1, this.piede + k); if (this.mezzo < 1) this.mezzo = Math.min(1, this.mezzo + k); }
  }
}
