// Le scritte del gioco. Nel codice sono in italiano e fanno da chiave: T('Comincia') dà la scritta nella lingua scelta, T('{a} di {b}', { a: 3, b: 24 }) ci mette dentro i valori (un valore può essere una funzione).
// Quello che segue | serve solo a distinguere due scritte uguali in italiano: 'Salta|film' si legge Salta.
// I dizionari e la schermata di scelta sono in un programma a parte (lingue/pagina.js) che parte prima del gioco. Dove non c'è, come nelle prove senza pagina, resta l'italiano.
export const nuda = k => { const i = k.indexOf('|'); return i < 0 ? k : k.slice(0, i); };
export const lingua = globalThis.__lingua || { id: 'it', virgola: ',', scelta: true, toccata: false, di: nuda, alCambio() {}, alla() {} };
export const T = (k, v) => { const s = (globalThis.__lingua || lingua).di(k); return v ? s.replace(/\{(\w+)\}/g, (_, n) => typeof v[n] === 'function' ? v[n]() : v[n]) : s; };
/** Un numero con i decimali come si scrivono in quella lingua */
export const decimale = (x, n) => x.toFixed(n).replace('.', (globalThis.__lingua || lingua).virgola);
/** Quanto è larga una scritta, in lettere: quelle d'Asia contano due, i segni sopra e sotto niente */
export const largo = s => { let n = 0; for (const c of s) n += /\p{Mn}/u.test(c) ? 0 : /[\u1100-\u115f\u2e80-\u33ff\u3400-\u9fff\uac00-\ud7a3\uf900-\ufaff\uff00-\uff60]/.test(c) ? 2 : 1; return n; };
// Chi scrive con queste tre non deve pensare al cambio di lingua: l'elemento si ricorda la chiave e riscrivi() rifà tutto. --n, la larghezza in lettere, serve allo stile per stringere le parole lunghe
export const scrivi = (e, k, v, dopo = '') => { e.__t = k ? [k, v, dopo] : null; const s = k ? T(k, v) + dopo : ''; if (e.textContent !== s) { e.textContent = s; e.style.setProperty('--n', largo(s) || 1); } return e; };
export const etichetta = (e, k, v) => { e.__e = [k, v]; e.setAttribute('aria-label', T(k, v)); return e; };
export const cartiglio = (e, k, dopo = '') => { e.__c = [k, dopo]; e.title = T(k) + dopo; return e; };
export const riscrivi = radice => { for (const e of radice.querySelectorAll('*')) { if (e.__t) scrivi(e, ...e.__t); if (e.__e) etichetta(e, ...e.__e); if (e.__c) cartiglio(e, ...e.__c); } };
