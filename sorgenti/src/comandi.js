// Frecce e pedali sullo schermo (multitocco), leva e tasti per chi cammina, tastiera, impostazioni.
import { palco, sulPalco, riquadro } from './palco.js';
const lim = (x, a, b) => Math.max(a, Math.min(b, x));
const CHIAVE = 'ruggine.impostazioni';
export const BASE = { qualita: 1, ora: 2, poi: 0, dim: 1, lato: 0, alto: 0, opac: .72, aiuto: true, vibra: true, volume: .8 };
const LIMITI = { qualita: [0, 2], ora: [0, 2], poi: [0, 1], dim: [.7, 1.4], lato: [0, 120], alto: [0, 110], opac: [.25, 1], volume: [0, 1] };
export function leggiImp() { // dalla memoria si prende solo ciò che ha senso, il resto resta ai valori di base
  const i = { ...BASE }; let s; try { s = JSON.parse(localStorage.getItem(CHIAVE)) || {}; } catch { return i; }
  for (const k in LIMITI) if (Number.isFinite(s[k])) i[k] = lim(s[k], ...LIMITI[k]); i.qualita = Math.round(i.qualita); i.ora = Math.round(i.ora); i.poi = Math.round(i.poi); // ora: 0 giorno, 1 notte, 2 si alternano; poi: con che luce si apre la prossima volta, se si alternano
  for (const k of ['aiuto', 'vibra']) if (typeof s[k] === 'boolean') i[k] = s[k]; return i;
}
export function salvaImp(i) { try { localStorage.setItem(CHIAVE, JSON.stringify(i)); } catch { /* memoria non disponibile */ } }

// i browser un po' vecchi (Safari 15) non hanno i rettangoli arrotondati
CanvasRenderingContext2D.prototype.roundRect ??= function (x, y, w, h, r) { this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };

