// Un Modello (vedi attrezzi.js) i cui vertici sanno anche quali ossa seguire.
import { Modello, V } from '../attrezzi.js';
import { OSSA, OSSO } from './scheletro.js';
const figli = OSSA.map((_, i) => OSSA.map((o, k) => o.padre === i ? k : -1).filter(k => k >= 0));
// il tratto coperto da ogni osso: dal suo perno al perno del figlio principale (le punte proseguono dritte)
const FINE = { testa: [0, 1.80, .02], manoS: [.675, .945, .03], manoD: [-.675, .945, .03], puntaS: [.12, .02, .19], puntaD: [-.12, .02, .19], falda2S: [.125, .38, -.16], falda2D: [-.125, .38, -.16], lembo2S: [.165, .38, .10], lembo2D: [-.165, .38, .10], sciarpa2: [-.09, 1.08, -.19] }, PRIMO = { bacino: 'vita', petto: 'collo' };
const TRATTO = OSSA.map((o, i) => { const f = FINE[o.nome] || (figli[i].length ? OSSA[PRIMO[o.nome] ? OSSO[PRIMO[o.nome]] : figli[i][0]].p : V.add(o.p, [0, .1, 0])); return [o.p, f]; });
const dist = (p, [a, b]) => { const d = V.sub(b, a), t = Math.max(0, Math.min(1, V.p(V.sub(p, a), d) / (V.p(d, d) || 1))); return V.l(V.sub(p, V.add(a, d, t))); };

export class Pelle extends Modello {
  constructor() { super(); this.o = []; this.w = []; this.z = []; this.zaino = 0; this.segue = () => [[0, 1]]; }
  /** Tutto ciò che viene dopo segue rigido un osso solo: M.rigido('testa') */
  rigido(nome) { const i = OSSO[nome]; if (i === undefined) throw new Error('osso sconosciuto: ' + nome); this.segue = () => [[i, 1]]; return this; }
  /** Ciò che viene dopo si piega fra più ossa, secondo la distanza da ognuna. durezza: 2 = molto sfumato, 4 = normale, 8 = quasi rigido */
  morbido(nomi, durezza = 4) { const I = nomi.map(n => { if (OSSO[n] === undefined) throw new Error('osso sconosciuto: ' + n); return OSSO[n]; }); this.segue = p => I.map(i => [i, 1 / Math.pow(dist(p, TRATTO[i]) + .008, durezza)]); return this; }
  /** Pesi decisi a mano: f([x, y, z]) -> [['petto', .7], ['braccioS', .3]] */
  pesi(f) { this.segue = p => f(p).map(([n, k]) => [OSSO[n], k]); return this; }
  // zaino = 1: ciò che viene dopo sparisce quando ci si siede al volante, se no bucherebbe lo schienale
  vert(p, n) {
    this.z.push(this.zaino); const id = super.vert(p, n), q = this.p.slice(-3), L = this.segue(q).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 4); let s = 0; for (const x of L) s += x[1];
    for (let k = 0; k < 4; k++) { this.o.push(L[k] ? L[k][0] : 0); this.w.push(L[k] ? L[k][1] / s : 0); } return id;
  }
  fine() { return { ...super.fine(), o: new Uint8Array(this.o), z: new Uint8Array(this.z), w: new Float32Array(this.w) }; }
}
