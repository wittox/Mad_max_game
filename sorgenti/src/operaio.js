// Gira dentro un Web Worker: riceve un lavoro, manda indietro il risultato senza copiarlo.
import { LAVORI } from './lavoro.js';
const pacchi = (o, S = new Set()) => { if (o && typeof o === 'object') { if (ArrayBuffer.isView(o)) S.add(o.buffer); else for (const k in o) pacchi(o[k], S); } return S; };
self.onmessage = e => { const { n, cosa, dato } = e.data; try { const r = LAVORI[cosa](dato, p => self.postMessage({ n, p })); self.postMessage({ n, r }, [...pacchi(r)]); } catch (x) { self.postMessage({ n, errore: String(x && x.stack || x) }); } };
