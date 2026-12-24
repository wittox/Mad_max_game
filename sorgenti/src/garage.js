// Il garage: quali mezzi sono stati trovati, quale si guida, dove cercare gli altri, e la mappa.
import { MEZZI, DOVE, SCHEDA } from './mezzi/tutti.js';
import { PILOTI } from './pilota/tutti.js';
const CHIAVE = 'ruggine.garage', MAPPA = 4; // MAPPA: da aumentare quando cambiano strade o posti, così nessuno riparte dentro un muro
const $ = id => document.getElementById(id);

export class Garage {
  constructor() { // dalla memoria si prende solo ciò che ha senso
    let s; try { s = JSON.parse(localStorage.getItem(CHIAVE)); } catch { /* memoria non disponibile */ }
    const noti = new Set(MEZZI.map(m => m.id)), primo = MEZZI[0].id; this.trovati = new Set([primo, ...(s && Array.isArray(s.trovati) ? s.trovati.filter(i => noti.has(i)) : [])]); this.ora = s && this.trovati.has(s.ora) ? s.ora : primo;
    this.posto = s && s.mappa === MAPPA && Array.isArray(s.posto) && s.posto.length === 3 && s.posto.every(Number.isFinite) && Math.abs(s.posto[0]) < 990 && Math.abs(s.posto[1]) < 990 ? s.posto : null; this.dentro = !!(s && s.dentro === true); this.visto = !!(s && s.visto === true); this.sceso = !!(s && s.sceso === true); this.pilota = s && PILOTI.some(q => q.id === s.pilota) ? s.pilota : PILOTI[0].id;
  }
  salva() { try { localStorage.setItem(CHIAVE, JSON.stringify({ trovati: [...this.trovati], ora: this.ora, posto: this.posto, mappa: MAPPA, dentro: this.dentro, visto: this.visto, sceso: this.sceso, pilota: this.pilota })); } catch { /* memoria non disponibile */ } }
  /** Chi cammina lontano dal suo mezzo lo può chiamare (le regole vere le mette il gioco) */
  lontano() { return false; }
  /** Dove si è fermato chi gioca, per ripartire da lì la prossima volta */
  segna(posto, dentro) { this.posto = posto.map(x => Math.round(x * 100) / 100); this.dentro = dentro; this.salva(); }
  usa(id) { this.arriva = null; this.trovati.add(id); this.ora = id; this.salva(); this.carte(); }
  get conto() { return `${this.trovati.size} di ${MEZZI.length}`; }
  /** immagini: una per mezzo; terreno: per la mappa; alScegli(id): toccato un mezzo trovato; alPannello(aperto) */
  pannello({ immagini, terreno, alScegli, alPannello, volti = {}, alPilota }) {
    this.t = terreno; this.alPannello = alPannello; const L = $('mezzi'); this.el = {};
    for (const m of MEZZI) {
      const b = document.createElement('button'), i = new Image(), n = document.createElement('b'), s = document.createElement('small'); if (immagini[m.id]) i.src = immagini[m.id]; i.alt = ''; i.draggable = false; b.append(i, n, s); L.append(b); this.el[m.id] = { b, n, s };
      b.onclick = () => { if (!this.trovati.has(m.id)) return; if (m.id === this.ora && !this.lontano()) return this.chiudi(); this.arriva = m.id; this.carte(); alScegli(m.id); }; // il garage si chiude da solo quando il mezzo è pronto
    }
    // chi guida: due volti in alto
    const mostra = () => { for (const b of $('piloti').children) b.setAttribute('aria-pressed', b.dataset.id === this.pilota); }; for (const q of PILOTI) { const b = document.createElement('button'), i = new Image(); b.dataset.id = q.id; b.setAttribute('aria-label', 'Guida ' + q.nome); if (volti[q.id]) i.src = volti[q.id]; i.alt = ''; i.draggable = false; b.append(i, q.nome); $('piloti').append(b); b.onclick = () => { if (q.id === this.pilota) return; this.pilota = q.id; this.salva(); mostra(); alPilota && alPilota(q.id); }; } mostra();
    this.carte(); const f = document.createElement('canvas'), N = this.N = Math.round(Math.sqrt(terreno.d.mappa.length / 4)); f.width = f.height = N; f.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(terreno.d.mappa), N, N), 0, 0); this.fondo = f;
    $('officina').onclick = e => { if (e.detail) $('officina').blur(); if ($('garage').hidden) this.apri(); else this.chiudi(); }; $('esci').onclick = () => this.chiudi();
  }
  carte() { if (!this.el) return; for (const m of MEZZI) { const { b, n, s } = this.el[m.id], t = this.trovati.has(m.id); b.classList.toggle('ignoto', !t); b.classList.toggle('arriva', m.id === this.arriva); b.setAttribute('aria-pressed', m.id === (this.arriva || this.ora)); b.setAttribute('aria-disabled', !t); n.textContent = t ? m.nome : '?'; s.textContent = m.id === this.arriva ? 'Arriva…' : m.id === this.ora && this.lontano() ? 'Tocca: arriva qui' : t ? SCHEDA[m.id] || '' : DOVE[m.id] || ''; } $('conto').textContent = this.conto; }
  apri() { if (!$('pannello').hidden) $('chiudi').click(); $('garage').hidden = false; this.alPannello(true); this.carte(); this.mappa(); }
  chiudi() { if ($('garage').hidden) return; $('garage').hidden = true; if (this.arriva) { this.arriva = null; this.carte(); } this.alPannello(false); }
  /** dove(): [x, z, direzione] di chi guida */
  mappa() {
    const cv = $('mappa'), S = cv.width, c = cv.getContext('2d'), M = this.t.meta, pt = (x, z) => [(M - x) / (2 * M) * S, (M - z) / (2 * M) * S]; c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingQuality = 'high'; c.drawImage(this.fondo, 0, 0, S, S);
    for (const p of this.t.posti) { if (!this.trovati.has(p.mezzo)) continue; const [a, b] = pt(p.x, p.z); c.beginPath(); c.arc(a, b, S * .013, 0, 7); c.fillStyle = '#c4622d'; c.fill(); c.lineWidth = S * .005; c.strokeStyle = '#ffeccb'; c.stroke(); }
    const q = this.auto && this.auto(); if (q) { const [a, b] = pt(...q), g = S * .021; c.beginPath(); c.roundRect(a - g, b - g * 1.35, g * 2, g * 2.7, g * .6); c.fillStyle = '#fff3d6'; c.fill(); c.lineWidth = S * .008; c.strokeStyle = '#1a110b'; c.stroke(); c.fillStyle = '#c4622d'; c.fillRect(a - g * .6, b - g * .35, g * 1.2, g * .9); } // a piedi: l'auto lasciata
    const [x, z, r] = this.dove(), [a, b] = pt(x, z), g = S * .030; c.translate(a, b); c.rotate(-r); c.beginPath(); c.moveTo(0, -g); c.lineTo(g * .68, g * .75); c.lineTo(0, g * .36); c.lineTo(-g * .68, g * .75); c.closePath(); c.lineJoin = 'round'; c.lineWidth = S * .010; c.strokeStyle = '#1a110b'; c.stroke(); c.fillStyle = '#fff3d6'; c.fill();
  }
}
