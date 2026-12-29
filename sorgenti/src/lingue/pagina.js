// La lingua. Questo programma è piccolo e sta nella pagina prima del gioco: la scelta compare subito, mentre il resto si sta ancora scaricando.
import { LINGUE } from './elenco.js'; import { K, D } from 'dizionario'; import { misuraPalco } from '../palco.js'; import { nuda, riscrivi } from '../lingua.js';
const CHIAVE = 'ruggine.lingua', $ = id => document.getElementById(id), posto = new Map(K.map((k, i) => [k, i])), ascolta = [], attese = [], P = $('lingue'), G = $('li_griglia'), radice = document.documentElement;
const salvata = () => { try { const s = localStorage.getItem(CHIAVE); return LINGUE.some(l => l.id === s) ? s : null; } catch { return null; /* memoria non disponibile */ } };
/** La prima lingua del telefono che il gioco conosce, altrimenti l'inglese */
const delTelefono = () => { for (const q of window.__lingue_telefono || navigator.languages || [navigator.language]) { const b = String(q).toLowerCase().split(/[-_]/)[0], l = LINGUE.find(l => l.id === (b === 'in' ? 'id' : b)); if (l) return l.id; } return 'en'; };
let qui = salvata(); const prova = navigator.webdriver && !window.__lingue; /* le prove automatiche giocano in italiano, se non chiedono la scelta */
/** scelta: qualcuno l'ha già scelta; toccata: scelta adesso, con un dito (il suono è sveglio: il filmato può partire da solo); manca: le scritte che non stanno nel dizionario, per le prove */
const L = window.__lingua = {
  id: qui || (prova ? 'it' : delTelefono()), scelta: !!qui || prova, toccata: false, manca: new Set(), LINGUE, audio: null, suono: null,
  get virgola() { return LINGUE.find(l => l.id === L.id).virgola; },
  di(k) { const i = posto.get(k); if (i === undefined) { L.manca.add(k); return nuda(k); } return L.id !== 'it' && D[L.id][i] || nuda(k); },
  /** f a ogni cambio di lingua, dopo che le scritte ferme sono già state rifatte */
  alCambio(f) { ascolta.push(f); },
  /** f appena una lingua è stata scelta: subito, se lo era già */
  alla(f) { if (L.scelta) f(); else attese.push(f); },
  apri() { mostra(true); }, cambia(id) { L.id = id; vesti(); for (const f of ascolta) f(id); },
};
const m = document.createElement('canvas').getContext('2d'), vesti = () => { const l = LINGUE.find(l => l.id === L.id); radice.lang = l.html || l.id; riscrivi($('palco')); for (const e of document.querySelectorAll('[data-lingua]')) e.textContent = l.nome; m.font = '17px ' + getComputedStyle(document.body).fontFamily; for (const r of document.querySelectorAll('.tre')) r.style.setProperty('--testo', Math.ceil([...r.querySelectorAll('button,span:not(.seg)')].reduce((n, e) => n + m.measureText(e.textContent).width, 0))); for (const b of G.children) { const si = b.dataset.id === L.id; b.classList.toggle('dipinta', si); b.setAttribute('aria-pressed', L.scelta && si); } };
/** Il tocco sulla lingua è il primo di chi gioca: sveglia il suono, che da solo non può partire, e sul telefono prende tutto lo schermo */
const sveglia = () => {
  if (L.suono) L.suono(); else { const A = window.AudioContext || window.webkitAudioContext; if (A && !L.audio) try { const c = L.audio = new A({ latencyHint: 'interactive' }), s = c.createBufferSource(); c.resume().catch(() => {}); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start(); } catch { /* senza audio si gioca lo stesso */ } }
  const f = radice.requestFullscreen || radice.webkitRequestFullscreen; if (f && matchMedia('(pointer: coarse)').matches && (document.fullscreenEnabled || document.webkitFullscreenEnabled) && !(document.fullscreenElement || document.webkitFullscreenElement)) Promise.resolve(f.call(radice)).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {});
};
const dito = matchMedia('(pointer: coarse)'), aperta = () => !P.hidden && !P.classList.contains('via'), mia = () => { const b = G.querySelector('.dipinta') || G.firstElementChild; if (!dito.matches) b.focus({ preventScroll: true }); };
let tVia = 0, ritorno = null; const mostra = si => { clearTimeout(tVia); if (si) { ritorno = document.activeElement; P.hidden = false; P.classList.remove('via'); P.classList.toggle('prima', !L.scelta); mia(); } else { P.classList.add('via'); tVia = setTimeout(() => { P.hidden = true; }, 320); if (ritorno && ritorno.isConnected && ritorno !== document.body && !dito.matches) ritorno.focus({ preventScroll: true }); else if (document.activeElement) document.activeElement.blur(); } };
addEventListener('focusin', e => { if (aperta() && !P.contains(e.target)) { ritorno = e.target; mia(); } }); // il gioco dietro, appena pronto, vorrebbe il fuoco sui suoi bottoni: lo riavrà alla fine
const scegli = id => { if (!aperta()) return; const prima = !L.scelta; if (prima) { L.toccata = true; sveglia(); } L.scelta = true; try { localStorage.setItem(CHIAVE, id); } catch { /* memoria non disponibile */ } L.cambia(id); mostra(false); for (const f of attese.splice(0)) f(); };

// le scritte ferme della pagina: ogni elemento si ricorda la sua chiave
for (const e of $('palco').querySelectorAll('*')) { const t = e.children.length ? '' : e.textContent.trim(); if (posto.has(t)) e.__t = [t, undefined, '']; const a = e.getAttribute('aria-label'), c = e.getAttribute('title'), m = c && c.match(/^(.*?)( \(\w\))?$/); if (a && posto.has(a)) e.__e = [a]; if (m && posto.has(m[1])) e.__c = [m[1], m[2] || '']; }
for (const l of LINGUE) { const b = document.createElement('button'), s = document.createElement('span'); b.className = 'lastra'; b.lang = l.html || l.id; b.dataset.id = l.id; s.textContent = l.nome; b.append(s); b.style.setProperty('--m', `${-(G.children.length * 137) % 420}px ${-(G.children.length * 71) % 260}px`); b.onclick = e => { e.stopPropagation(); scegli(l.id); }; G.append(b); }
$('li_esci').onclick = e => { e.stopPropagation(); mostra(false); }; for (const b of document.querySelectorAll('.b_lingua')) b.addEventListener('click', e => { e.stopPropagation(); if (e.detail) b.blur(); mostra(true); });
// con la scelta davanti i tasti sono suoi: questo ascolto è il primo della pagina, il gioco dietro non li vede
addEventListener('keydown', e => {
  if (!aperta() || e.ctrlKey || e.altKey || e.metaKey || e.key === 'Tab') return; e.stopImmediatePropagation(); if (e.key === 'Escape') { e.preventDefault(); if (L.scelta) mostra(false); return; } if (e.repeat && (e.key === 'Enter' || e.key === ' ')) return e.preventDefault();
  const B = [...G.children], i = B.indexOf(document.activeElement), n = getComputedStyle(G).gridTemplateColumns.split(' ').length, v = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -n, ArrowDown: n }[e.key]; if (v) { e.preventDefault(); const b = B[i < 0 ? 0 : i + v]; if (b) b.focus({ preventScroll: true }); }
}, true);
misuraPalco(); addEventListener('resize', misuraPalco); vesti(); if (!L.scelta) mostra(true);
