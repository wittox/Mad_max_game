// Il campionario dei pezzi di recupero/strada.js, da fotografare con lo studio: i pezzi in fila davanti a una persona alta 1,80 m.
// node prove/studio.mjs catalogo <cartella> "cam:..." --file prove/catalogo_strada.js --pezzo pagina1 --w 1280 --h 720
import { Modello, ruota } from '../src/attrezzi.js';
import * as S from '../src/recupero/strada.js';

/** Persona stilizzata alta 1,80 m, per la scala */
function persona(M, x, z, g = 0) { M.con([x, 0, z], ruota(0, g, 0), 1, () => { M.stoffa([.055, .065, .075]); M.ambo(() => { M.tubo([[.09, 0, 0], [.10, .45, .01], [.08, .92, 0]], t => .055 + .03 * t, 8); M.tubo([[.20, 1.42, 0], [.25, 1.12, -.01], [.24, .85, .05]], t => .048 - .012 * t, 7); }); M.stoffa([.16, .085, .05]); M.tubo([[0, .88, 0], [0, 1.15, 0], [0, 1.40, 0], [0, 1.50, 0]], t => [.15, .155, .175, .075][Math.round(t * 3)], 10); M.stoffa([.30, .18, .12]); M.tornio([[.0003, 1.52], [.07, 1.55], [.095, 1.65], [.085, 1.74], [.0003, 1.80]], 10, [0, 0, 0], [0, 1, 0]); }); }
const conta = (M, nome, f) => { const a = M.i.length; f(); (conta.L = conta.L || {})[nome] = (M.i.length - a) / 3; };
/** Pagina: elenco di [nome, posizione, giro, f] */
const pagina = (L, op = {}) => ({ basso: op.basso || [.25, 0], gusci: [], raggio: 8, L, corpo() { const M = new Modello(); for (const [x, z, g] of op.persone || [[0, -1, 0]]) persona(M, x, z, g); for (const [nome, p, g, f] of L) M.con(p, g && ruota(...g), 1, () => conta(M, nome, () => f(M))); return M.fine(); } });

