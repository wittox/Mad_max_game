// Tutto ciò che si legge e si tocca dei livelli: la scelta all'avvio, la griglia delle targhe, tempo e freccia mentre si gioca, l'esito.
// Solo pagina: il motore (motore.js) dice che cosa mostrare, qui non si sa niente di fisica né di grafica.
import { display } from '../display.js';
import { disegnaPiastra } from '../comandi.js';
import { metri } from './motore.js'; import { T, scrivi, etichetta, cartiglio, lingua } from '../lingua.js';
export { metri };
const $ = id => document.getElementById(id), usa = (id, c = '') => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true"><use href="#${id}"/></svg>`;
const crea = (tag, classe, testo) => { const e = document.createElement(tag); if (classe) e.className = classe; if (testo != null) e.textContent = testo; return e; };
/** Secondi -> 1:07,42 */
export const orologio = t => { const c = Math.round(Math.max(0, t) * 100); return `${Math.floor(c / 6000)}:${String(Math.floor(c / 100) % 60).padStart(2, '0')}${lingua.virgola}${String(c % 100).padStart(2, '0')}`; };
/** Quali livelli sono aperti, se il motore non lo dice: i primi tre, e uno in più per ogni livello fatto */
export const apertoBase = (l, i, salvati, livelli) => !!salvati[l.id] || i < 3 + livelli.filter(q => salvati[q.id] && salvati[q.id].dadi).length;
const INVIO = new Set(['Enter', 'NumpadEnter', 'Space']), VERSO = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }, WASD = { KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
const misura = document.createElement('canvas').getContext('2d');
/** Quanto è lunga la parola più lunga di un nome, in punti a corpo 16: lo stile la usa per farla stare nella targa. Cinese, giapponese e thai vanno a capo da soli dove serve */
const parola = s => { if (/[\u0e00-\u0e7f\u3040-\u9fff]/.test(s)) return 40; misura.font = '700 16px ' + getComputedStyle(document.body).fontFamily; return Math.ceil(Math.max(...s.split(/[\s-]+/).map(q => misura.measureText(q).width))); };
const MOLLA = 450; // un dito che stava ancora sterzando non deve premere i bottoni appena comparsi

export class Schermo {
  /** livelli: l'elenco; salvati: { [id]: { dadi, tempo } }; immagini: { [mezzo]: url, piedi: url }; aperto(livello, indice, salvati, livelli): se manca vale apertoBase; nomi: { [mezzo]: nome } per chi ascolta.
   *  gruppi: [{ id, nome }]: un titolo sopra i livelli con quel gruppo (livelli in ordine di gruppo); mezzoDi(livello): il mezzo da mostrare, se non è sempre lo stesso
   *  alEsplora(), alLivello(id), alRiprova(), alAvanti(), alMenu() come nel piano. In più, se servono: alEsci() (uscito a metà; se manca, alMenu), alPannello(aperto) (la griglia copre il gioco: fermarlo), alDado(n) (il dado n si stringe adesso: rumore) */
  constructor({ livelli = [], salvati = {}, immagini = {}, nomi = {}, aperto = apertoBase, gruppi = [], mezzoDi = l => l.mezzo, ...al }) {
    this.gruppi = gruppi.filter(g => livelli.some(l => l.gruppo === g.id)); this.mezzoDi = mezzoDi; this.livelli = livelli; this.salvati = salvati; this.immagini = immagini; this.nomi = nomi; this.aperto = aperto; this.al = al; this.v = {}; this.tDadi = []; this.dito = matchMedia('(pointer: coarse)').matches;
    this.minuti = display($('minuti'), 1, false, 0); this.secondi = display($('secondi'), 2, false, 0); disegnaPiastra($('azione').firstElementChild, 92, 92, (p, w, h) => { const x = w / 2, y = h * .25, R = w * .12, n = w * .045; p.moveTo(x + n, y - R * .92); p.arc(x, y, R, -1.18, 4.32); p.lineTo(x - n, y); p.lineTo(x + n, y); p.closePath(); p.rect(x - n, y + R * .9, n * 2, h * .13); }, -1, 44);
    this.monta(); this.ascolta();
  }
  chiama(n, ...a) { const f = this.al[n]; if (f) f(...a); return !!f; }
  get fatti() { return this.livelli.filter(l => this.salvati[l.id] && this.salvati[l.id].dadi).length; }
  /** Il titolo è ancora sullo schermo */
  get titolo() { const a = $('avvio'); return !!a && !a.classList.contains('via'); }
  get inLista() { return !$('livelli').hidden; }

  // ---- la scelta all'avvio
  iniziale() {
    const a = $('avvio'); if (!a) return; a.classList.add('pronto'); $('s_livelli').hidden = !this.livelli.length; this.scelto = 0; if (!this.dito) { $('suggerisci').hidden = false; this.scegli(0); }
  }
  scegli(n) { const B = [$('s_esplora'), $('s_livelli')].filter(b => !b.hidden); this.scelto = Math.max(0, Math.min(B.length - 1, n)); B.forEach((b, i) => b.classList.toggle('scelto', i === this.scelto)); B[this.scelto].focus({ preventScroll: true }); }

  // ---- la griglia
  monta() { // una targa per livello; il contenuto lo mette carte()
    const G = $('targhe'), D = this.gruppi.length > 1 ? this.gruppi : []; G.textContent = ''; let ora = null, num = 0; this.el = this.livelli.map((l, i) => {
      const g = D.find(g => g.id === l.gruppo); if (g && g !== ora) { ora = g; num = 0; const h = crea('div', 'gruppo'), t = crea('h2', '', T(g.nome)), q = D[(D.indexOf(g) + 1) % D.length], v = crea('button', 'salta', T(q.nome)); h.append(t, g.conto = crea('span')); v.innerHTML += `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${D.indexOf(q) > D.indexOf(g) ? 'M12 4v15M5 12.5l7 7 7-7' : 'M12 20V5M5 11.5l7-7 7 7'}"/></svg>`; v.tabIndex = -1; v.setAttribute('aria-label', T('Vai a {nome}', { nome: T(q.nome) })); v.onclick = () => this.alGruppo(q); h.append(v); g.el = h; G.append(h); } num++;
      const nome = T(l.nome), b = crea('button', 'targa'), n = crea('b', '', nome), c = crea('small', '', T(l.cosa)), giu = crea('span', 'giu'), d = crea('span', 'dadi'), t = crea('i', 'record'), u = this.immagini[l.mezzo || 'piedi']; b.style.setProperty('--m', `${-(i * 137) % 420}px ${-(i * 71) % 260}px`); n.style.setProperty('--parola', parola(nome)); d.innerHTML = [0, 1, 2].map(() => usa('dado')).join(''); const q = crea('span', 'esce'); q.append(d, t); giu.append(q); if (u) { const im = new Image(); im.src = u; im.alt = ''; im.draggable = false; if (!l.mezzo) im.className = 'piedi'; giu.append(im); }
      const s = crea('span', 'serrato'); s.innerHTML = usa('lucchetto'); b.append(n, c, giu, s, crea('i', 'numero', num)); b.onclick = () => this.tocca(i); G.append(b); return { b, d, t, s, num, im: giu.querySelector('img') };
    }); $('bandiera').hidden = !this.livelli.length; this.carte(this.salvati);
  }
  carte(salvati) {
    this.salvati = salvati; let dadi = 0; this.livelli.forEach((l, i) => {
      const { b, d, t, num, im } = this.el[i], r = salvati[l.id], k = r ? r.dadi || 0 : 0, su = this.aperto(l, i, salvati, this.livelli); dadi += k; b.classList.toggle('chiusa', !su); b.classList.toggle('fatta', k > 0); b.setAttribute('aria-disabled', !su); [...d.children].forEach((e, j) => { e.firstElementChild.setAttribute('href', j < k ? '#dado' : '#vuoto'); }); const tempo = r && Number.isFinite(r.tempo) ? orologio(r.tempo) : ''; t.textContent = tempo;
      const m = this.mezzoDi(l), chi = T(m ? this.nomi[m] || m : 'a piedi'), u = m && this.immagini[m]; if (im && u && m !== l.mezzo !== !!im.dataset.m) { im.src = u; im.dataset.m = m !== l.mezzo ? m : ''; } b.setAttribute('aria-label', `${num}. ${T(l.nome)}. ` + (su ? `${T(l.cosa)}. ${chi}. ${k ? T('Dadi: {a} su {b}', { a: k, b: 3 }) : T('Da fare')}${tempo ? `. ${T('Record')}: ${tempo}` : ''}` : T('Chiuso')));
    });
    for (const g of this.gruppi) if (g.conto) { const Q = this.livelli.filter(l => l.gruppo === g.id); g.conto.textContent = T('{a} di {b}', { a: Q.filter(l => salvati[l.id] && salvati[l.id].dadi).length, b: Q.length }); }
    const n = this.livelli.length, f = this.fatti; $('l_conto').textContent = T('{a} di {b}', { a: f, b: n }); $('l_dadi').lastElementChild.textContent = `${dadi} / ${n * 3}`; $('l_dadi').setAttribute('aria-label', T('Dadi: {a} su {b}', { a: dadi, b: n * 3 })); if ($('s_fatti')) $('s_fatti').textContent = f ? T('{a} di {b} fatti', { a: f, b: n }) : T('{n} prove da fare', { n });
  }
  /** Porta in cima un gruppo, e il fuoco sul suo primo livello */
  alGruppo(g) { const G = $('targhe'), i = this.daFare(g.id); this.el[i].b.focus({ preventScroll: true }); G.scrollTo({ top: g.el.offsetTop - G.offsetTop, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
  /** Il primo aperto e ancora da fare (di un gruppo, se detto), altrimenti il primo */
  daFare(...g) { const q = l => !g.length || l.gruppo === g[0], i = this.livelli.findIndex((l, i) => q(l) && this.el[i].b.getAttribute('aria-disabled') !== 'true' && !(this.salvati[l.id] && this.salvati[l.id].dadi)); return i >= 0 ? i : g.length ? this.livelli.findIndex(q) : 0; }
  tocca(i) { const l = this.livelli[i], b = this.el[i].b; if (b.getAttribute('aria-disabled') === 'true') { this.dillo(T('Prima finiscine un altro')); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); return; } this.ultimo = l; this.dillo(T('Preparo il mezzo...'), 20000); this.chiama('alLivello', l.id); } // la lista la chiude il motore, quando il mezzo è pronto: chiuderla subito fa rivedere il titolo, come se il tocco non avesse funzionato
  /** Un'altra lingua: si riscrive tutto quello che si legge nella lista e nel livello */
  lingua() { this.monta(); this.v.barra = this.v.avviso = this.v.tempo = undefined; }
  dillo(t, ms = 2600) { const e = $('l_dico'); e.textContent = t; clearTimeout(this.tDico); this.tDico = setTimeout(() => { e.textContent = ''; }, ms); }
  lista(aperta) {
    if (aperta === this.inLista) return; const L = $('livelli'); L.hidden = !aperta; for (const n of ['alto', 'comandi']) $(n).inert = aperta; $('l_dico').textContent = ''; const av = this.titolo;
    if (aperta) { if (!$('pannello').hidden) $('chiudi').click(); this.lascia(false); this.togliEsito(); scrivi($('l_esci'), av ? 'Indietro' : 'Esplora'); this.carte(this.salvati); const u = this.ultimo, i = u && this.gruppi.length > 1 ? this.daFare(u.gruppo) : this.daFare(); const b = this.el[i] && this.el[i].b; $('targhe').scrollTop = 0; if (b) { b.focus({ preventScroll: true }); const G = $('targhe'), giu = b.offsetTop - G.offsetTop + b.offsetHeight - G.clientHeight; if (giu > 0) G.scrollTop = giu + 8; } }
    else if (av && !this.dito) this.scegli(this.scelto || 0);
    if (!av) this.chiama('alPannello', aperta);
  }
  /** Chiusa a mano: dal titolo si torna al titolo, altrimenti si va a esplorare */
  indietro() { const av = this.titolo; this.lista(false); this.chiama(av ? 'alAnnulla' : 'alEsplora'); }

  // ---- durante il livello
  dentro(si) { if (this.v.dentro === si) return; this.v.dentro = si; document.body.classList.toggle('livello', si); const b = $('bandiera'); etichetta(b, si ? 'Esci dal livello' : 'Livelli'); cartiglio(b, si ? 'Esci dal livello' : 'Livelli', ' (L)'); if (si) b.setAttribute('aria-expanded', false); else b.removeAttribute('aria-expanded'); }
  inizio({ nome, cosa, comandi }) {
    this.togliEsito(); this.lascia(false); this.dentro(true); $('titolo').getAnimations().forEach(a => a.cancel()); const e = $('annuncio'); e.children[0].textContent = T(nome); e.children[1].textContent = [cosa, comandi].filter(Boolean).map(k => T(k)).join('\n'); e.getAnimations().forEach(a => a.cancel()); e.animate([{ opacity: 0, transform: 'scale(1.10)' }, { opacity: 1, transform: 'none', offset: .08 }, { opacity: 1, offset: .86 }, { opacity: 0 }], { duration: 4600, easing: 'ease-out' }); $('targhetta').classList.add('presenta'); clearTimeout(this.tPres); this.tPres = setTimeout(() => $('targhetta').classList.remove('presenta'), 4300);
  }
  /** 3, 2, 1 e poi 0 (o 'VIA') */
  conto(n) { const via = !Number(n), e = $('scatto'); this.dentro(true); e.textContent = via ? T('Via') : n; e.classList.toggle('verde', via); e.getAnimations().forEach(a => a.cancel()); e.animate(via ? [{ opacity: 1, transform: 'scale(1)' }, { opacity: 1, transform: 'scale(1.08)', offset: .45 }, { opacity: 0, transform: 'scale(1.5)' }] : [{ opacity: 0, transform: 'scale(1.7)' }, { opacity: 1, transform: 'none', offset: .16 }, { opacity: 1, offset: .74 }, { opacity: 0, transform: 'scale(.92)' }], { duration: via ? 800 : 980, easing: 'ease-out' }); }
  /** Scrive nella pagina solo se il valore da mostrare è cambiato */
  se(k, v, f) { if (this.v[k] !== v) { this.v[k] = v; f(v); } }
  /** Chiamato a ogni quadro. barra: come si chiama ciò che si consuma (di base Salute) */
  stato({ tempo = null, limite = null, conto = null, salute = null, distanza = null, angolo = null, avviso = null, barra = 'Salute' }) {
    if (!$('esito').hidden) return; this.dentro(true); this.se('hud', true, () => { $('targhetta').hidden = false; });
    const t = tempo == null ? null : limite == null ? Math.floor(tempo) : Math.ceil(Math.max(0, limite - tempo)), s = t == null ? -1 : Math.min(599, t); this.se('tempo', s, s => { $('orologio').hidden = s < 0; if (s < 0) return; this.minuti(Math.floor(s / 60)); this.secondi(s % 60); $('orologio').setAttribute('aria-label', `${T(limite == null ? 'Tempo' : 'Mancano')}: ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); });
    this.se('fretta', limite != null && s >= 0 && s <= 10, v => $('targhetta').classList.toggle('fretta', v)); this.se('miccia', limite != null && tempo != null ? Math.round(Math.max(0, 1 - tempo / limite) * 100) : -1, v => { $('miccia').hidden = v < 0; if (v >= 0) $('miccia').firstElementChild.style.transform = `scaleX(${v / 100})`; });
    this.se('conto', conto ? conto[0] + ' / ' + conto[1] : '', v => { const e = $('t_conto'); e.hidden = !v; e.textContent = v; if (v) e.setAttribute('aria-label', T('{a} di {b}', { a: conto[0], b: conto[1] })); if (v && conto[0] && e.animate) e.animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' }); });
    this.se('vuota', s < 0 && !conto, v => { $('t_su').hidden = v; });
    this.se('metri', distanza == null ? '' : metri(distanza), v => { $('t_metri').textContent = v; $('t_metri').hidden = !v; }); this.se('gradi', angolo == null ? null : Math.round(angolo * 57.2958), v => { const e = $('t_freccia'); if (v == null) return void (e.style.display = 'none'); e.style.display = ''; e.firstElementChild.style.transform = `rotate(${v}deg)`; }); this.se('mira', distanza != null || angolo != null, v => { $('t_mira').hidden = !v; });
    this.se('salute', salute == null ? -1 : Math.round(Math.max(0, Math.min(1, salute)) * 50), v => { const e = $('t_salute'); e.hidden = v < 0; if (v < 0) return; e.lastElementChild.firstElementChild.style.transform = `scaleX(${v / 50})`; e.classList.toggle('poca', v <= 15); e.setAttribute('aria-valuenow', v * 2); }); this.se('barra', salute == null ? '' : T(barra), v => { if (v) { $('t_salute').firstElementChild.textContent = v; $('t_salute').setAttribute('aria-label', v); } });
    this.se('avviso', avviso || '', v => { const e = $('t_avviso'); if (v) e.textContent = v; e.classList.toggle('su', !!v); if (!v) e.textContent = ''; });
  }
  /** Bottone tondo per chi cammina. alTieni(true) quando si preme, alTieni(false) quando si lascia; quanto: 0..1, il giro attorno al bottone. Si può chiamare a ogni quadro */
  azione(testo, alTieni, quanto = 0) {
    if (alTieni) this.alTieni = alTieni; if (!testo && this.v.azione) this.tieni(false); this.se('azione', testo || '', v => { document.body.classList.toggle('azione', !!v); const e = $('azione'); e.hidden = !v; if (v) { e.lastElementChild.textContent = v + (this.dito ? '' : ' (F)'); e.setAttribute('aria-label', v); } }); this.se('quanto', Math.round((quanto || 0) * 40), v => $('azione').style.setProperty('--q', v / 40));
  }
  tieni(si) { if (!!this.tenuto === si) return; this.tenuto = si; $('azione').classList.toggle('giu', si); if (this.alTieni) this.alTieni(si); }
  /** Chi cammina con il mouse lo ha legato alla visuale: per premere un bottone gli serve libero */
  libera() { if (document.pointerLockElement) document.exitPointerLock(); }
  /** La targhetta per uscire o ricominciare, sotto il bottone in alto */
  lascia(su, tasti = false) { // tasti: aperta dalla tastiera, il fuoco va su Esci e finché resta lì non si chiude da sola
    const e = $('lascia'); clearTimeout(this.tLascia); if (e.hidden === !su) return; e.hidden = !su; if (su) this.libera(); else if (e.contains(document.activeElement)) document.activeElement.blur(); if (this.v.dentro) $('bandiera').setAttribute('aria-expanded', !!su); if (!su) return; if (tasti) $('x_esci').focus({ preventScroll: true }); const via = () => { this.tLascia = setTimeout(() => e.contains(document.activeElement) ? via() : this.lascia(false), 5000); }; via();
  }
  via() { this.azione(null); this.alTieni = null; this.lascia(false); this.togliEsito(); this.dentro(false); $('targhetta').hidden = true; for (const n of ['annuncio', 'scatto']) $(n).getAnimations().forEach(a => a.cancel()); const d = this.v.dentro; this.v = { dentro: d, azione: '' }; $('t_avviso').textContent = ''; $('t_avviso').classList.remove('su'); }

  // ---- com'è andata
  esito({ riuscito, motivo, quanto, tempo, record, dadi = 0, prossimo }) {
    this.libera(); this.azione(null); this.lascia(false); this.dentro(true); $('targhetta').hidden = true; this.v.hud = false; for (const n of ['annuncio', 'scatto']) $(n).getAnimations().forEach(a => a.cancel()); const E = $('esito'), D = $('e_dadi'); E.classList.toggle('male', !riuscito);
    $('e_titolo').textContent = riuscito ? T('Fatto') : motivo || T('Non ce l\'hai fatta'); $('e_motivo').textContent = (riuscito ? motivo : quanto) || ''; D.hidden = !riuscito; D.innerHTML = [0, 1, 2].map(i => `<span>${usa('vuoto')}${i < dadi ? usa('dado', 'su') : ''}</span>`).join(''); D.setAttribute('aria-label', T('Dadi: {a} su {b}', { a: dadi, b: 3 })); [...D.querySelectorAll('.su')].forEach((e, i) => { e.style.animationDelay = .35 + i * .5 + 's'; });
    const c = riuscito && Number.isFinite(tempo); $('e_tempo').hidden = !c; if (c) { $('e_tempo').firstElementChild.textContent = orologio(tempo); $('e_record').hidden = !record; $('e_record').style.animationDelay = .5 + dadi * .5 + 's'; }
    $('e_avanti').hidden = !(riuscito && prossimo); scrivi($('e_rifai'), riuscito ? 'Rifai' : 'Riprova'); $('e_rifai').classList.toggle('primo', !riuscito); $('e_menu').classList.toggle('primo', !!riuscito && !prossimo);
    this.daEsito = performance.now(); E.hidden = false; const p = E.querySelector('button.primo:not([hidden])'); if (p) p.focus({ preventScroll: true }); this.tDadi.forEach(clearTimeout); this.tDadi = riuscito ? Array.from({ length: dadi }, (_, i) => setTimeout(() => this.chiama('alDado', i + 1), 350 + i * 500 + 420)) : [];
  }
  togliEsito() { this.tDadi.forEach(clearTimeout); this.tDadi = []; $('esito').hidden = true; }

  // ---- dita e tasti
  ascolta() {
    const su = (id, f) => { const b = $(id); b.addEventListener('click', e => { e.stopPropagation(); if (e.detail) b.blur(); f(e); }); }, A = $('avvio');
    if (A) { $('a_privacy').addEventListener('click', e => e.stopPropagation()); su('s_esplora', () => this.chiama('alEsplora')); su('s_livelli', () => this.lista(true)); A.addEventListener('click', () => { if (this.primo) this.primo(); else if (A.classList.contains('pronto') && this.titolo) this.chiama('alEsplora'); }); // primo: la prima volta c'è solo Comincia (film/regia.js), e tutto lo schermo vale come quel bottone
      ['s_esplora', 's_livelli'].forEach((k, i, B) => $(k).addEventListener('focus', () => { if (this.dito) return; this.scelto = i; B.forEach((k, j) => $(k).classList.toggle('scelto', i === j)); })); } // il bordo chiaro segue anche il tasto Tab
    su('l_esci', () => this.indietro()); su('bandiera', e => { if (this.v.dentro) { if ($('esito').hidden) this.lascia($('lascia').hidden, !e.detail); } else this.lista(true); }); su('x_esci', () => { this.lascia(false); this.chiama('alEsci') || this.chiama('alMenu'); }); su('x_rifai', () => { this.lascia(false); this.chiama('alRiprova'); });
    for (const [id, n] of [['e_avanti', 'alAvanti'], ['e_rifai', 'alRiprova'], ['e_menu', 'alMenu']]) su(id, () => { if (performance.now() - this.daEsito < MOLLA) return; this.togliEsito(); this.chiama(n); });
    { const b = $('azione'); b.addEventListener('pointerdown', e => { e.preventDefault(); this.tieni(true); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => this.tieni(false)); addEventListener('blur', () => this.tieni(false)); document.addEventListener('visibilitychange', () => document.hidden && this.tieni(false)); }
    const preso = e => { e.preventDefault(); e.stopImmediatePropagation(); };
    // prima di Comandi: con la griglia o l'esito davanti le frecce scelgono, non guidano
    addEventListener('keydown', e => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.key === 'Tab') return;
      if (this.inLista) { const v = VERSO[e.code] || WASD[e.code]; if (v) { this.sposta($('livelli'), v); return preso(e); } if (e.key === 'Escape' || e.code === 'KeyL') { this.indietro(); return preso(e); } if (!INVIO.has(e.code)) e.stopImmediatePropagation(); else if (e.repeat) preso(e); else e.stopImmediatePropagation(); return; }
      if (this.titolo && INVIO.has(e.code) && (document.activeElement === $('a_lingua') || document.activeElement === $('a_privacy'))) return e.stopImmediatePropagation(); if (this.titolo && this.primo) { if (INVIO.has(e.code) && !e.repeat) { this.primo(); preso(e); } return; }
      if (this.titolo) { if (!$('avvio').classList.contains('pronto') || /^(Shift|Control|Alt|Meta|Escape|CapsLock|F\d+)/.test(e.key)) return; const v = VERSO[e.code]; if (v) { this.scegli(this.scelto + (v[0] || v[1])); return preso(e); } if (e.repeat) return; if (INVIO.has(e.code) && document.activeElement === $('s_livelli')) $('s_livelli').click(); else this.chiama('alEsplora'); return preso(e); }
      if (!$('esito').hidden) { const v = VERSO[e.code] || WASD[e.code]; if (v) { this.sposta($('esito'), v); return preso(e); } if (INVIO.has(e.code) && e.repeat) return preso(e); if (e.code === 'KeyR') { $('e_rifai').click(); return preso(e); } return; }
      if (e.key === 'Escape' && this.v.dentro && $('pannello').hidden) { this.lascia($('lascia').hidden, true); return preso(e); }
      if (!$('lascia').hidden && !e.repeat && (VERSO[e.code] || WASD[e.code])) this.lascia(false); // si torna a guidare
      if (this.v.azione && (e.code === 'KeyF' || (e.code === 'KeyE' && !document.body.classList.contains('vicino')))) { if (!e.repeat) this.tieni(true); preso(e); }
    }, true);
    addEventListener('keyup', e => { if (e.code === 'KeyF' || e.code === 'KeyE') this.tieni(false); }, true);
  }
  /** Con le frecce al bottone più vicino da quella parte */
  sposta(dove, [vx, vy]) {
    const B = [...dove.querySelectorAll('button')].filter(b => b.offsetParent && b.tabIndex >= 0), ora = document.activeElement, q = b => { const r = b.getBoundingClientRect(); return [(r.left + r.right) / 2, (r.top + r.bottom) / 2]; }; if (!B.includes(ora)) return B[0] && B[0].focus(); const [x, y] = q(ora); let m = null, md = 1e9;
    for (const b of B) { if (b === ora) continue; const [a, c] = q(b), av = (a - x) * vx + (c - y) * vy, lato = Math.abs((a - x) * vy) + Math.abs((c - y) * vx); if (av < 4) continue; const d = av + lato * 3; if (d < md) { md = d; m = b; } } if (m) { m.focus(); m.scrollIntoView({ block: 'nearest' }); }
  }
}
