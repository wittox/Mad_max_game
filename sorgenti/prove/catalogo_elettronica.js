// Catalogo fotografico dei pezzi di src/recupero/elettronica.js: ogni pagina è una fila di pezzi con accanto una persona alta 1,80 m.
// node prove/studio.mjs catalogo <cartella> "cam:x,y,z,mx,my,mz,fov" --file prove/catalogo_elettronica.js --pezzo pagina1 --w 1280 --h 720 [--tempo 5.4]
// pagina1 robot, attrezzi, pagina2 comandi e cavi, pagina3 schermi e strumenti, pagina4 corrente, pagina5 sole e antenne, pagina6 luci e insegne, pagina7 distributore colonnina bancomat, pagina8 cartellone, pagina9 tutte le insegne, pagina10 versioni leggere
import { Modello, ruota, morbida } from '../src/attrezzi.js';
import * as E from '../src/recupero/elettronica.js';

/** Persona stilizzata alta 1,80 m con gli stivali, in piedi in (x, z) */
function persona(M, x, z, g = 0) {
  M.con([x, 0, z], ruota(0, g, 0), 1, () => {
    M.stoffa([.10, .075, .055]); M.ambo(() => { M.tubo([[.10, .10, 0], [.105, .50, .015], [.085, .90, 0]], t => .058 + .025 * t, 8); M.scatola([.105, .05, .035], [.05, .05, .13], .025); });
    M.stoffa([.19, .145, .10]); M.tubo([[0, .88, 0], [0, 1.05, .005], [0, 1.28, .01], [0, 1.44, -.005], [0, 1.50, 0]], t => [.145, .150, .165, .150, .07][Math.round(t * 4)], 10); M.ambo(() => M.tubo(morbida([[.17, 1.43, 0], [.235, 1.18, -.02], [.245, .92, .05], [.24, .84, .07]], 3), t => .052 - .016 * t, 7));
    M.stoffa([.34, .21, .14]); M.tornio([[.0003, 1.52], [.055, 1.53], [.085, 1.60], [.092, 1.68], [.075, 1.76], [.0003, 1.80]], 10, [0, 0, .01], [0, 1, 0]);
  });
}
/** Banco di prova: un'asse su due cavalletti, da x0 a x1, piano a quota h */
function banco(M, x0, x1, z, h = .80, p = .32) {
  M.osso([.20, .13, .08], .9); M.scatola([(x0 + x1) / 2, h - .02, z], [(x1 - x0) / 2, .02, p], .005); for (const x of [x0 + .15, x1 - .15]) for (const s of [-1, 1]) M.tubo([[x, h - .04, z + s * p * .5], [x, 0, z + s * p * .9]], .022, 5);
}
/** Pannello di lamiera dritto per appendere i pezzi: faccia a z = 0 */
function parete(M, x0, x1, y0, y1) { M.ferro(.75, [.15, .13, .115]); M.scatola([(x0 + x1) / 2, (y0 + y1) / 2, -.03], [(x1 - x0) / 2, (y1 - y0) / 2, .03], .006); for (const x of [x0 + .1, x1 - .1]) { M.tubo([[x, y0, -.05], [x, 0, -.05]], .03, 6); M.tubo([[x, y1 - .2, -.06], [x, 0, -.7]], .022, 5); } }
/** Mette f su un punto della parete */
const appeso = (M, x, y, f) => M.con([x, y, 0], null, 1, f);
const pagina = (f, op = {}) => ({ corpo() { const M = new Modello(); f(M); return M.fine(); }, basso: [.3, 0], gusci: [], raggio: 8, ...op });
export default {
  pagina1: pagina(M => {
    persona(M, -1.75, .1, .2);
    E.braccioRobot(M, { pose: [.55, -.45, 1.85, 0, .55, 0] });
    M.con([1.75, 0, 0], ruota(0, -.4, 0), 1, () => E.braccioRobot(M, { pose: [0, .05, .25, .4, .3, 0], attrezzo: 'cesoia', luce: E.LUCI.azzurro, seme: 3 }));
    M.con([3.6, 0, -.2], ruota(0, .3, 0), 1, () => E.braccioRobot(M, { det: .5, pose: [.4, -.2, 1.5, 0, .7, 0], attrezzo: 'gancio' }));
  }),
  attrezzi: pagina(M => { // gli attrezzi del robot da soli, in piedi sul banco (+Y in su)
    persona(M, -1.45, .1, .2); banco(M, -1.1, 1.05, .2); [['pinza', -.82, {}], ['pinza', -.38, { apri: .1, col: [.12, .18, .20], seme: 4 }], ['cesoia', .0, {}], ['cesoia', .32, { apri: 0, col: [.40, .07, .03] }], ['torcia', .60, {}], ['gancio', .85, {}]].forEach(([n, x, o], i) => M.con([x, .8, .2], ruota(0, .15 - i * .05, 0), 1, () => E[n](M, o)));
  }),
  pagina2: pagina(M => {
    persona(M, -1.55, .1, .2); parete(M, -1.15, 1.15, .75, 1.75);
    appeso(M, -.75, 1.45, () => E.scatola(M)); appeso(M, -.22, 1.45, () => E.interruttori(M)); appeso(M, .20, 1.45, () => E.tastierino(M)); appeso(M, .66, 1.58, () => E.scatola(M, { sportello: 'appeso', seme: 4, col: [.36, .33, .26], luce: E.LUCI.rosso, l: .20 }));
    appeso(M, -.30, 1.10, () => E.interruttori(M, { n: 7, l: .40, seme: 9, luce: E.LUCI.azzurro })); appeso(M, .20, 1.05, () => E.tastierino(M, { luce: E.LUCI.ambra, seme: 5, codice: '7-13' }));
    E.guaina(M, [[-1.05, 1.0, .03], [-.9, .98, .03], [-.72, 1.06, .05], [-.60, .94, .04], [-.62, .82, .04]], .02, { capi: 1, verso: [0, .3, 1] }); E.guaina(M, [[.40, 1.12, .03], [.6, 1.16, .04], [.8, 1.02, .05], [1.05, 1.06, .04]], .026, { col: 'arancio', capi: 1, verso: [0, .3, 1], seme: 9 }); E.fascio(M, [[.40, .92, .02], [.6, .95, .03], [.8, .86, .04], [1.0, .88, .03]], { verso: [0, 0, 1] });
  }),
  pagina3: pagina(M => {
    persona(M, -1.45, .1, .2); parete(M, -1.10, 1.30, 1.30, 1.95); banco(M, -1.05, 1.30, .35);
    M.con([-.75, .80, .35], ruota(0, .15, 0), 1, () => E.schermoTubo(M)); M.con([-.30, .80, .33], ruota(0, -.1, 0), 1, () => E.oscilloscopio(M)); M.con([.22, .80, .35], ruota(0, .1, 0), 1, () => E.quadroRadio(M)); M.con([.72, .80, .33], ruota(0, -.2, 0), 1, () => E.schermoTubo(M, { l: .28, scena: 'radar', tinta: 'ambra', seme: 4, col: [.10, .13, .12] })); M.con([1.08, .80, .38], ruota(0, -.35, 0), 1, () => E.schermoTubo(M, { l: .22, scena: 'rotto', tinta: 'rosa', seme: 8 }));
    appeso(M, -.55, 1.63, () => E.schermoPiatto(M)); appeso(M, .15, 1.62, () => E.schermoPiatto(M, { l: .60, scena: 'radar', tinta: 'verde', seme: 5 })); appeso(M, .85, 1.62, () => E.schermoPiatto(M, { l: .44, h: .30, scena: 'rotto', tinta: 'rosa', seme: 12 }));
  }),
  pagina4: pagina(M => {
    persona(M, -2.75, .1, .2); M.con([-1.15, 0, -.1], ruota(0, .15, 0), 1, () => E.armadio(M)); M.con([2.55, 0, -.3], ruota(0, -.25, 0), 1, () => E.armadio(M, { h: 1.25, fianchi: 1, sportello: null, seme: 5, luce: E.LUCI.verde })); banco(M, -.45, 1.95, .25, .80, .34);
    M.con([.02, .80, .25], ruota(0, .2, 0), 1, () => E.batterie(M)); M.con([.75, .80, .28], ruota(0, -.1, 0), 1, () => E.inverter(M)); M.con([1.15, .80, .40], null, 1, () => E.condensatore(M, { n: 4 })); M.con([1.12, .80, .12], ruota(0, .5, 0), 1, () => E.trasformatore(M)); M.con([1.42, .80, .25], null, 1, () => E.isolatore(M)); M.con([1.60, .80, .10], null, 1, () => E.isolatore(M, { n: 5, r: .05, col: [.44, .42, .37] })); M.con([1.75, .90, .30], ruota(-.25, -.2, 0), 1, () => E.scheda(M)); M.con([1.42, .87, .48], ruota(-.2, .3, 0), 1, () => E.ventolaPc(M, .06, { luce: E.LUCI.viola }));
    M.ferro(.6); for (const x of [.35, 1.15]) M.scatola([x, .11, 1.0], [.05, .11, .30], .01); M.con([.75, .22, 1.0], ruota(.28, -.15, 0), 1, () => E.moduloElettrica(M));
  }),
  pagina5: pagina(M => {
    persona(M, -3.2, .3, .2); M.con([-1.9, 0, 0], ruota(0, .2, 0), 1, () => E.parabola(M, 1.1)); M.con([.75, 0, -.2], ruota(0, -.1, 0), 1, () => E.parabola(M, .95, { rete: true, seme: 6, luce: E.LUCI.ambra, alza: .7, palo: .85 }));
    M.con([-.45, .55, .9], ruota(.95, .15, 0), 1, () => E.pannelloSolare(M)); M.ferro(.6); M.tubo([[-.9, 0, .55], [-.9, .9, .55]], .02, 5); M.tubo([[.0, 0, .55], [.0, .9, .55]], .02, 5);
    M.ferro(.6, [.2, .19, .18]); M.tubo([[2.35, 0, -.1], [2.35, 2.6, -.1]], .045, 8); M.con([2.35, 1.55, -.1], null, 1, () => E.antennaPannello(M, 1.5)); M.con([2.35, 2.62, -.1], ruota(0, -.5, 0), 1, () => E.antennaYagi(M, 1.4)); M.con([1.75, 0, .7], null, 1, () => E.antennaFrusta(M, 1.9, { pezza: [.34, .04, .03] })); M.con([3.4, 0, -.2], null, 1, () => E.albero(M, 3.6, { tiranti: .9 }));
  }),
  pagina6: pagina(M => {
    persona(M, -2.35, .1, .2); parete(M, -1.95, 2.35, 1.12, 2.45); banco(M, -1.95, 1.9, .45, .80, .30);
    appeso(M, -1.30, 1.95, () => E.insegna(M, 'freccia', { h: .62 })); appeso(M, -.38, 1.95, () => E.insegna(M, 'letteraA', { h: .75, col: E.LUCI.ambra, fondo: [.05, .12, .14] })); appeso(M, .20, 1.95, () => E.insegna(M, 'fulmine', { h: .80, col: E.LUCI.azzurro, fondo: [.42, .25, .04] })); appeso(M, .82, 1.95, () => E.insegna(M, 'bicchiere', { h: .75, col: E.LUCI.verde, col2: E.LUCI.rosa })); appeso(M, 1.55, 1.98, () => E.insegna(M, 'cerchio', { h: .72, col: E.LUCI.viola, col2: E.LUCI.bianco }));
    M.con([-1.65, .80, .45], ruota(0, .3, 0), 1, () => E.telecamera(M)); M.con([-1.25, .80, .45], null, 1, () => E.lidar(M)); M.con([-.75, 1.05, .35], ruota(-.05, .1, 0), 1, () => E.occhio(M, .20)); M.con([-.25, .80, .45], ruota(0, .1, 0), 1, () => E.faroLed(M)); M.con([.38, .88, .42], null, 1, () => E.barraLed(M, .75, { luce: E.LUCI.ambra })); M.con([1.05, .80, .45], ruota(0, -.35, 0), 1, () => E.altoparlante(M)); M.con([1.55, .80, .45], ruota(0, -.1, 0), 1, () => E.lidar(M, { r: .07, luce: E.LUCI.verde, seme: 3 }));
  }),
  pagina7: pagina(M => {
    persona(M, -1.75, .1, .2); M.con([-.95, 0, -.1], ruota(0, .12, 0), 1, () => E.distributoreAutomatico(M)); M.con([.25, 0, 0], ruota(0, -.1, 0), 1, () => E.colonnina(M)); M.con([1.25, 0, -.35], null, 1, () => { parete(M, -.55, .55, .5, 2.0); appeso(M, 0, 1.30, () => E.bancomat(M)); });
  }),
  pagina8: pagina(M => { persona(M, -2.2, 2.2, .2); E.cartelloneLed(M); }, { basso: [1.2, 0], raggio: 14 }),
  pagina9: pagina(M => { // tutte le insegne, su due file
    persona(M, -3.2, 0, .2); const F = ['freccia', 'onda', 'cerchio', 'fulmine', 'stella', 'bicchiere', 'letteraA', 'letteraB', 'letteraR', 'letteraE', 'letteraO', 'letteraS'], L = E.LUCI, C = [L.rosa, L.azzurro, L.viola, L.ambra, L.verde, L.azzurro, L.ambra, L.rosso, L.verde, L.rosa, L.azzurro, L.viola];
    F.forEach((f, i) => M.con([-2.1 + (i % 6) * .98, i < 6 ? 2.1 : .95, 0], null, 1, () => E.insegna(M, f, { h: i === 0 ? .55 : i === 1 ? .55 : .85, col: C[i], col2: C[(i + 2) % 6], seme: i * 7 + 3, fondo: [[.24, .055, .045], [.05, .12, .14], [.42, .25, .04], [.40, .37, .30]][i % 4] })));
  }),
  pagina10: pagina(M => { // versioni leggere, det .5
    const d = { det: .5 }, P = (x, y, z, g, f) => M.con([x, y, z], ruota(0, g, 0), 1, f); persona(M, -3.7, 0, .2); banco(M, -2.3, 2.6, .9, .8, .3); parete(M, -2.3, 2.6, 1.25, 2.3);
    P(-3.0, 0, -.4, .3, () => E.braccioRobot(M, d)); [() => E.schermoTubo(M, d), () => E.oscilloscopio(M, d), () => E.quadroRadio(M, d), () => E.inverter(M, d), () => E.batterie(M, { ...d, n: 3 }), () => E.condensatore(M, { ...d, n: 3 }), () => E.trasformatore(M, d), () => E.isolatore(M, d), () => E.telecamera(M, d), () => E.lidar(M, d), () => E.faroLed(M, d), () => E.altoparlante(M, d)].forEach((f, i) => P(-2.05 + i * .40, .8, i % 2 ? .82 : 1.0, 0, f));
    [() => E.scatola(M, d), () => E.interruttori(M, d), () => E.tastierino(M, d), () => E.schermoPiatto(M, d), () => E.scheda(M, d), () => E.ventolaPc(M, .08, { ...d, luce: E.LUCI.azzurro }), () => E.occhio(M, .16, d), () => E.bancomat(M, d)].forEach((f, i) => P(-1.95 + i * .58, 1.95, 0, 0, f)); P(-1.4, 1.45, 0, 0, () => E.insegna(M, 'freccia', { ...d, h: .4 })); P(-.6, 1.45, 0, 0, () => E.insegna(M, 'stella', { ...d, h: .4 })); P(.1, 1.45, 0, 0, () => E.barraLed(M, .7, d)); P(.8, 1.45, 0, 0, () => E.insegna(M, 'cerchio', { ...d, h: .4 }));
    P(3.4, 0, -.3, -.2, () => E.parabola(M, .9, d)); P(4.6, 0, -.3, 0, () => E.armadio(M, d)); P(5.6, 0, -.3, -.1, () => E.distributoreAutomatico(M, d)); P(6.5, 0, -.3, -.2, () => E.colonnina(M, d)); P(0, 0, 1.9, .2, () => E.moduloElettrica(M, d)); M.con([1.9, .35, 1.9], ruota(.7, 0, 0), 1, () => E.pannelloSolare(M, 1.6, 1, d)); P(7.3, 0, -.3, 0, () => E.albero(M, 3.4, d)); P(7.3, 1.7, -.3, -.2, () => E.antennaPannello(M, 1.3, d)); P(4.0, 0, .8, 0, () => E.antennaFrusta(M, 1.8, d)); P(3.4, 2.4, -.3, -.6, () => E.antennaYagi(M, 1.4, d));
  }),
};