export default {
  pagina1: pagina([ // autostrada: guardrail e cartelli
    ['guardrail 2 m', [-2.2, .62, .5], [0, -1.35, 0], M => S.guardrail(M, 2, { seme: 1 })],
    ['guardrail 4 m con pali', [0, .60, 2.2], [0, -1.5708, 0], M => S.guardrail(M, 4, { seme: 3, pali: true })],
    ['guardrail tagliato', [.9, .25, 3.3], [0, -1.2, 0], M => S.guardrail(M, 1.4, { seme: 5, taglio: true, storto: .9 })],
    ['terminale', [-2.0, .60, 2.2], [0, -1.5708, 0], M => S.terminaleGuardrail(M)],
    ...['pericolo', 'divieto', 'obbligo', 'precedenza'].map((t, k) => ['segnale ' + t, [-1.8 + k * 1.1, 1.75, 0], null, M => S.segnale(M, t, .42, { seme: k + 1, palo: 1.75 })]),
    ...['stop', 'curva', 'freccia', 'rombo'].map((t, k) => ['segnale ' + t, [2.7 + k * 1.2, 1.6, 0], null, M => S.segnale(M, t, k === 1 || k === 2 ? .55 : .42, { seme: k + 11, palo: 1.6 })]),
  ], { persone: [[-3, .2, .3]] }),
  pagina2: pagina([ // pannelli luminosi, semafori, lampeggianti
    ['pannelloFrecce', [-1.5, 1.35, 0], null, M => S.pannelloFrecce(M, { seme: 1 })],
    ['pannelloMessaggi 3 x .9', [1.6, 1.45, -.2], null, M => S.pannelloMessaggi(M, 3, .9, { seme: 2 })],
    ['semaforo', [-3.6, 1.5, 0], null, M => S.semaforo(M, { acceso: 0 })],
    ['semaforo 2', [-3.15, 1.5, 0], [0, .5, 0], M => S.semaforo(M, { acceso: 2, seme: 2, col: [.42, .26, .04] })],
    ['semaforoCorsia', [3.6, 1.7, 0], null, M => S.semaforoCorsia(M, {})],
    ['semaforoCorsia verde', [3.6, .9, 0], null, M => S.semaforoCorsia(M, { verde: true, seme: 2 })],
    ['lampeggiante', [-1.5, .40, 1.2], null, M => S.lampeggiante(M, undefined, { seme: 1 })],
    ['lampeggiante rotto', [-1.1, .40, 1.2], null, M => S.lampeggiante(M, [.05, .24, 1], { seme: 2, rotto: true })],
    ['lampeggiante spento', [-1.9, .40, 1.2], null, M => S.lampeggiante(M, undefined, { seme: 3, acceso: false })],
    ['barraLuci', [.6, .40, 1.2], null, M => S.barraLuci(M, 1.2, { seme: 1 })],
  ], { persone: [[-2.75, -.6, 0]] }),
  pagina3: pagina([ // coni, barriere, sbarre, lampione, autovelox
    ['cono', [-3.2, 0, .8], null, M => S.cono(M, {})], ['cono storto', [-2.7, 0, 1.2], null, M => S.cono(M, { seme: 4, schiaccia: 1 })], ['cono in terra', [-2.1, .19, 1.4], [0, .4, 1.38], M => S.cono(M, { seme: 7, schiaccia: .2 })],
    ['bidoneCantiere', [-3.6, 0, 0], null, M => S.bidoneCantiere(M, {})], ['bidone con luce', [-2.8, 0, 0], null, M => S.bidoneCantiere(M, { seme: 3, ammacca: .9, luce: [1, .46, .05] })],
    ['newJersey 3', [-.2, 0, .8], [0, -1.25, 0], M => S.newJersey(M, 3, {})], ['newJersey strisce', [.6, 0, -.6], [0, -1.5708, 0], M => S.newJersey(M, 2.4, { seme: 2, strisce: true })],
    ['barrieraPlastica', [2.6, 0, .9], [0, -1.2, 0], M => S.barrieraPlastica(M, 1.2, {})], ['barrieraPlastica bianca', [3.7, 0, .5], [0, -1.2, 0], M => S.barrieraPlastica(M, 1.2, { seme: 2, col: [.55, .52, .45] })],
    ['segnalimite', [-1.6, 0, .1], null, M => S.segnalimite(M, {})], ['segnalimite storto', [1.95, 0, .3], null, M => S.segnalimite(M, { seme: 5, storto: .35 })],
    ['sbarra 3', [2.2, .9, -.5], [0, 1.45, 0], M => S.sbarra(M, 3, { led: [1, .04, .02] })], ['sbarra rotta', [2.4, 1.6, -1.2], [0, 1.6, 0], M => S.sbarra(M, 3, { seme: 2, penzola: .9 })],
    ['lampione 7', [-4.6, 0, -1.5], [0, .5, 0], M => S.lampione(M, 7, { acceso: [1, .72, .38] })], ['telecameraStrada', [-.9, 0, -.6], [0, .15, 0], M => S.telecameraStrada(M, { occhio: [1, .04, .02] })],
  ], { persone: [[-1.6, -1.2, 0]] }),
  pagina4: pagina([ // la lama spazzaneve, dritta e a cuneo
    ['lamaNeve 3 dritta', [-1.7, 0, 0], [0, .15, 0], M => S.lamaNeve(M, 3, {})],
    ['lamaNeve 3.2 a cuneo', [2.4, 0, -.2], [0, -.1, 0], M => S.lamaNeve(M, 3.2, { v: .35, seme: 4, strisce: 'gialle', luce: [1, .46, .05] })],
  ], { persone: [[.35, -.9, 0]], basso: [.95, .30] }), // la zona bassa di un mezzo vero: lì la ruggine aumenta
  pagina5: pagina([ // spargisale, e le versioni leggere
    ['spargisale', [0, .35, 0], [0, 2.6, 0], M => S.spargisale(M, { luce: [1, .46, .05], led: [1, .46, .05] })],
    ['spargisale det .5', [2.4, .35, 0], [0, .5, 0], M => S.spargisale(M, { seme: 2, det: .5 })],
    ['lamaNeve det .5', [-3, 0, 0], [0, 2.8, 0], M => S.lamaNeve(M, 3, { det: .5, seme: 3 })],
  ], { persone: [[1.2, -.9, 0]] }),
  pagina6: pagina([ // porta del caveau, cassette, sacchi
    ['portaCaveau .85', [-1.35, 1.02, 0], [0, .12, 0], M => S.portaCaveau(M, .85, { luce: [.55, .18, 1], anello: [.55, .18, 1] })],
    ['portaCaveau rovescia, dietro', [1.7, .88, -.1], [0, 2.75, 0], M => S.portaCaveau(M, .72, { seme: 3, cerniera: -1, volante: 1 })],
    ['portaCaveau det .5', [3.7, .72, -.4], [0, -.2, 0], M => S.portaCaveau(M, .6, { seme: 5, det: .5, cerniera: 0 })],
    ['cassettaSicurezza', [-.05, 0, 1.3], [0, .5, 0], M => S.cassettaSicurezza(M, { aperta: .7 })], ['cassettaSicurezza chiusa', [.45, 0, 1.45], [0, -.3, 0], M => S.cassettaSicurezza(M, { seme: 2, aperta: .04, col: [.10, .16, .14] })],
    ['sacco', [-.1, 0, .55], null, M => S.sacco(M, {})], ['sacco con fascia', [.45, 0, .65], null, M => S.sacco(M, { seme: 4, fascia: [.06, .12, .24] })],
  ], { persone: [[.25, -.5, 0]] }),
  pagina7: pagina([ // grate, reti, tombini, tubi, scalette
    ['grata .9 x .6', [-2.6, .95, 0], null, M => S.grata(M, .9, .6, {})], ['rete 1.2 x .8', [-1.35, 1.0, 0], null, M => S.rete(M, 1.2, .8, {})], ['rete 2 x 1.2', [-2.2, 2.0, -.5], null, M => S.rete(M, 2, 1.2, { seme: 2, squarcio: 0 })],
    ['tombino', [-.2, .95, 0], null, M => S.tombino(M, .30, {})], ['tombino in terra', [-.3, .03, 1.2], [-1.5708, 0, 0], M => S.tombino(M, .30, { seme: 2, incrinato: true })],
    ['tubiPonteggio spezzata', [.5, 0, .3], null, M => S.tubiPonteggio(M, [[0, 0, 0], [0, 1.5, 0], [1.2, 1.5, 0], [1.2, 0, 0]], {})], ['tubiPonteggio elenco', [.9, 0, 1.2], null, M => S.tubiPonteggio(M, [[[-.4, .1, 0], [.6, .5, .1]], [[0, 0, .05], [.05, .8, .09]]], { seme: 2 })],
    ['scaletta 1.8', [2.4, .1, 0], [0, -.4, 0], M => S.scaletta(M, 1.8, { col: [.46, .29, .04] })], ['corrimano dritto', [3.0, 1.0, .3], [0, -1.2, 0], M => S.corrimano(M, [[0, 0, -.5], [0, 0, .5]], {})], ['corrimano curvo', [3.2, .4, .3], [0, -1.2, 0], M => S.corrimano(M, [[0, 0, -.5], [0, .05, .1], [0, .35, .35], [0, .75, .4]], { col: [.40, .04, .022] })],
  ], { persone: [[1.75, -.7, 0]] }),
  pagina8: pagina([ // legare, tirare, raffreddare
    ['telo 1.4', [-2.9, .15, .2], [0, 1.2, 0], M => S.telo(M, 1.4, .15, {})], ['cinghia attorno', [-1.75, .25, .3], null, M => { const e = M.mm, c = M.col; M.stoffa([.10, .09, .07]); M.scatola([0, 0, 0], [.30, .25, .22], .01); M.mm = e; M.col = c; const q = [[0, .255], [.2, .255], [.305, .255], [.305, 0], [.305, -.255], [-.305, -.255], [-.305, 0], [-.305, .255], [-.15, .255], [0, .255]].map(([x, y]) => [x, y, 0]); S.cinghia(M, q, {}); }], ['cinghia tesa', [-1.9, 1.25, 0], null, M => S.cinghia(M, [[-.6, 0, 0], [.6, .1, 0]], { seme: 2, n: [0, 0, 1] })],
    ['gancio', [-.95, 1.0, 0], null, M => S.gancio(M, {})], ['verricello', [-.55, .12, .5], [0, .35, 0], M => S.verricello(M, {})], ['balestra', [-.35, .72, -.1], [0, 1.35, 0], M => S.balestra(M, 1.1, {})],
    ['radiatore', [.65, .45, .1], [0, -.2, 0], M => S.radiatore(M, .62, .46, {})], ['ventola', [.65, 1.05, 0], [0, -.2, 0], M => S.ventola(M, .24, {})], ['bombola', [1.35, .11, .5], [0, .8, 0], M => S.bombola(M, .9, .11, {})], ['bombola in piedi', [1.35, .46, -.2], [-1.5708, 0, 0], M => S.bombola(M, .9, .11, { seme: 2, cappello: true })],
    ['marmitta', [2.1, .75, 0], [0, 1.25, 0], M => S.marmitta(M, .9, {})], ['tubazione', [1.75, 1.0, -.3], null, M => S.tubazione(M, [[0, 0, 0], [0, .6, 0], [1.1, .6, 0], [1.1, .6, .5]], .055, {})], ['martinetto', [2.0, .35, .3], null, M => S.martinetto(M, [0, 0, 0], [.75, .15, 0], {})],
    ['bobina legno', [3.2, .32, .2], [0, .5, 0], M => S.bobina(M, .32, .36, { legno: true })], ['bobina', [2.75, .19, 1.0], [0, -.6, 0], M => S.bobina(M, .19, .26, { seme: 2, cavo: [.42, .12, .02] })],
  ], { persone: [[2.4, -1.0, 0]] }),
};