// disegna un pedale vero: piastra di acciaio consumato, listelli di gomma, bulloni
function disegnaPedale(cv, larg, alt, tipo) {
  const s = 3; cv.width = larg * s; cv.height = alt * s; const c = cv.getContext('2d'); c.scale(s, s); let q = tipo === 'freno' ? 41 : 97; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const forma = d => { c.beginPath(); if (tipo === 'freno') { c.roundRect(d, d, larg - 2 * d, alt - 2 * d, 13 - d); } else { const a = larg * .10, b = 11 - d; c.moveTo(a + b + d, d); c.lineTo(larg - a - b - d, d); c.quadraticCurveTo(larg - a - d, d, larg - a - d + 1, d + b); c.lineTo(larg - d, alt - d - b); c.quadraticCurveTo(larg - d, alt - d, larg - d - b, alt - d); c.lineTo(d + b, alt - d); c.quadraticCurveTo(d, alt - d, d, alt - d - b); c.lineTo(a + d - 1, d + b); c.quadraticCurveTo(a + d, d, a + b + d, d); c.closePath(); } };
  forma(0); c.fillStyle = '#15120f'; c.fill(); c.save(); forma(1.6); c.clip();
  let g = c.createLinearGradient(0, 0, larg * .7, alt); g.addColorStop(0, '#a39a8c'); g.addColorStop(.28, '#6f675c'); g.addColorStop(.52, '#8d8375'); g.addColorStop(.8, '#4f4840'); g.addColorStop(1, '#6a6054'); c.fillStyle = g; c.fillRect(0, 0, larg, alt);
  for (let i = 0; i < 520; i++) { c.globalAlpha = .03 + r() * .09; c.strokeStyle = r() < .5 ? '#fff4dc' : '#1c1712'; c.lineWidth = .3 + r() * .6; const y = r() * alt, x = r() * larg, l = 4 + r() * 34; c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y + (r() - .5) * 2.5); c.stroke(); }
  for (let i = 0; i < 46; i++) { const x = r() < .6 ? (r() < .5 ? r() * 11 : larg - r() * 11) : r() * larg, y = r() * alt, R = 2 + r() * 9; g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(${110 + r() * 50 | 0},${48 + r() * 26 | 0},18,.75)`); g.addColorStop(1, 'rgba(90,38,14,0)'); c.globalAlpha = .75; c.fillStyle = g; c.fillRect(x - R, y - R, 2 * R, 2 * R); }
  c.globalAlpha = 1;
  // listelli di gomma, più lisi dove poggia il piede
  const nl = tipo === 'freno' ? 6 : 9, m = tipo === 'freno' ? 13 : 11; for (let i = 0; i < nl; i++) { const y = 19 + i * (alt - 38) / (nl - 1), a = tipo === 'freno' ? m : m + larg * .10 * (1 - y / alt), h = tipo === 'freno' ? 9 : 8.5, w = larg - 2 * a; c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.roundRect(a, y - h / 2 + 2, w, h, 3); c.fill(); g = c.createLinearGradient(0, y - h / 2, 0, y + h / 2); g.addColorStop(0, '#4b4640'); g.addColorStop(.25, '#2a2622'); g.addColorStop(1, '#100e0c'); c.fillStyle = g; c.beginPath(); c.roundRect(a, y - h / 2, w, h, 3); c.fill();
    const us = 1 - Math.abs(i / (nl - 1) - .42) * 1.7; if (us > 0) { g = c.createRadialGradient(larg / 2, y, 0, larg / 2, y, w * .42); g.addColorStop(0, `rgba(150,140,125,${.42 * us})`); g.addColorStop(1, 'rgba(150,140,125,0)'); c.fillStyle = g; c.fillRect(a, y - h / 2, w, h); } }
  for (const y of [8.5, alt - 8.5]) for (const f of [.24, .76]) { const x = larg * f; c.fillStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.arc(x + .6, y + 1, 4, 0, 7); c.fill(); g = c.createRadialGradient(x - 1.2, y - 1.3, .2, x, y, 4); g.addColorStop(0, '#d8cebb'); g.addColorStop(1, '#4a4238'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 3.6, 0, 7); c.fill(); c.strokeStyle = '#1d1915'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 2.2, y - 1); c.lineTo(x + 2.2, y + 1); c.stroke(); }
  c.restore(); forma(1.6); g = c.createLinearGradient(0, 0, 0, alt); g.addColorStop(0, 'rgba(255,240,210,.75)'); g.addColorStop(.5, 'rgba(255,240,210,.12)'); g.addColorStop(1, 'rgba(0,0,0,.6)'); c.strokeStyle = g; c.lineWidth = 1.8; c.stroke();
}

/** Piastra di ferro consumato con un disegno chiaro sopra. disegno(p, w, h): riempie un Path2D; tondo: raggio degli angoli */
export function disegnaPiastra(cv, w, h, disegno, verso = -1, tondo = 16) {
  const s = 3; cv.width = w * s; cv.height = h * s; const c = cv.getContext('2d'); c.scale(s, s); if (verso > 0) { c.translate(w, 0); c.scale(-1, 1); } let q = 77; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const f = d => { c.beginPath(); c.roundRect(d, d, w - 2 * d, h - 2 * d, tondo - d); }; f(0); c.fillStyle = 'rgba(20,16,13,.9)'; c.fill(); c.save(); f(1.6); c.clip(); let g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#5f574c'); g.addColorStop(.5, '#3b352e'); g.addColorStop(1, '#2a2520'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { c.globalAlpha = .03 + r() * .08; c.strokeStyle = r() < .5 ? '#ffe9c8' : '#000'; c.lineWidth = .3 + r() * .5; const x = r() * w, y = r() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 5 + r() * 24, y + (r() - .5) * 3); c.stroke(); } c.globalAlpha = 1;
  const p = new Path2D(); disegno(p, w, h); c.lineJoin = 'round'; c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 5; c.stroke(p); c.fillStyle = '#d9c7a0'; c.fill(p); c.save(); c.clip(p); for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(60,46,34,${r() * .6})`; const R = r() * 3.4; c.beginPath(); c.arc(w * (.2 + r() * .6), h * (.2 + r() * .6), R, 0, 7); c.fill(); } c.restore(); c.restore(); f(1.6); c.strokeStyle = 'rgba(255,238,205,.35)'; c.lineWidth = 1.6; c.stroke();
}

