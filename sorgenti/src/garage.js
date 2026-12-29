// Il garage: quali mezzi sono stati trovati, quale si guida, dove cercare gli altri, e la mappa.
import { MEZZI, DOVE, SCHEDA, LUOGHI } from './mezzi/tutti.js';
import { PILOTI } from './pilota/tutti.js';
import { AMANO } from './armi/elenco.js'; import { T, scrivi, etichetta } from './lingua.js';
const CHIAVE = 'ruggine.garage', MAPPA = 5; // MAPPA: da aumentare quando cambiano strade o posti, così nessuno riparte dentro un muro
const $ = id => document.getElementById(id);

export class Garage {
  constructor() { // dalla memoria si prende solo ciò che ha senso
    let s; try { s = JSON.parse(localStorage.getItem(CHIAVE)); } catch { /* memoria non disponibile */ }
    const noti = new Set(MEZZI.map(m => m.id)), primo = MEZZI[0].id; this.trovati = new Set([primo, ...(s && Array.isArray(s.trovati) ? s.trovati.filter(i => noti.has(i)) : [])]); this.ora = s && this.trovati.has(s.ora) ? s.ora : primo;
    this.posto = s && s.mappa === MAPPA && Array.isArray(s.posto) && (s.posto.length === 3 || s.posto.length === 4) && s.posto.every(Number.isFinite) && Math.abs(s.posto[0]) < 1980 && Math.abs(s.posto[1]) < 1980 ? s.posto : null; const w = s && s.piede; this.piede = this.posto && Array.isArray(w) && w.length === 4 && w.every(Number.isFinite) && Math.abs(w[0]) < 1980 && Math.abs(w[2]) < 1980 && Math.abs(w[1]) < 400 ? w : null; this.dentro = !!(s && s.dentro === true); this.visto = !!(s && s.visto === true); this.sceso = !!(s && s.sceso === true); this.pilota = s && PILOTI.some(q => q.id === s.pilota) ? s.pilota : PILOTI[0].id;
    this.armi = new Set([AMANO[0], ...(s && Array.isArray(s.armi) ? s.armi.filter(a => AMANO.includes(a)) : [])]); this.arma = s && this.armi.has(s.arma) ? s.arma : AMANO[0]; this.bestie = s && Number.isFinite(s.bestie) ? Math.max(0, Math.round(s.bestie)) : 0; this.sparato = !!(s && s.sparato === true); this.sparatoP = !!(s && s.sparatoP === true); this.investito = !!(s && s.investito === true); this.storia = !!(s && s.storia === true); this.visioni = s && Number.isFinite(s.visioni) ? s.visioni : 0; // le armi trovate, le bestie uccise, se si sa già sparare (alla guida, a piedi) e investire, se si è visto il filmato
  }
  salva() { try { localStorage.setItem(CHIAVE, JSON.stringify({ trovati: [...this.trovati], ora: this.ora, posto: this.posto, piede: this.piede, mappa: MAPPA, dentro: this.dentro, visto: this.visto, sceso: this.sceso, pilota: this.pilota, armi: [...this.armi], arma: this.arma, bestie: this.bestie, sparato: this.sparato, sparatoP: this.sparatoP, investito: this.investito, storia: this.storia, visioni: this.visioni })); } catch { /* memoria non disponibile */ } }
  /** Chi cammina lontano dal suo mezzo lo può chiamare (le regole vere le mette il gioco) */
  lontano() { return false; }
  /** Dove si è fermato chi gioca, per ripartire da lì la prossima volta */
  segna(posto, dentro, piede = null) { const cm = q => q.map(x => Math.round(x * 100) / 100); this.posto = cm(posto); this.piede = piede && cm(piede); this.dentro = dentro; this.salva(); }
  usa(id) { this.arriva = null; this.trovati.add(id); this.ora = id; this.salva(); this.carte(); }
  get conto() { return T('{a} di {b}', { a: this.trovati.size, b: MEZZI.length }); }
  /** immagini: una per mezzo; terreno: per la mappa; alScegli(id): toccato un mezzo trovato; alPannello(aperto) */
  pannello({ immagini, terreno, alScegli, alPannello, volti = {}, alPilota }) {
    this.t = terreno; this.alPannello = alPannello; const L = $('mezzi'); this.el = {};
    for (const m of MEZZI) {
      const b = document.createElement('button'), i = new Image(), n = document.createElement('b'), s = document.createElement('small'); if (immagini[m.id]) i.src = immagini[m.id]; else i.style.visibility = 'hidden'; i.alt = ''; i.draggable = false; b.append(i, n, s); L.append(b); this.el[m.id] = { b, n, s };
      b.onclick = () => { if (!this.trovati.has(m.id)) return; if (m.id === this.ora && !this.lontano()) return this.chiudi(); this.arriva = m.id; this.carte(); alScegli(m.id); }; // il garage si chiude da solo quando il mezzo è pronto
    }
    // chi guida: due volti in alto
    const mostra = () => { for (const b of $('piloti').children) b.setAttribute('aria-pressed', b.dataset.id === this.pilota); }; for (const q of PILOTI) { const b = document.createElement('button'), i = new Image(); b.dataset.id = q.id; etichetta(b, 'Guida {nome}', { nome: () => T(q.nome) }); if (volti[q.id]) i.src = volti[q.id]; i.alt = ''; i.draggable = false; const n = document.createElement('span'); scrivi(n, q.nome); b.append(i, n); $('piloti').append(b); b.onclick = () => { if (q.id === this.pilota) return; this.pilota = q.id; this.salva(); mostra(); alPilota && alPilota(q.id); }; } mostra();
    this.carte(); const f = document.createElement('canvas'), N = this.N = Math.round(Math.sqrt(terreno.d.mappa.length / 4)); f.width = f.height = N; f.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(terreno.d.mappa), N, N), 0, 0); this.fondo = f;
    $('officina').onclick = e => { if (e.detail) $('officina').blur(); if ($('garage').hidden) this.apri(); else this.chiudi(); }; $('esci').onclick = () => $('garage').classList.contains('grande') ? this.ingrandisci(false) : this.chiudi();
    $('ingrandisci').onclick = e => { if (e.detail) $('ingrandisci').blur(); this.ingrandisci(!$('garage').classList.contains('grande')); }; addEventListener('resize', () => { if (!$('garage').hidden) this.mappa(); });
  }
  carte() { if (!this.el) return; for (const m of MEZZI) { const { b, n, s } = this.el[m.id], t = this.trovati.has(m.id); b.classList.toggle('ignoto', !t); b.classList.toggle('arriva', m.id === this.arriva); b.setAttribute('aria-pressed', m.id === (this.arriva || this.ora)); b.setAttribute('aria-disabled', !t); if (t) scrivi(n, m.nome); else { n.__t = null; n.textContent = '?'; } scrivi(s, m.id === this.arriva ? 'Arriva…' : m.id === this.ora && this.lontano() ? 'Tocca: arriva qui' : (t ? SCHEDA : DOVE)[m.id] || ''); } $('conto').textContent = this.conto; const c = $('s_cerca'); if (c) scrivi(c, this.trovati.size < MEZZI.length ? 'Cerca gli altri mezzi' : 'Gira dove vuoi'); }
  apri() { if (!$('pannello').hidden) $('chiudi').click(); $('garage').hidden = false; this.sotto(true); this.alPannello(true); this.carte(); this.ingrandisci(false); this.el[this.ora].b.focus({ preventScroll: true }); }
  /** Con il garage davanti, i bottoni coperti non si raggiungono con Tab */
  sotto(si) { for (const n of ['alto', 'comandi']) $(n).inert = si; }
  /** La mappa a tutto schermo, con i nomi dei posti: sul telefono è l'unico modo di leggerla bene */
  ingrandisci(si) { $('garage').classList.toggle('grande', si); const b = $('ingrandisci'); b.setAttribute('aria-pressed', si); etichetta(b, si ? 'Rimpicciolisci la mappa' : 'Ingrandisci la mappa'); this.mappa(); }
  chiudi() { if ($('garage').hidden) return; $('garage').hidden = true; this.sotto(false); if (this.arriva) { this.arriva = null; this.carte(); } this.alPannello(false); }
  /** dove(): [x, z, direzione] di chi guida. I segni hanno misure pensate in punti dello schermo, così si vedono anche su una mappa piccola */
  mappa() {
    const cv = $('mappa'), lato = cv.clientWidth || 384, k = Math.min(2, devicePixelRatio || 1, 1536 / lato) * (lato < 380 ? 1.5 : 1), S = Math.round(lato * k); if (cv.width !== S) cv.width = cv.height = S;
    const c = cv.getContext('2d'), M = this.t.meta, e = k * Math.max(.66, Math.min(1.35, lato / 560)), pt = (x, z) => [(M - x) / (2 * M) * S, (M - z) / (2 * M) * S], messi = [], nomi = []; c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingQuality = 'high'; c.drawImage(this.fondo, 0, 0, S, S);
    for (const p of this.t.posti) { // un posto senza mezzo ha un segno chiaro, da vedere e basta; gli altri compaiono quando il loro mezzo è stato trovato
      if (p.mezzo !== null && !this.trovati.has(p.mezzo)) continue; const [a, b] = pt(p.x, p.z), g = 7.3 * e; c.save(); c.translate(a, b); c.beginPath(); if (p.mezzo === null) { c.rotate(.785); c.rect(-g * .62, -g * .62, g * 1.24, g * 1.24); } else c.arc(0, 0, g, 0, 7); c.lineJoin = 'round'; c.lineWidth = 5.5 * e; c.strokeStyle = '#1a110b'; c.stroke(); c.lineWidth = 2.6 * e; c.strokeStyle = '#ffeccb'; if (p.mezzo !== null) c.stroke(); c.fillStyle = p.mezzo === null ? '#ffeccb' : '#c4622d'; c.fill(); c.restore(); messi.push([a - g, b - g, a + g, b + g]); nomi.push([a, b, LUOGHI[p.id] && T(LUOGHI[p.id])]); }
    const q = this.auto && this.auto(); if (q) { const [a, b] = pt(...q), g = 10 * e; c.beginPath(); c.roundRect(a - g, b - g * 1.35, g * 2, g * 2.7, g * .6); c.fillStyle = '#fff3d6'; c.fill(); c.lineWidth = 4 * e; c.strokeStyle = '#1a110b'; c.stroke(); c.fillStyle = '#c4622d'; c.fillRect(a - g * .6, b - g * .35, g * 1.2, g * .9); messi.push([a - g, b - g * 1.4, a + g, b + g * 1.4]); } // a piedi: l'auto lasciata
    const [x, z, r] = this.dove(), [a, b] = pt(x, z), g = 16 * e; messi.push([a - g * .8, b - g, a + g * .8, b + g]);
    if (lato > 300) { // i nomi, dove c'è posto: a destra del segno, a sinistra, sotto o sopra
      const h = Math.max(13, Math.min(20, lato * .026)) * k; c.font = `700 ${h}px ${getComputedStyle(document.body).fontFamily}`; c.textBaseline = 'middle'; c.lineJoin = 'round';
      for (const [x, y, t] of nomi) { if (!t) continue; const w = c.measureText(t).width, d = 11 * e, D = [[x + d, y], [x - d - w, y], [x - w / 2, y + d + h * .5], [x - w / 2, y - d - h * .5]].map(([a, b]) => [a, b - h * .55, a + w, b + h * .55]), s = D.find(q => q[0] > 3 * k && q[2] < S - 3 * k && q[1] > 3 * k && q[3] < S - 3 * k && messi.every(m => q[0] > m[2] || q[2] < m[0] || q[1] > m[3] || q[3] < m[1])) || D[1]; messi.push(s); c.strokeStyle = 'rgba(26,17,11,.88)'; c.lineWidth = h * .28; c.strokeText(t, s[0], (s[1] + s[3]) / 2); c.fillStyle = '#fff3d6'; c.fillText(t, s[0], (s[1] + s[3]) / 2); }
    }
    c.translate(a, b); c.rotate(-r); c.beginPath(); c.moveTo(0, -g); c.lineTo(g * .68, g * .75); c.lineTo(0, g * .36); c.lineTo(-g * .68, g * .75); c.closePath(); c.lineJoin = 'round'; c.lineWidth = 5.5 * e; c.strokeStyle = '#1a110b'; c.stroke(); c.fillStyle = '#fff3d6'; c.fill();
  }
}
