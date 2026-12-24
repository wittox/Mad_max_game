// Ruggine: la prima auto, quella con cui si parte. Vecchia muscle car inventata.
import { AUTO } from '../parametri.js';
import { creaAuto, creaVetri, creaRuota } from '../modello_auto.js';

export default {
  id: 'ruggine', nome: 'Ruggine', P: AUTO,
  corpo: creaAuto, vetri: creaVetri, ruote: [() => creaRuota(false), () => creaRuota(true)],
  scorte: [{ p: [.18, 1.085, -2.02], rot: [0, 0, Math.PI / 2], asse: 0 }],
  volante: { p: [.37, .895, .305], inc: .42 }, strumenti: { p: [.37, .872, .418], inc: -.12 }, tergi: { x: [.38, -.22], y: .93, r: .33, z: .02 },
  vista: { dist: 5.7, alt: 2.02, mira: 1.02, dentro: [.37, 1.125, -.33], inc: .075, siede: { piedi: [.49, .46], schiena: .42, giu: .04 } },
  ombra: [.62, 2.0], fiamme: [{ p: [.99, .28, -.84], d: [.45, .05, -1], r: .05, l: .55, quando: 'cambio', due: true }],
  prove: { t100: [6.3, 7.7], frena: [44, 51] },
};