const FRECCIA = (p, w, h) => { [[.24, .5], [.60, .22], [.60, .39], [.78, .39], [.78, .61], [.60, .61], [.60, .78]].forEach(([x, y], i) => i ? p.lineTo(w * x, h * y) : p.moveTo(w * x, h * y)); p.closePath(); };
const SALTA = (p, w, h) => { [[.5, .20], [.76, .49], [.60, .49], [.60, .68], [.40, .68], [.40, .49], [.24, .49]].forEach(([x, y], i) => i ? p.lineTo(w * x, h * y) : p.moveTo(w * x, h * y)); p.closePath(); p.rect(w * .27, h * .755, w * .46, h * .055); };
const AUTO = (p, w, h) => { const q = (L, o = 0) => { L.forEach(([x, y], i) => i ? p.lineTo(w * x, h * (y + o)) : p.moveTo(w * x, h * (y + o))); p.closePath(); }; q([[.12, .46], [.17, .37], [.31, .35], [.40, .20], [.67, .20], [.78, .35], [.86, .38], [.88, .47], [.87, .53], [.13, .53]]); for (const x of [.29, .71]) { p.moveTo(w * (x + .085), h * .55); p.arc(w * x, h * .55, w * .085, 0, 7); } };
/** Una moto di fianco. Tutti i pezzi girano nello stesso verso, altrimenti dove si sovrappongono resterebbe un buco */
const MOTO = (p, w, h) => {
  for (const x of [.25, .75]) { p.moveTo(w * (x + .135), h * .50); p.arc(w * x, h * .50, w * .135, 0, 7); p.closePath(); p.moveTo(w * (x + .062), h * .50); p.arc(w * x, h * .50, w * .062, 0, -6.2832, true); p.closePath(); }
  for (const L of [[[.60, .19], [.65, .19], [.77, .49], [.73, .51]], [[.49, .175], [.65, .185], [.65, .225], [.49, .215]], [[.36, .33], [.46, .265], [.62, .285], [.655, .37], [.57, .52], [.40, .52]], [[.13, .285], [.40, .335], [.42, .40], [.20, .37]], [[.25, .47], [.45, .44], [.45, .52], [.25, .53]]]) { L.forEach(([x, y], i) => i ? p.lineTo(w * x, h * y) : p.moveTo(w * x, h * y)); p.closePath(); }
  p.moveTo(w * .745, h * .275); p.arc(w * .70, h * .275, w * .045, 0, 7); p.closePath();
};
/** L'anello della leva e il suo pomo, stesso ferro dei pedali */
function disegnaLeva(cv, d, pomo) {
  const s = 3; cv.width = cv.height = d * s; const c = cv.getContext('2d'); c.scale(s, s); let q = 53; const r = () => (q = (q * 16807) % 2147483647) / 2147483647, m = d / 2, R = m - 2;
  if (pomo) { c.beginPath(); c.arc(m, m, R, 0, 7); c.fillStyle = '#15120f'; c.fill(); c.save(); c.beginPath(); c.arc(m, m, R - 1.5, 0, 7); c.clip(); const g = c.createRadialGradient(m * .7, m * .6, 2, m, m, R * 1.1); g.addColorStop(0, '#a89e8f'); g.addColorStop(.5, '#6d655a'); g.addColorStop(1, '#3a342d'); c.fillStyle = g; c.fillRect(0, 0, d, d); for (let i = 0; i < 160; i++) { c.globalAlpha = .04 + r() * .10; c.strokeStyle = r() < .5 ? '#fff0d4' : '#000'; c.lineWidth = .3 + r() * .5; const a = r() * 6.28, b = r() * R; c.beginPath(); c.arc(m, m, b, a, a + .1 + r() * .5); c.stroke(); } for (let i = 0; i < 12; i++) { const a = r() * 6.28, b = R * (.6 + r() * .4), x = m + Math.cos(a) * b, y = m + Math.sin(a) * b, k = 2 + r() * 6, h = c.createRadialGradient(x, y, 0, x, y, k); h.addColorStop(0, 'rgba(128,58,20,.7)'); h.addColorStop(1, 'rgba(90,38,14,0)'); c.globalAlpha = .8; c.fillStyle = h; c.fillRect(x - k, y - k, 2 * k, 2 * k); } c.globalAlpha = 1; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(m, m, R * (.28 + k * .17), 0, 7); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.6; c.stroke(); } c.restore(); c.beginPath(); c.arc(m, m, R - 1.2, 3.4, 5.4); c.strokeStyle = 'rgba(255,240,210,.55)'; c.lineWidth = 1.6; c.stroke(); return; }
  c.beginPath(); c.arc(m, m, R, 0, 7); c.fillStyle = 'rgba(20,14,10,.42)'; c.fill(); c.beginPath(); c.arc(m, m, R - 5, 0, 7); c.strokeStyle = 'rgba(20,16,13,.9)'; c.lineWidth = 10; c.stroke(); const g = c.createLinearGradient(0, 0, d, d); g.addColorStop(0, '#8d8375'); g.addColorStop(.5, '#4f4840'); g.addColorStop(1, '#6a6054'); c.strokeStyle = g; c.lineWidth = 7; c.stroke(); for (let k = 0; k < 4; k++) { const a = k * 1.5708; c.save(); c.translate(m + Math.cos(a) * (R - 20), m + Math.sin(a) * (R - 20)); c.rotate(a); c.beginPath(); c.moveTo(6, 0); c.lineTo(-4, -7); c.lineTo(-4, 7); c.closePath(); c.fillStyle = 'rgba(217,199,160,.75)'; c.fill(); c.restore(); }
}

