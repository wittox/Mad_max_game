// Ruggine: la prima auto, quella con cui si parte. Un vecchio coupé V8 inventato, tenuto in vita con i pezzi di dieci altre auto.
import { AUTO } from '../parametri.js';
import { creaAuto, creaVetri, creaRuota, BOCCHE, SCORTA } from '../modello_auto.js';

export default {
  id: 'ruggine', nome: 'Ruggine', P: AUTO,
  corpo: creaAuto, vetri: creaVetri, ruote: [() => creaRuota(false), () => creaRuota(true)],
  scorte: [{ p: SCORTA.p, rot: [SCORTA.a, 0, Math.PI / 2], asse: 0 }],
  volante: { p: [.37, .895, .305], inc: .42 }, strumenti: { p: [.37, .872, .418], inc: -.12 }, tergi: { x: [.38, -.22], y: .93, r: .33, z: .02 },
  vista: { dist: 5.7, alt: 2.02, mira: 1.02, dentro: [.37, 1.125, -.33], inc: .075, siede: { piedi: [.49, .46], schiena: .42, giu: .04 } },
  ombra: [.62, 2.0],
  // a ogni cambiata sputano tutte e sette le canne, a tavoletta restano accese le due più basse
  fiamme: BOCCHE.flatMap(({ p, d }, i) => [{ p, d, r: .050, l: .62 - .07 * (i % 4), quando: 'cambio' }, ...(i === 3 || i === 6 ? [{ p, d, r: .040, l: .26, quando: 'gas' }] : [])]),
  fumo: [BOCCHE[1], BOCCHE[5]].map(({ p }) => ({ p, col: [.05, .045, .04], quanto: .8 })),
  prove: { t100: [6.3, 7.7], frena: [44, 51] },
};