export class Comandi {
  constructor(imp, alCambio) {
    this.imp = imp; this.alCambio = alCambio; this.sterzo = 0; this.gas = 0; this.freno = 0; this.tasti = {}; this.dita = new Map(); this.tg = 0; this.tf = 0; this.occhi = { x: 0, y: 0, z: 1 }; this.aPiedi = false; this.leva = null; this.salto = false; this.cammina = { x: 0, y: 0, scatto: false, salta: false }; const $ = id => document.getElementById(id); this.$ = $; this.el = { sx: $('sx'), dx: $('dx'), freno: $('freno'), gas: $('gas') };
    disegnaPiastra(this.el.sx.firstElementChild, 96, 104, FRECCIA); disegnaPiastra(this.el.dx.firstElementChild, 96, 104, FRECCIA, 1); disegnaPiastra($('salta').firstElementChild, 92, 92, SALTA, -1, 44); disegnaPiastra($('sali').firstElementChild, 92, 92, AUTO, -1, 22); disegnaPiastra($('sali').children[1], 92, 92, MOTO, -1, 22); disegnaLeva($('leva').firstElementChild, 150, false); disegnaLeva($('pomo'), 66, true); disegnaPedale(this.el.freno.firstElementChild, 118, 122, 'freno'); disegnaPedale(this.el.gas.firstElementChild, 76, 176, 'gas');
    this.applica(); this.ascolta(); this.pannello();
  }
  applica() { // sugli schermi piccolissimi la grandezza si ferma prima che frecce e pedali si tocchino; ai limiti di posizione pensa la pagina
    const i = this.imp, r = document.documentElement.style; this.dim = Math.min(i.dim, Math.max(.4, (palco.larg - 60) / 412)); r.setProperty('--dim', this.dim); r.setProperty('--lato', i.lato + 'px'); r.setProperty('--alto', i.alto + 'px'); r.setProperty('--opac', i.opac); this.misura = null;
    // se fra le frecce e il freno il tachimetro non ci sta, va in alto a sinistra: stessi conti di --l nella pagina
    const s = getComputedStyle(document.documentElement), v = n => parseFloat(s.getPropertyValue(n)) || 0, W = palco.larg, a = v('--sx'), b = v('--dx'), l = Math.max(0, Math.min(i.lato, (W - 60 - a - b - 412 * this.dim) / 2)), c = Math.max(this.$('cruscotto').offsetWidth, Math.min(36, palco.alt * .10) * 1.98 + 83) / 2 + 8;
    document.body.classList.toggle('stretto', l + 18 + Math.max(a + 202 * this.dim, b + 210 * this.dim) > W / 2 - c);
  }
  zone() { // riquadri misurati, ricalcolati quando lo schermo cambia
    if (!this.misura) { this.misura = {}; for (const k in this.el) this.misura[k] = riquadro(this.el[k]); } return this.misura;
  }
  /** Dall'auto a piedi e ritorno: cambiano i comandi sullo schermo e il senso dei tasti */
  modo(piedi) { this.lascia(); this.aPiedi = piedi; this.misura = null; this.tg = this.tf = 0; this.salto = false; if (!piedi && document.pointerLockElement) document.exitPointerLock(); }
  prendi(x, y) { // quale comando tocca il dito, con margine generoso
    if (this.aPiedi) return !this.leva && x < palco.larg * .46 && y > palco.alt * .26 ? 'leva' : null;
    const z = this.zone(), m = 26, W = palco.larg; const { sx, dx, freno, gas } = z;
    if (x < W / 2 && x > sx.x0 - 60 && x < dx.x1 + 46 && y > sx.y0 - 46) return 'sterzo';
    if (x >= W / 2 && y > gas.y0 - m) { const me = (freno.x1 + gas.x0) / 2; if (x >= me && x < gas.x1 + 60) return 'gas'; if (x < me && x > freno.x0 - 40) return 'freno'; } return null;
  }
  /** Dito fuori dai comandi: vicino può essere una mira sbagliata, e si aspetta; più in là gira la visuale */
  vicino(x, y) { const z = this.zone(); return Object.values(z).some(r => x > r.x0 - 70 && x < r.x1 + 70 && y > r.y0 - 96); }
  /** Quanto si è girata la visuale dall'ultima volta, in altezze di schermo; z: di quanto si sono allargate due dita (o la rotella) */
  sguardo() { const o = this.occhi; this.occhi = { x: 0, y: 0, z: 1 }; return o; }
  get tiene() { for (const d of this.dita.values()) if (d.c === 'guarda') return true; return false; }
  ascolta() {
    // Con un altro dito sullo schermo il browser non manda il "click" ai bottoni: lo mandiamo noi quando il dito si alza (e se poi arriva anche il suo, si scarta).
    const giuDita = new Set(); let finto = -1e9; addEventListener('pointerdown', e => { if (e.pointerType === 'touch') giuDita.add(e.pointerId); }, true); addEventListener('pointercancel', e => giuDita.delete(e.pointerId), true);
    addEventListener('pointerup', e => { const altre = giuDita.size > 1; giuDita.delete(e.pointerId); const b = altre && e.target.closest && e.target.closest('button,label,#avvio'), q = b && document.elementFromPoint(e.clientX, e.clientY); if (q && b.contains(q)) { b.click(); finto = performance.now(); } }, true);
    addEventListener('click', e => { if (e.isTrusted && performance.now() - finto < 500) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
    // Ogni dito appoggiato viene seguito: se cade fuori dai comandi e poi ci scivola sopra, entra in gioco in quel momento.
    const T = document.getElementById('tela'), giu = e => { if (e.target.closest && e.target.closest('button,#pannello,#garage,#avvio,#livelli,#esito')) return; if (e.pointerType === 'mouse' && e.button !== 0) return; if (!this.dita.size) this.misura = null; const [x, y] = sulPalco(e.clientX, e.clientY); window.focus(); e.preventDefault(); const c = this.prendi(x, y) || (!this.aPiedi && this.vicino(x, y) ? null : 'guarda'); if (c === 'leva') { const r = riquadro(this.$('leva')), cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2, q = Math.hypot(x - cx, y - cy) < (r.x1 - r.x0) / 2; this.leva = { id: e.pointerId, x0: q ? cx : x, y0: q ? cy : y, x, y }; } // dentro l'anello conta il suo centro, fuori la leva nasce sotto il dito
      if (this.aPiedi && e.pointerType === 'mouse' && T.requestPointerLock) try { const q = T.requestPointerLock(); if (q && q.catch) q.catch(() => {}); } catch { /* resta il trascinamento */ } this.dita.set(e.pointerId, { c, x, y, x0: x, y0: y, d: 0 }); this.leggi(); };
    const muovi = e => { const d = this.dita.get(e.pointerId); if (!d) return; if (e.pointerType === 'mouse' && !e.buttons) return su(e); /* lasciato fuori dalla finestra */ const xp = d.x, yp = d.y; [d.x, d.y] = sulPalco(e.clientX, e.clientY);
      if (!d.c && !(d.c = this.prendi(d.x, d.y))) { const a = d.x - d.x0, b = d.y - d.y0; if (Math.hypot(a, b) > (b > Math.abs(a) * .8 ? 130 : 16)) d.c = 'guarda'; return; } // scende verso i comandi: forse li sta cercando
      if (d.c === 'guarda') { // un dito gira, due avvicinano o allontanano
        const o = this.occhi, altro = [...this.dita.values()].find(q => q !== d && q.c === 'guarda'); if (altro) { const a = Math.hypot(xp - altro.x, yp - altro.y), b = Math.hypot(d.x - altro.x, d.y - altro.y); if (a > 20 && b > 20) o.z *= b / a; } const k = (altro ? .5 : 1) / palco.alt; o.x += (d.x - xp) * k; o.y += (d.y - yp) * k; return; }
      if (d.c === 'leva') { const l = this.leva, R = 58 * this.dim; if (!l) return; l.x = d.x; l.y = d.y; const a = l.x - l.x0, b = l.y - l.y0, q = Math.hypot(a, b); if (q > R * 1.2) { l.x0 += a * (1 - R * 1.2 / q); l.y0 += b * (1 - R * 1.2 / q); } return; } // oltre il bordo la leva segue il dito
      if (d.c !== 'sterzo') { const z = this.zone(), me = (z.freno.x1 + z.gas.x0) / 2; if (d.c === 'freno' && d.x > me + 16) d.c = 'gas'; else if (d.c === 'gas' && d.x < me - 16) d.c = 'freno'; } this.leggi(); };
    const su = e => { if (this.leva && this.leva.id === e.pointerId) this.leva = null; if (this.dita.delete(e.pointerId)) this.leggi(); };
    addEventListener('mousemove', e => { if (document.pointerLockElement === T) { this.occhi.x += e.movementX / palco.alt * .8; this.occhi.y += e.movementY / palco.alt * .8; } });
    { const b = this.$('salta'), fine = () => { this.salto = false; }; b.addEventListener('pointerdown', e => { this.salto = true; e.preventDefault(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, fine); }
    addEventListener('wheel', e => { if (!document.body.classList.contains('gioca') || !this.$('pannello').hidden || !this.$('garage').hidden || !this.$('livelli').hidden) return; this.occhi.z *= Math.exp(-lim(e.deltaY * (e.deltaMode ? 30 : 1), -160, 160) * .0016); }, { passive: true });
    addEventListener('pointerdown', giu, { passive: false }); addEventListener('pointermove', muovi); addEventListener('pointerup', su); addEventListener('pointercancel', su);
    const via = () => { giuDita.clear(); this.dita.clear(); this.leva = null; this.salto = false; this.tasti = {}; this.leggi(); }; addEventListener('blur', via); document.addEventListener('visibilitychange', () => document.hidden && via());
    for (const n of ['contextmenu', 'gesturestart', 'selectstart', 'dblclick']) addEventListener(n, e => e.preventDefault()); for (const el of [T, document.getElementById('comandi')]) el.addEventListener('touchstart', e => { if (e.cancelable && !e.target.closest('button')) e.preventDefault(); }, { passive: false }); // non sui bottoni: senza, non arriverebbe il loro click
    // per posizione del tasto (code), così WASD va bene con qualsiasi tastiera; con le impostazioni aperte le frecce muovono i cursori
    const K = { ArrowLeft: 'sx', ArrowRight: 'dx', ArrowUp: 'su', ArrowDown: 'giu', KeyA: 'sx', KeyD: 'dx', KeyW: 'su', KeyS: 'giu', ShiftLeft: 'scatto', ShiftRight: 'scatto', KeyC: 'piano', Space: 'spazio' }, TASTI = { KeyE: 'azione', KeyF: 'azione', KeyG: 'garage', KeyC: 'occhio', KeyV: 'occhio', KeyL: 'livelli' }, quale = e => K[e.code] || K[e.key];
    addEventListener('keydown', e => { if (e.key === 'Escape') { for (const [p, b] of [['pannello', 'chiudi'], ['garage', 'esci']]) if (!this.$(p).hidden) return this.$(b).click(); } if (e.ctrlKey || e.altKey || e.metaKey || !this.$('pannello').hidden) return; const f = this.aPiedi && e.code === 'KeyC' ? null : TASTI[e.code]; /* a piedi C tenuto premuto va piano, la visuale resta su V */ if (f && !e.repeat && document.body.classList.contains('gioca') && (f === 'garage' || this.$('garage').hidden)) { if (f === 'garage') { if (!document.body.classList.contains('livello')) this.$('officina').click(); } else if (f === 'livelli') this.$('bandiera').click(); else if (f === 'occhio') this.$('occhio').click(); else if (this.alAzione) this.alAzione(); return; } const k = quale(e); if (!k || !this.$('garage').hidden) return; this.tasti[k] = true; if (k !== 'spazio' || this.aPiedi) e.preventDefault(); });
    addEventListener('keyup', e => { const k = quale(e); if (k) this.tasti[k] = false; if (e.key === 'Meta') this.tasti = {}; }); // su Mac, con Cmd premuto, gli altri keyup non arrivano
    addEventListener('resize', () => this.applica());
  }
  lascia() { this.occhi = { x: 0, y: 0, z: 1 }; this.leva = null; this.salto = false; if (document.pointerLockElement) document.exitPointerLock(); this.dita.clear(); this.tasti = {}; this.leggi(); } // si apre un pannello: via le dita dai comandi
  leggi() {
    const z = this.zone(); let s = 0, g = 0, f = 0, sx = false, dx = false; const P = (r, y) => lim(.12 + (r.y1 - 10 * this.dim - y) / ((r.y1 - r.y0) * .80) * .88, .12, 1);
    for (const d of this.dita.values()) if (d.c === 'sterzo') { const me = (z.sx.x1 + z.dx.x0) / 2; d.d = d.x < me - 5 ? -1 : d.x > me + 5 ? 1 : d.d || (d.x < me ? -1 : 1); if (d.d < 0) sx = true; else dx = true; } else if (d.c === 'gas') g = Math.max(g, P(z.gas, d.y)); else if (d.c === 'freno') f = Math.max(f, P(z.freno, d.y));
    s = (dx ? 1 : 0) - (sx ? 1 : 0); this.toc = { s, g, f, sx, dx };
  }
  aggiorna(dt) { // la tastiera è sì/no: i pedali salgono e scendono in modo progressivo
    if (this.aPiedi) {
      const t = this.tasti, l = this.leva, R = 58 * this.dim, C = this.cammina; let x = 0, y = 0; if (l) { x = (l.x - l.x0) / R; y = (l.y0 - l.y) / R; const q = Math.hypot(x, y); if (q < .14) x = y = 0; else if (q > 1) { x /= q; y /= q; } }
      const a = (t.dx ? 1 : 0) - (t.sx ? 1 : 0), b = (t.su ? 1 : 0) - (t.giu ? 1 : 0); if (a || b) { const k = (t.scatto ? 1 : t.piano ? .36 : .80) / Math.hypot(a, b); x = a * k; y = b * k; } C.x = x; C.y = y; C.scatto = !!t.scatto; C.salta = this.salto || !!t.spazio; this.sterzo = this.gas = this.freno = 0;
      const e = this.$('leva'), p = this.$('pomo'), z = l ? (this.rLeva ||= riquadro(e)) : null; if (!l && this.rLeva) this.rLeva = null; const tx = z ? l.x0 - (z.x0 + z.x1) / 2 : 0, ty = z ? l.y0 - (z.y0 + z.y1) / 2 : 0, k = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px)`, h = `translate(${(x * R * .8).toFixed(1)}px,${(-y * R * .8).toFixed(1)}px)`; if (e._t !== k) { e._t = k; e.style.transform = k; } if (p._t !== h) { p._t = h; p.style.transform = h; } return;
    }
    const t = this.tasti, o = this.toc || { s: 0, g: 0, f: 0 }; this.tg = lim(this.tg + (t.su ? dt * 4.5 : -dt * 8), 0, 1); this.tf = lim(this.tf + (t.giu ? dt * 4.5 : -dt * 9), 0, 1);
    this.sterzo = lim(o.s + (t.dx ? 1 : 0) - (t.sx ? 1 : 0), -1, 1); this.gas = Math.max(o.g, this.tg); this.freno = Math.max(o.f, this.tf);
    const set = (e, v) => { if (e._v !== v) { e._v = v; e.style.setProperty('--p', v.toFixed(3)); } }; set(this.el.gas, this.gas); set(this.el.freno, this.freno); set(this.el.sx, o.sx || t.sx ? 1 : 0); set(this.el.dx, o.dx || t.dx ? 1 : 0);
  }
  pannello() {
    const $ = this.$, i = this.imp, ap = () => { salvaImp(i); this.applica(); this.alCambio(i); }; $('ingranaggio').onclick = e => { if (e.detail) $('ingranaggio').blur(); $('pannello').hidden = !$('pannello').hidden; this.lascia(); this.alPannello && this.alPannello(!$('pannello').hidden); }; $('chiudi').onclick = $('ingranaggio').onclick;
    for (const [k, n] of [['q', 'qualita'], ['ora', 'ora']]) for (const b of document.querySelectorAll(`[data-${k}]`)) { const f = () => document.querySelectorAll(`[data-${k}]`).forEach(x => x.setAttribute('aria-pressed', +x.dataset[k] === i[n])); b.onclick = () => { i[n] = +b.dataset[k]; f(); ap(); }; f(); }
    // spostando i cursori dei comandi il pannello diventa trasparente, per vedere i pedali che cambiano
    for (const k of ['dim', 'lato', 'alto', 'opac', 'volume']) { const e = $('i_' + k); e.value = i[k]; const vedo = k !== 'volume'; e.oninput = () => { i[k] = +e.value; ap(); if (vedo) { $('pannello').classList.add('vetro'); clearTimeout(this.tVetro); this.tVetro = setTimeout(() => $('pannello').classList.remove('vetro'), 900); } }; }
    for (const k of ['aiuto', 'vibra']) { const e = $('i_' + k); e.checked = i[k]; e.onchange = () => { i[k] = e.checked; ap(); }; }
    if (!navigator.vibrate) $('i_vibra').closest('label').style.display = 'none'; // iPhone: il browser non fa vibrare il telefono
    $('azzera').onclick = () => { Object.assign(i, { dim: BASE.dim, lato: BASE.lato, alto: BASE.alto, opac: BASE.opac }); for (const k of ['dim', 'lato', 'alto', 'opac']) $('i_' + k).value = i[k]; ap(); };
  }
}
